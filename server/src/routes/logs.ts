import express from 'express';
import { LogService } from '../services/log';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();
const logService = new LogService();

// 上传日志
router.post('/logs', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { level, message, room_id, extra_data } = req.body;

    // 参数验证
    if (!level || !message) {
      res.status(400).json({ error: '日志级别和消息不能为空' });
      return;
    }

    if (!['DEBUG', 'INFO', 'WARN', 'ERROR'].includes(level)) {
      res.status(400).json({ error: '无效的日志级别' });
      return;
    }

    const log = await logService.createLog(
      req.user.userId,
      room_id,
      level,
      message,
      extra_data
    );

    res.status(201).json({ log });
  } catch (error) {
    console.error('上传日志错误:', error);
    res.status(500).json({ error: '上传日志失败' });
  }
});

// 获取用户日志
router.get('/logs', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { level, limit = 50, offset = 0 } = req.query;

    const logs = await logService.getUserLogs(
      req.user.userId,
      level as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ logs });
  } catch (error) {
    console.error('获取用户日志错误:', error);
    res.status(500).json({ error: '获取用户日志失败' });
  }
});

// 获取房间日志（需要是房间成员）
router.get('/logs/room/:roomId', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { roomId } = req.params;
    const roomIdStr = Array.isArray(roomId) ? roomId[0] : roomId;
    const { limit = 50, offset = 0 } = req.query;

    // TODO: 验证用户是否在房间中

    const logs = await logService.getRoomLogs(
      roomIdStr,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ logs });
  } catch (error) {
    console.error('获取房间日志错误:', error);
    res.status(500).json({ error: '获取房间日志失败' });
  }
});

// 获取最近日志（管理员用）
router.get('/logs/recent', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const { level, limit = 100 } = req.query;

    const logs = await logService.getRecentLogs(
      level as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
      parseInt(limit as string)
    );

    res.json({ logs });
  } catch (error) {
    console.error('获取最近日志错误:', error);
    res.status(500).json({ error: '获取最近日志失败' });
  }
});

export default router;
