# TRTC视频聊天应用 - 阿里云部署指南

## 📋 部署概览

本文档提供在阿里云ECS + RDS PostgreSQL上部署TRTC视频聊天应用的完整步骤。

**已配置的阿里云资源：**
- **ECS**: 101.200.123.215 (华北2区-北京, Ubuntu 22.04)
- **RDS PostgreSQL**: pgm-2zev9hxogwcu7m41.pg.rds.aliyuncs.com:5432
- **数据库**: postgres_api (用户: adminapi)
- **域名**: api.xinshangfu.cn (已解析至ECS)

---

## 🚀 快速部署

### 方案一：自动化部署脚本（推荐）

1. **上传项目到ECS服务器**
   ```bash
   # 在本地机器上执行
   scp -r /workspace/projects root@101.200.123.215:/root/trtc-chat-app
   ```

2. **SSH登录到ECS**
   ```bash
   ssh root@101.200.123.215
   ```

3. **进入项目目录并执行部署脚本**
   ```bash
   cd /root/trtc-chat-app
   chmod +x scripts/deploy-to-aliyun.sh
   ./scripts/deploy-to-aliyun.sh
   ```

4. **等待部署完成**
   - 脚本会自动完成：环境安装、数据库初始化、应用启动、Nginx配置、SSL证书申请
   - 完成后访问 https://api.xinshangfu.cn/api/v1/health 检查服务状态

---

### 方案二：手动分步部署

#### 步骤1：系统环境准备

```bash
# 更新系统包
apt update && apt upgrade -y

# 安装必要工具
apt install -y curl wget git vim htop net-tools unzip

# 安装Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# 验证安装
node -v  # 应显示 v18.x.x
npm -v
```

#### 步骤2：安装PM2（进程管理）

```bash
npm install -g pm2
pm2 -v  # 应显示版本号
```

#### 步骤3：安装Nginx

```bash
apt install -y nginx
systemctl start nginx
systemctl enable nginx
```

#### 步骤4：配置PostgreSQL客户端（可选，用于测试）

```bash
apt install -y postgresql-client
```

#### 步骤5：上传项目文件

```bash
# 在本地执行
scp -r /workspace/projects root@101.200.123.215:/root/trtc-chat-app
```

#### 步骤6：初始化数据库

```bash
cd /root/trtc-chat-app

# 使用已配置的阿里云RDS连接信息
# DATABASE_URL已配置在 server/.env.aliyun 中

# 执行数据库初始化脚本
psql "postgresql://adminapi:liangzong@AI123@pgm-2zev9hxogwcu7m41.pg.rds.aliyuncs.com:5432/postgres_api?sslmode=require" < scripts/init-db.sql
```

#### 步骤7：配置环境变量

```bash
cd /root/trtc-chat-app/server

# 复制阿里云环境变量配置
cp .env.aliyun .env

# 验证配置
cat .env
```

**关键配置项：**
- `DATABASE_URL`: 已配置为阿里云RDS
- `JWT_SECRET`: 使用默认值（生产环境建议修改）
- `TRTC_SDK_APP_ID`: 1600138962
- `TRTC_SDK_SECRET_KEY`: c6b77e940afbdb3e9d4cfa738b525572db88bd84391a9fb934d855afabeeda95

#### 步骤8：安装依赖并构建

```bash
cd /root/trtc-chat-app/server

# 安装依赖
pnpm install

# 构建TypeScript
pnpm run build
```

#### 步骤9：启动后端服务

```bash
cd /root/trtc-chat-app/server

# 使用PM2启动
pm2 start ecosystem.config.json --env production

# 查看状态
pm2 status
pm2 logs trtc-api

# 设置开机自启
pm2 startup
pm2 save
```

#### 步骤10：配置Nginx

```bash
cd /root/trtc-chat-app

# 复制Nginx配置
cp scripts/nginx.conf.template /etc/nginx/sites-available/api.xinshangfu.cn

# 创建软链接
ln -sf /etc/nginx/sites-available/api.xinshangfu.cn /etc/nginx/sites-enabled/

# 删除默认配置
rm -f /etc/nginx/sites-enabled/default

# 测试配置
nginx -t

# 重载Nginx
systemctl reload nginx
```

#### 步骤11：申请SSL证书（Let's Encrypt）

```bash
# 安装Certbot
apt install -y certbot python3-certbot-nginx

# 申请证书（需要域名已解析）
certbot --nginx -d api.xinshangfu.cn

# 按提示输入邮箱、同意条款
# 证书会自动配置到Nginx

# 测试自动续期
certbot renew --dry-run
```

**如果域名未备案**，使用HTTP方式：

```bash
# 修改server/.env.aliyun
EXPO_PUBLIC_BACKEND_BASE_URL=http://101.200.123.215:9091

# 修改Nginx配置（只监听80端口，不配置SSL）
# 重启Nginx
systemctl restart nginx
```

---

## 🔍 验证部署

### 1. 检查服务状态

```bash
# PM2状态
pm2 status

# Nginx状态
systemctl status nginx

# 端口监听
netstat -tlnp | grep -E '80|443|9091'
```

