import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

interface JWTPayload {
  userId: number;
  username: string;
  email: string;
}

export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
};

export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'default-secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  } as jwt.SignOptions);
};

export const verifyToken = (token: string): JWTPayload => {
  return jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as JWTPayload;
};

export const generateRefreshToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, process.env.JWT_SECRET || 'default-secret', {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
  } as jwt.SignOptions);
};

export const generateRoomId = (): string => {
  return crypto.randomUUID();
};

// TRTC UserSig 生成函数
// 注意：这是简化版本，实际生产环境建议使用腾讯云官方SDK
export const generateTRTCUserSig = (
  userId: string,
  expireTime: number = 86400
): string => {
  const sdkAppId = parseInt(process.env.TRTC_SDK_APP_ID || '1600138962');
  const secretKey = process.env.TRTC_SDK_SECRET_KEY || '';

  // 使用 HMAC-SHA256 生成签名
  const hmac = crypto.createHmac('sha256', secretKey);
  const timestamp = Math.floor(Date.now() / 1000);
  const expire = timestamp + expireTime;

  const content = `${sdkAppId}\n${userId}\n${expire}\n`;
  hmac.update(content);

  const signature = hmac.digest('base64');
  const userSig = Buffer.from(JSON.stringify({
    sdkAppId,
    userId,
    expire,
    signature,
  })).toString('base64');

  return userSig;
};
