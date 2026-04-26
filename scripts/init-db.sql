-- ============================================
-- 阿里云RDS PostgreSQL 数据库初始化脚本
-- ============================================

-- 1. 用户表
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  nickname VARCHAR(100),
  avatar_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. 房间表
CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) UNIQUE NOT NULL,
  room_name VARCHAR(200) NOT NULL,
  room_type VARCHAR(20) NOT NULL CHECK (room_type IN ('1v1', '1vN')),
  max_participants INTEGER DEFAULT 9,
  host_user_id INTEGER REFERENCES users(id),
  password_hash VARCHAR(255),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP
);

-- 3. 房间成员表
CREATE TABLE IF NOT EXISTS room_participants (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(100) NOT NULL,
  user_id INTEGER REFERENCES users(id),
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  left_at TIMESTAMP,
  UNIQUE(room_id, user_id)
);

-- 4. 日志表
CREATE TABLE IF NOT EXISTS app_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  room_id VARCHAR(100),
  level VARCHAR(10) NOT NULL CHECK (level IN ('DEBUG', 'INFO', 'WARN', 'ERROR')),
  message TEXT NOT NULL,
  extra_data JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. 创建索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_logs_user_id ON app_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_room_id ON app_logs(room_id);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON app_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rooms_host ON rooms(host_user_id);
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_room_participants_room ON room_participants(room_id);
CREATE INDEX IF NOT EXISTS idx_room_participants_user ON room_participants(user_id);

-- 6. 创建updated_at自动更新触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 7. 插入测试数据（可选）
-- INSERT INTO users (username, email, password_hash, nickname)
-- VALUES
--   ('test_user', 'test@example.com', '$2b$10$abcdefghijklmnopqrstuvwxyz', 'Test User');

-- 完成
SELECT 'Database initialization completed!' as status;
