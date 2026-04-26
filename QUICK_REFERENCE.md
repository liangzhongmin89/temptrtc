# 阿里云部署快速参考

## 📝 购买完成后提交的信息格式

```
=== ECS信息 ===
公网IP：123.45.67.89
内网IP：172.16.0.10
SSH密码：your_password
地域：华东1（杭州）

=== RDS信息 ===
内网地址：pgm-12345.pg.rds.aliyuncs.com
端口：5432
数据库名：postgres
账号：admin
密码：your_db_password
VPC：vpc-xxxxxx

=== 域名信息 ===
域名：api.yourdomain.com
DNS已解析：是/否
```

---

## 🚀 快速部署命令

### 1. SSH登录
```bash
ssh root@你的ECS公网IP
```

### 2. 一键部署
```bash
cd /root/video-chat-app/scripts
chmod +x deploy-to-aliyun.sh
./deploy-to-aliyun.sh
```

### 3. 验证部署
```bash
# 检查服务
pm2 status

# 健康检查
curl http://localhost:9091/api/v1/health

# 查看日志
pm2 logs
```

---

## 📂 重要文件位置

```
项目目录：/root/video-chat-app/
├── server/
│   ├── .env              # 环境变量配置
│   ├── ecosystem.config.json  # PM2配置
│   └── src/              # 源代码
├── scripts/
│   ├── deploy-to-aliyun.sh   # 部署脚本
│   ├── get-ssl-cert.sh       # SSL证书脚本
│   ├── init-db.sql           # 数据库初始化
│   └── nginx.conf.template   # Nginx配置模板
└── client/
    └── .env              # 前端环境变量
```

---

## 🔧 常用运维命令

### PM2服务管理
```bash
pm2 status              # 查看状态
pm2 logs                # 查看日志
pm2 restart all         # 重启所有服务
pm2 stop all            # 停止所有服务
pm2 monit               # 监控面板
```

### Nginx管理
```bash
nginx -t                # 测试配置
systemctl restart nginx # 重启
systemctl reload nginx  # 重载配置
systemctl status nginx  # 查看状态
```

### 数据库操作
```bash
# 连接数据库
psql $DATABASE_URL

# 备份数据库
pg_dump $DATABASE_URL > backup.sql

# 恢复数据库
psql $DATABASE_URL < backup.sql
```

### 日志查看
```bash
# PM2日志
pm2 logs

# Nginx日志
tail -f /var/log/nginx/api.yourdomain.com.access.log
tail -f /var/log/nginx/api.yourdomain.com.error.log
```

---

## 🌐 访问地址

部署成功后，可以通过以下地址访问：

- **后端API（HTTP）**：http://你的ECS公网IP:9091
- **后端API（HTTPS）**：https://api.yourdomain.com
- **健康检查**：https://api.yourdomain.com/api/v1/health

---

## ⚠️ 注意事项

### 1. 数据库安全
- 确保RDS白名单只允许ECS内网IP访问
- 定期更换数据库密码
- 启用SSL连接

### 2. 防火墙配置
- 只开放必要的端口（22, 80, 443, 9091）
- 定期检查防火墙日志

### 3. SSL证书
- Let's Encrypt证书有效期90天
- 已配置自动续期（每天凌晨3点检查）
- 可以手动测试：`certbot renew --dry-run`

### 4. 备份策略
- 建议每天备份数据库
- 保留最近7天的备份
- 定期测试备份恢复

---

## 📞 故障排查

### 服务无法启动
```bash
# 查看PM2日志
pm2 logs

# 检查端口占用
netstat -tlnp | grep 9091

# 查看系统日志
journalctl -xe
```

### 数据库连接失败
```bash
# 测试连接
psql $DATABASE_URL

# 检查白名单
# 登录阿里云RDS控制台查看

# 检查防火墙
ufw status
```

### Nginx配置错误
```bash
# 测试配置
nginx -t

# 查看错误日志
tail -f /var/log/nginx/error.log
```

### SSL证书问题
```bash
# 手动续期
certbot renew

# 强制续期
certbot renew --force-renewal

# 查看证书信息
certbot certificates
```

---

## 📊 性能监控

### PM2监控
```bash
pm2 monit
```

### 系统资源
```bash
# CPU使用率
top

# 内存使用
free -h

# 磁盘使用
df -h

# 网络连接
netstat -an
```

---

## 🔄 更新部署

### 更新代码
```bash
# 拉取最新代码
cd /root/video-chat-app
git pull

# 重启服务
cd server
pm2 restart video-chat-api
```

### 更新依赖
```bash
cd /root/video-chat-app/server
pnpm install
pm2 restart video-chat-api
```

---

## 📱 客户端配置

修改 `client/.env`：
```bash
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.yourdomain.com
```

然后重新构建应用。

---

**准备就绪，等你购买完成并提交配置信息！** 🚀
