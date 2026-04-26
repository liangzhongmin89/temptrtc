import express from 'express';
import { AuthService } from '../services/auth';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();
const authService = new AuthService();

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // 参数验证
    if (!username || !email || !password) {
      res.status(400).json({ error: '用户名、邮箱和密码不能为空' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ error: '密码长度至少6位' });
      return;
    }

    const result = await authService.register(username, email, password);
    res.status(201).json(result);
  } catch (error) {
    console.error('注册错误:', error);
    res.status(400).json({ error: error instanceof Error ? error.message : '注册失败' });
  }
});

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // 参数验证
    if (!username || !password) {
      res.status(400).json({ error: '用户名和密码不能为空' });
      return;
    }

    const result = await authService.login(username, password);
    res.json(result);
  } catch (error) {
    console.error('登录错误:', error);
    res.status(401).json({ error: error instanceof Error ? error.message : '登录失败' });
  }
});

// 获取当前用户信息
router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未认证' });
      return;
    }

    const user = await authService.getUserById(req.user.userId);
    if (!user) {
      res.status(404).json({ error: '用户不存在' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

export default router;
