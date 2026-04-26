#!/bin/bash

# ============================================
# Let's Encrypt SSL证书获取脚本
# 使用方法：./get-ssl-cert.sh api.yourdomain.com
# ============================================

set -e

# 检查是否传入了域名参数
if [ -z "$1" ]; then
    echo "错误：请提供域名"
    echo "使用方法：./get-ssl-cert.sh api.yourdomain.com"
    exit 1
fi

DOMAIN=$1

echo "========================================="
echo "开始获取 SSL 证书"
echo "域名：$DOMAIN"
echo "========================================="

# 检查是否已安装certbot
if ! command -v certbot &> /dev/null; then
    echo "正在安装 certbot..."
    apt update
    apt install -y certbot
fi

# 停止Nginx（如果正在运行）
echo "停止 Nginx 服务..."
systemctl stop nginx 2>/dev/null || echo "Nginx 未运行"

# 获取SSL证书
echo "正在为 $DOMAIN 获取 SSL 证书..."
certbot certonly --standalone -d $DOMAIN --non-interactive --agree-tos --email admin@${DOMAIN#api.}

# 启动Nginx
echo "启动 Nginx 服务..."
systemctl start nginx

# 检查证书是否获取成功
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    echo "========================================="
    echo "✅ SSL 证书获取成功！"
    echo "========================================="
    echo "证书位置："
    echo "  证书文件：/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
    echo "  私钥文件：/etc/letsencrypt/live/$DOMAIN/privkey.pem"
    echo ""
    echo "下一步："
    echo "  1. 更新 Nginx 配置文件中的域名"
    echo "  2. 重新加载 Nginx：nginx -t && systemctl reload nginx"
    echo "  3. 设置证书自动续期：certbot renew --dry-run"
    echo "========================================="
else
    echo "========================================="
    echo "❌ SSL 证书获取失败！"
    echo "请检查："
    echo "  1. 域名DNS是否正确解析到服务器"
    echo "  2. 80端口是否开放"
    echo "  3. 防火墙是否允许HTTP访问"
    echo "========================================="
    exit 1
fi

# 设置自动续期
echo "设置证书自动续期..."
(crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'") | crontab -
echo "✅ 证书自动续期已设置（每天凌晨3点检查）"

echo ""
echo "完成！"
