import express from 'express';
import { RoomService } from '../services/room';
import { authMiddleware } from '../middleware/auth';
import { LogService } from '../services/log';

const router = express.Router();
const roomService = new RoomService();
const logService = new LogService();

// 创建房间
router.post('/rooms', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { room_name, room_type, max_participants, password } = req.body;

    // 参数验证
    if (!room_name || !room_type) {
      res.status(400).json({ error: '房间名称和类型不能为空' });
      return;
    }

    if (!['1v1', '1vN'].includes(room_type)) {
      res.status(400).json({ error: '房间类型必须是1v1或1vN' });
      return;
    }

    const room = await roomService.createRoom(
      req.user.userId,
      room_name,
      room_type,
      max_participants || 9,
      password
    );

    // 记录日志
    await logService.createLog(
      req.user.userId,
      room.room_id,
      'INFO',
      `创建房间: ${room_name}`,
      { room_id: room.room_id, room_type }
    );

    res.status(201).json({ room });
  } catch (error) {
    console.error('创建房间错误:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : '创建房间失败' });
  }
});

// 获取房间列表
router.get('/rooms', async (req, res) => {
  try {
    const rooms = await roomService.listActiveRooms();
    res.json({ rooms });
  } catch (error) {
    console.error('获取房间列表错误:', error);
    res.status(500).json({ error: '获取房间列表失败' });
  }
});

// 获取房间详情
router.get('/rooms/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;
    const room = await roomService.getRoomByRoomId(roomIdStr);

    if (!room) {
      res.status(404).json({ error: '房间不存在' });
      return;
    }

    const participants = await roomService.getRoomParticipants(roomIdStr);

    res.json({ room, participants });
  } catch (error) {
    console.error('获取房间详情错误:', error);
    res.status(500).json({ error: '获取房间详情失败' });
  }
});

// 加入房间
router.post('/rooms/:roomId/join', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { roomId } = req.params;
    const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;
    const { password } = req.body;

    const result = await roomService.joinRoom(req.user!.userId, roomIdStr, password);

    // 记录日志
    await logService.createLog(
      req.user!.userId,
      roomIdStr,
      'INFO',
      `加入房间: ${result.room.room_name}`,
      { room_id: roomIdStr }
    );

    res.json(result);
  } catch (error) {
    console.error('加入房间错误:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : '加入房间失败' });
  }
});

// 离开房间
router.post('/rooms/:roomId/leave', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { roomId } = req.params;
    const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;

    await roomService.leaveRoom(req.user!.userId, roomIdStr);

    // 记录日志
    await logService.createLog(
      req.user!.userId,
      roomIdStr,
      'INFO',
      '离开房间',
      { room_id: roomIdStr }
    );

    res.json({ message: '已离开房间' });
  } catch (error) {
    console.error('离开房间错误:', error);
    res.status(500).json({ error: '离开房间失败' });
  }
});

// 结束房间（仅房主）
router.post('/rooms/:roomId/end', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { roomId } = req.params;
    const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;

    await roomService.endRoom(req.user!.userId, roomIdStr);

    // 记录日志
    await logService.createLog(
      req.user!.userId,
      roomIdStr,
      'INFO',
      '结束房间',
      { room_id: roomIdStr }
    );

    res.json({ message: '房间已结束' });
  } catch (error) {
    console.error('结束房间错误:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : '结束房间失败' });
  }
});

export default router;
