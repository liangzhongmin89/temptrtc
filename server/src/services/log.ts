import pool from '../db';

interface AppLog {
  id: number;
  user_id: number | null;
  room_id: string | null;
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  message: string;
  extra_data: any;
  created_at: Date;
}

export class LogService {
  async createLog(
    userId: number | undefined,
    roomId: string | undefined,
    level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
    message: string,
    extraData?: any
  ): Promise<AppLog> {
    const result = await pool.query(
      `INSERT INTO app_logs (user_id, room_id, level, message, extra_data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, roomId, level, message, extraData ? JSON.stringify(extraData) : null]
    );

    return result.rows[0];
  }

  async getUserLogs(
    userId: number,
    level?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
    limit: number = 50,
    offset: number = 0
  ): Promise<AppLog[]> {
    let query = 'SELECT * FROM app_logs WHERE user_id = $1';
    const params: any[] = [userId];

    if (level) {
      query += ' AND level = $2';
      params.push(level);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);
    return result.rows;
  }

  async getRoomLogs(
    roomId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<AppLog[]> {
    const result = await pool.query(
      `SELECT * FROM app_logs
       WHERE room_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [roomId, limit, offset]
    );

    return result.rows;
  }

  async getRecentLogs(
    level?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
    limit: number = 100
  ): Promise<AppLog[]> {
    let query = 'SELECT * FROM app_logs';
    const params: any[] = [];

    if (level) {
      query += ' WHERE level = $1';
      params.push(level);
    }

    query += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1);
    params.push(limit);

    const result = await pool.query(query, params);
    return result.rows;
  }
}
