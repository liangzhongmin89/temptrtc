# 阿里云部署指南

## 目录
1. [准备阶段](#准备阶段)
2. [购买服务](#购买服务)
3. [配置信息收集](#配置信息收集)
4. [自动化部署](#自动化部署)
5. [手动部署](#手动部署)
6. [验证部署](#验证部署)
7. [常见问题](#常见问题)

---

## 准备阶段

### 需要购买的服务
- ✅ 阿里云ECS（2核4GB，Ubuntu 22.04）
- ✅ 阿里云RDS PostgreSQL（2核4GB，50GB）
- ✅ 阿里云域名（备案后使用）

### 成本预估
- ECS：50-80元/月
- RDS：200-300元/月
- 域名：5-8元/年
- **总计**：250-380元/月

---

## 购买服务

### 1. 购买ECS

1. 登录阿里云控制台
2. 产品 → 云服务器ECS → 创建实例
3. 配置选择：
   ```
   付费模式：按量付费
   地域：华东1（杭州）
   实例规格：2核4GB
   镜像：Ubuntu 22.04 LTS
   存储：40GB SSD
   ```
4. 安全组配置：
   ```
   入方向规则：
   - 22/22 (SSH)
   - 80/80 (HTTP)
   - 443/443 (HTTPS)
   - 9091/9091 (后端API)
   ```
5. 系统配置：
   ```
   实例名：video-chat-server
   登录凭证：自定义密码
   ```
6. 购买并等待创建（1-3分钟）

### 2. 购买RDS PostgreSQL

1. 产品 → 云数据库RDS → PostgreSQL → 创建实例
2. 配置选择：
   ```
   付费模式：按量付费
   地域：与ECS相同地域（重要！）
   版本：PostgreSQL 14
   实例规格：2核4GB
   存储空间：50GB
   ```
3. 网络和类型：
   ```
   VPC：与ECS相同VPC
   交换机：与ECS相同交换机
   ```
4. 设置账号密码：
   ```
   管理员账号：admin
   管理员密码：强密码
   ```
5. 购买并等待创建（3-5分钟）
6. 配置白名单：
   ```
   数据安全性 → 白名单设置
   添加：ECS内网IP
   ```

### 3. 购买域名

1. 产品 → 域名
2. 搜索并购买域名（如：yourdomain.com）
3. 实名认证
4. DNS解析：
   ```
   记录类型：A
   主机记录：api
   记录值：ECS公网IP
   TTL：10分钟
   ```
5. 等待备案（7-20个工作日）

---

## 配置信息收集

购买完成后，收集以下信息：

### ECS信息
```
公网IP：例如 123.45.67.89
内网IP：例如 172.16.0.10
SSH密码：your_ssh_password
```

### RDS信息
```
内网地址：例如 pgm-12345.pg.rds.aliyuncs.com
端口：5432
数据库名：postgres
账号：admin
密码：your_db_password
```

### 域名信息
```
域名：api.yourdomain.com
DNS已解析：是/否
```

---

## 自动化部署

### 使用自动化脚本（推荐）

1. **上传项目到服务器**

   方法1：使用Git
   ```bash
   # 在服务器上
   cd /root
   git clone https://your-repo-url.git video-chat-app
   cd video-chat-app
   ```

   方法2：使用SCP
   ```bash
   # 在本地电脑
   scp -r /workspace/projects/* root@你的ECS公网IP:/root/video-chat-app/
   ```

2. **执行部署脚本**
   ```bash
   # 在服务器上
   cd /root/video-chat-app/scripts
   chmod +x deploy-to-aliyun.sh
   ./deploy-to-aliyun.sh
   ```

3. **按照提示输入配置信息**
   - RDS内网地址
   - RDS端口
   - 数据库名
   - 数据库用户名
   - 数据库密码
   - 你的域名

4. **等待部署完成**
   - 脚本会自动完成所有配置
   - 包括：依赖安装、数据库初始化、服务启动、SSL证书、Nginx配置

---

## 手动部署

如果需要手动部署，请按照以下步骤：

### 1. SSH登录服务器
```bash
ssh root@你的ECS公网IP
```

### 2. 安装依赖
```bash
apt update && apt upgrade -y
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20
npm install -g pnpm pm2
```

### 3. 配置防火墙
```bash
apt install -y ufw
ufw allow 22
ufw allow 80
ufw allow 443
ufw allow 9091
ufw --force enable
```

### 4. 配置环境变量
```bash
cd /root/video-chat-app/server
cp .env.aliyun .env
nano .env
```

填入真实信息：
```bash
DATABASE_URL=postgresql://admin:password@host:5432/postgres?sslmode=require
JWT_SECRET=your-random-secret-key
# ... 其他配置
```

### 5. 初始化数据库
```bash
psql $DATABASE_URL < /root/video-chat-app/scripts/init-db.sql
```

### 6. 安装依赖
```bash
cd /root/video-chat-app/server
pnpm install
```

### 7. 启动服务
```bash
pm2 start ecosystem.config.json
pm2 save
pm2 startup
```

### 8. 获取SSL证书
```bash
cd /root/video-chat-app/scripts
chmod +x get-ssl-cert.sh
./get-ssl-cert.sh api.yourdomain.com
```

### 9. 配置Nginx
```bash
# 复制配置文件
cp /root/video-chat-app/scripts/nginx.conf.template /etc/nginx/sites-available/api.yourdomain.com

# 替换域名
sed -i 's/api.yourdomain.com/你的域名/g' /etc/nginx/sites-available/api.yourdomain.com

# 创建符号链接
ln -s /etc/nginx/sites-available/api.yourdomain.com /etc/nginx/sites-enabled/

# 测试并重启
nginx -t
systemctl restart nginx
```

---

## 验证部署

### 1. 检查服务状态
```bash
# PM2状态
pm2 status

# Nginx状态
systemctl status nginx

# 查看日志
pm2 logs
```

### 2. 测试API
```bash
# 健康检查
curl http://localhost:9091/api/v1/health

# 应返回：
# {"status":"ok","timestamp":"..."}
```

### 3. 测试公网访问
```bash
# 测试HTTP
curl http://你的ECS公网IP:9091/api/v1/health

# 测试HTTPS（如果已配置SSL）
curl https://api.yourdomain.com/api/v1/health
```

### 4. 更新客户端配置
修改 `client/.env`：
```bash
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.yourdomain.com
```

### 5. 重新构建应用
```bash
cd client
eas build --platform android
# 或者使用Expo Go测试
```

---

## 常见问题

### 1. 数据库连接失败
**问题**：后端无法连接RDS
**解决**：
- 检查RDS白名单是否添加了ECS内网IP
- 检查DATABASE_URL是否正确
- 检查防火墙是否允许5432端口

### 2. SSL证书获取失败
**问题**：certbot无法获取证书
**解决**：
- 检查域名DNS是否正确解析
- 检查80端口是否开放
- 确保域名已完成备案

### 3. Nginx配置错误
**问题**：Nginx启动失败
**解决**：
```bash
nginx -t  # 检查配置
systemctl status nginx  # 查看状态
journalctl -u nginx -f  # 查看日志
```

### 4. PM2服务崩溃
**问题**：服务频繁重启
**解决**：
```bash
pm2 logs  # 查看日志
pm2 restart video-chat-api  # 重启服务
```

### 5. 域名访问不了
**问题**：域名无法访问
**解决**：
- 检查DNS解析是否生效（使用nslookup）
- 检查备案状态
- 检查防火墙规则
- 临时使用公网IP测试

---

## 维护建议

### 1. 定期备份数据库
```bash
# 手动备份
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d).sql

# 自动化备份（添加到crontab）
0 2 * * * pg_dump $DATABASE_URL > /backup/db_$(date +\%Y\%m\%d).sql
```

### 2. 监控服务
```bash
# 安装监控工具
pm2 install pm2-logrotate
pm2 install pm2-logrotate --max-size 10M --retain 7
```

### 3. SSL证书自动续期
```bash
# 检查续期配置
crontab -l

# 手动测试续期
certbot renew --dry-run
```

### 4. 系统更新
```bash
# 定期更新系统
apt update && apt upgrade -y

# 查看可用更新
apt list --upgradable
```

---

## 联系支持

如果遇到问题：
1. 查看日志：`pm2 logs`
2. 检查配置：`nginx -t`
3. 查看状态：`systemctl status nginx`

---

**部署完成后，请提交以下信息，我会帮你完成前端配置：**
- ECS公网IP
- 域名
- API地址（https://api.yourdomain.com）
