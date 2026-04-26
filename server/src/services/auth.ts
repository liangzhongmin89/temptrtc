import pool from '../db';
import { hashPassword, comparePassword, generateToken } from '../utils';

interface User {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  nickname: string | null;
  avatar_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export class AuthService {
  async register(username: string, email: string, password: string): Promise<{ user: Omit<User, 'password_hash'>; token: string }> {
    // 检查用户名是否已存在
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );

    if (existingUser.rows.length > 0) {
      throw new Error('用户名或邮箱已存在');
    }

    // 哈希密码
    const passwordHash = await hashPassword(password);

    // 创建用户
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash, nickname)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, nickname, avatar_url, created_at, updated_at`,
      [username, email, passwordHash, username]
    );

    const user = result.rows[0];
    const token = generateToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    return { user, token };
  }

  async login(username: string, password: string): Promise<{ user: Omit<User, 'password_hash'>; token: string }> {
    // 查询用户
    const result = await pool.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      throw new Error('用户名或密码错误');
    }

    const user = result.rows[0];

    // 验证密码
    const isValid = await comparePassword(password, user.password_hash);
    if (!isValid) {
      throw new Error('用户名或密码错误');
    }

    // 生成Token
    const token = generateToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    // 返回用户信息（不包含密码）
    const { password_hash, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }

  async getUserById(userId: number): Promise<Omit<User, 'password_hash'> | null> {
    const result = await pool.query(
      'SELECT id, username, email, nickname, avatar_url, created_at, updated_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return result.rows[0];
  }
}
