import pool from '../db';
import { generateRoomId, generateTRTCUserSig } from '../utils';

interface Room {
  id: number;
  room_id: string;
  room_name: string;
  room_type: '1v1' | '1vN';
  max_participants: number;
  host_user_id: number;
  password_hash: string | null;
  status: 'active' | 'ended';
  created_at: Date;
  ended_at: Date | null;
}

interface RoomParticipant {
  id: number;
  room_id: string;
  user_id: number;
  joined_at: Date;
  left_at: Date | null;
}

export class RoomService {
  async createRoom(
    hostUserId: number,
    roomName: string,
    roomType: '1v1' | '1vN',
    maxParticipants: number = 9,
    password?: string
  ): Promise<Room> {
    const roomId = generateRoomId();
    let passwordHash: string | undefined;

    if (password) {
      const bcrypt = await import('bcrypt');
      passwordHash = await bcrypt.hash(password, 10);
    }

    const result = await pool.query(
      `INSERT INTO rooms (room_id, room_name, room_type, max_participants, host_user_id, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [roomId, roomName, roomType, maxParticipants, hostUserId, passwordHash]
    );

    return result.rows[0];
  }

  async getRoomByRoomId(roomId: string): Promise<Room | null> {
    const result = await pool.query(
      'SELECT * FROM rooms WHERE room_id = $1',
      [roomId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }

  async getRoomParticipants(roomId: string): Promise<RoomParticipant[]> {
    const result = await pool.query(
      `SELECT * FROM room_participants
       WHERE room_id = $1 AND left_at IS NULL
       ORDER BY joined_at ASC`,
      [roomId]
    );

    return result.rows;
  }

  async joinRoom(userId: number, roomId: string, password?: string): Promise<{ room: Room; userSig: string }> {
    // 获取房间信息
    const room = await this.getRoomByRoomId(roomId);
    if (!room) {
      throw new Error('房间不存在');
    }

    // 检查房间状态
    if (room.status !== 'active') {
      throw new Error('房间已关闭');
    }

    // 验证密码
    if (room.password_hash && password) {
      const bcrypt = await import('bcrypt');
      const isValid = await bcrypt.compare(password, room.password_hash);
      if (!isValid) {
        throw new Error('房间密码错误');
      }
    } else if (room.password_hash && !password) {
      throw new Error('房间需要密码');
    }

    // 检查当前参与者数量
    const participants = await this.getRoomParticipants(roomId);
    if (participants.length >= room.max_participants) {
      throw new Error('房间已满');
    }

    // 检查用户是否已在房间中
    const existing = participants.find(p => p.user_id === userId);
    if (existing) {
      // 用户已在房间中，直接返回
      const userSig = generateTRTCUserSig(`user_${userId}`);
      return { room, userSig };
    }

    // 添加参与者
    await pool.query(
      `INSERT INTO room_participants (room_id, user_id)
       VALUES ($1, $2)`,
      [roomId, userId]
    );

    // 生成 TRTC UserSig
    const userSig = generateTRTCUserSig(`user_${userId}`);

    return { room, userSig };
  }

  async leaveRoom(userId: number, roomId: string): Promise<void> {
    await pool.query(
      `UPDATE room_participants
       SET left_at = CURRENT_TIMESTAMP
       WHERE room_id = $1 AND user_id = $2 AND left_at IS NULL`,
      [roomId, userId]
    );
  }

  async endRoom(hostUserId: number, roomId: string): Promise<void> {
    // 验证是否是房主
    const room = await this.getRoomByRoomId(roomId);
    if (!room) {
      throw new Error('房间不存在');
    }

    if (room.host_user_id !== hostUserId) {
      throw new Error('只有房主可以结束房间');
    }

    // 更新房间状态
    await pool.query(
      `UPDATE rooms
       SET status = 'ended', ended_at = CURRENT_TIMESTAMP
       WHERE room_id = $1`,
      [roomId]
    );

    // 让所有参与者离开
    await pool.query(
      `UPDATE room_participants
       SET left_at = CURRENT_TIMESTAMP
       WHERE room_id = $1 AND left_at IS NULL`,
      [roomId]
    );
  }

  async listActiveRooms(): Promise<Room[]> {
    const result = await pool.query(
      `SELECT r.*, rp.current_participants
       FROM rooms r
       LEFT JOIN (
         SELECT room_id, COUNT(*) as current_participants
         FROM room_participants
         WHERE left_at IS NULL
         GROUP BY room_id
       ) rp ON r.room_id = rp.room_id
       WHERE r.status = 'active'
       ORDER BY r.created_at DESC`
    );

    return result.rows;
  }
}