### 2. 测试API

```bash
# 健康检查
curl https://api.xinshangfu.cn/api/v1/health

# 返回示例：
# {"status":"ok","timestamp":"2024-01-15T10:30:00.000Z","uptime":12345}
```

### 3. 查看日志

```bash
# PM2日志
pm2 logs trtc-api

# Nginx日志
tail -f /var/log/nginx/api.xinshangfu.cn.access.log
tail -f /var/log/nginx/api.xinshangfu.cn.error.log
```

---

## 📱 前端配置

### Expo构建Web版本

```bash
cd /root/trtc-chat-app/client

# 复制环境变量
cp .env.aliyun .env

# 安装依赖
npx expo install

# 构建Web版本
npx expo export --platform web
```

### 部署到Nginx

```bash
# 复制构建文件到Nginx目录
cp -r dist/* /var/www/html/

# 或使用子域名
mkdir -p /var/www/html/chat
cp -r dist/* /var/www/html/chat/
```

---

## 🔧 运维命令

### PM2管理

```bash
# 查看所有进程
pm2 list

# 查看日志
pm2 logs trtc-api

# 重启服务
pm2 restart trtc-api

# 停止服务
pm2 stop trtc-api

# 删除进程
pm2 delete trtc-api

# 监控
pm2 monit
```

### Nginx管理

```bash
# 测试配置
nginx -t

# 重载配置（不中断服务）
systemctl reload nginx

# 重启服务
systemctl restart nginx

# 查看状态
systemctl status nginx
```

### SSL证书管理

```bash
# 查看证书
certbot certificates

# 手动续期
certbot renew

# 查看续期日志
tail -f /var/log/letsencrypt/letsencrypt.log
```

---

## 🐛 故障排查

### 问题1：服务无法启动

```bash
# 检查端口占用
netstat -tlnp | grep 9091

# 查看PM2日志
pm2 logs trtc-api --lines 100

# 检查环境变量
cat /root/trtc-chat-app/server/.env
```

### 问题2：数据库连接失败

```bash
# 测试RDS连接
psql "postgresql://adminapi:liangzong@AI123@pgm-2zev9hxogwcu7m41.pg.rds.aliyuncs.com:5432/postgres_api?sslmode=require"

# 检查数据库是否初始化
psql "postgresql://adminapi:liangzong@AI123@pgm-2zev9hxogwcu7m41.pg.rds.aliyuncs.com:5432/postgres_api?sslmode=require" -c "\dt"
```

### 问题3：Nginx 502错误

```bash
# 检查后端服务是否运行
pm2 status

# 检查后端端口
curl http://localhost:9091/api/v1/health

# 查看Nginx错误日志
tail -f /var/log/nginx/api.xinshangfu.cn.error.log
```

### 问题4：SSL证书申请失败

```bash
# 检查域名DNS解析
nslookup api.xinshangfu.cn

# 检查80端口是否开放
netstat -tlnp | grep 80

# 检查防火墙规则
ufw status
```

---

## 🔒 安全建议

1. **修改默认密码**
   - 修改SSH登录密码
   - 修改PostgreSQL数据库密码
   - 修改JWT_SECRET

2. **配置防火墙**
   ```bash
   ufw allow 22/tcp    # SSH
   ufw allow 80/tcp    # HTTP
   ufw allow 443/tcp   # HTTPS
   ufw enable
   ```

3. **禁止root远程登录**
   ```bash
   # 创建普通用户
   adduser admin
   usermod -aG sudo admin

   # 修改SSH配置
   vim /etc/ssh/sshd_config
   # 修改: PermitRootLogin no

   # 重启SSH
   systemctl restart sshd
   ```

4. **定期备份数据库**
   ```bash
   # 创建备份脚本
   vim /root/backup-db.sh

   # 内容：
   #!/bin/bash
   DATE=$(date +%Y%m%d_%H%M%S)
   pg_dump "postgresql://adminapi:liangzong@AI123@pgm-2zev9hxogwcu7m41.pg.rds.aliyuncs.com:5432/postgres_api?sslmode=require" > /backup/trtc-chat_$DATE.sql

   # 设置定时任务
   crontab -e
   # 添加：0 2 * * * /root/backup-db.sh
   ```

---

## 📞 技术支持

如遇问题，请提供以下信息：
- 错误信息截图
- 相关日志文件内容
- 当前系统版本和配置

---

## 📝 配置文件位置

- **PM2配置**: `/root/trtc-chat-app/server/ecosystem.config.json`
- **环境变量**: `/root/trtc-chat-app/server/.env`
- **Nginx配置**: `/etc/nginx/sites-available/api.xinshangfu.cn`
- **SSL证书**: `/etc/letsencrypt/live/api.xinshangfu.cn/`
- **日志文件**:
  - PM2: `~/.pm2/logs/`
  - Nginx: `/var/log/nginx/`
  - 应用日志: `/root/trtc-chat-app/logs/`

---

**部署完成后，请访问 https://api.xinshangfu.cn/api/v1/health 验证服务状态。**
