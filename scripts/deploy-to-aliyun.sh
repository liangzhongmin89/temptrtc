#!/bin/bash

# ============================================
# 阿里云视频通话应用自动化部署脚本
# 使用方法：./deploy-to-aliyun.sh
# ============================================

set -e

echo "========================================="
echo "   阿里云视频通话应用 - 自动部署脚本   "
echo "========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 函数：打印成功信息
success() {
    echo -e "${GREEN}✅ $1${NC}"
}

# 函数：打印错误信息
error() {
    echo -e "${RED}❌ $1${NC}"
    exit 1
}

# 函数：打印警告信息
warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

# 函数：打印信息
info() {
    echo "ℹ️  $1"
}

# ============================================
# 第一步：检查环境
# ============================================
echo "========================================="
echo "第一步：检查环境"
echo "========================================="

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    error "请使用 root 用户执行此脚本"
fi

# 检查操作系统
if [ ! -f /etc/os-release ]; then
    error "无法检测操作系统"
fi

source /etc/os-release
if [[ "$ID" != "ubuntu" ]]; then
    warning "此脚本为 Ubuntu 优化，其他系统可能需要调整"
fi

success "操作系统检测：$PRETTY_NAME"

# 检查网络连接
if ! ping -c 1 8.8.8.8 &> /dev/null; then
    error "网络连接失败，请检查网络"
fi

success "网络连接正常"

# 检查必需命令
REQUIRED_COMMANDS=("git" "curl" "wget")
for cmd in "${REQUIRED_COMMANDS[@]}"; do
    if ! command -v $cmd &> /dev/null; then
        warning "$cmd 未安装，将在后续步骤中安装"
    else
        success "$cmd 已安装"
    fi
done

echo ""

# ============================================
# 第二步：安装依赖
# ============================================
echo "========================================="
echo "第二步：安装依赖"
echo "========================================="

info "更新软件包列表..."
apt update -y

info "安装基础工具..."
apt install -y \
    curl \
    wget \
    git \
    build-essential \
    ufw \
    nginx \
    postgresql-client \
    certbot

success "基础工具安装完成"

# 检查Node.js
if ! command -v node &> /dev/null; then
    info "安装 Node.js 20..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
    source ~/.bashrc
    nvm install 20
    nvm use 20
    nvm alias default 20
    success "Node.js 20 安装完成"
else
    NODE_VERSION=$(node -v)
    success "Node.js 已安装：$NODE_VERSION"
fi

# 检查pnpm
if ! command -v pnpm &> /dev/null; then
    info "安装 pnpm..."
    npm install -g pnpm
    success "pnpm 安装完成"
else
    success "pnpm 已安装：$(pnpm -v)"
fi

# 检查PM2
if ! command -v pm2 &> /dev/null; then
    info "安装 PM2..."
    npm install -g pm2
    success "PM2 安装完成"
else
    success "PM2 已安装：$(pm2 -v)"
fi

echo ""

# ============================================
# 第三步：配置防火墙
# ============================================
echo "========================================="
echo "第三步：配置防火墙"
echo "========================================="

info "配置 UFW 防火墙..."

# 默认拒绝所有入站连接
ufw default deny incoming
# 允许所有出站连接
ufw default allow outgoing

# 允许SSH
ufw allow 22/tcp
success "SSH (22) 已允许"

# 允许HTTP
ufw allow 80/tcp
success "HTTP (80) 已允许"

# 允许HTTPS
ufw allow 443/tcp
success "HTTPS (443) 已允许"

# 允许后端API
ufw allow 9091/tcp
success "后端API (9091) 已允许"

# 启用防火墙
ufw --force enable
success "防火墙已启用"

echo ""

# ============================================
# 第四步：创建项目目录
# ============================================
echo "========================================="
echo "第四步：创建项目目录"
echo "========================================="

PROJECT_DIR="/root/video-chat-app"
mkdir -p $PROJECT_DIR
success "项目目录已创建：$PROJECT_DIR"

echo ""

# ============================================
# 第五步：提示用户提供配置信息
# ============================================
echo "========================================="
echo "第五步：配置信息"
echo "========================================="

warning "请确保已准备好以下配置信息："
echo "  1. 数据库连接地址（RDS内网地址）"
echo "  2. 数据库端口（通常5432）"
echo "  3. 数据库名称"
echo "  4. 数据库用户名"
echo "  5. 数据库密码"
echo "  6. 你的域名"
echo ""

read -p "是否已经准备好这些信息？(y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    error "请先准备好配置信息再继续"
fi

echo ""

# ============================================
# 第六步：复制项目文件
# ============================================
echo "========================================="
echo "第六步：部署项目"
echo "========================================="

info "请将项目文件上传到服务器"
info "方法1：使用 Git"
echo "  在本地执行：git push origin main"
echo "  在服务器执行：cd $PROJECT_DIR && git clone <your-repo-url> ."
echo ""
info "方法2：使用 SCP"
echo "  在本地执行：scp -r /path/to/project/* root@<server-ip>:$PROJECT_DIR/"
echo ""

read -p "项目文件是否已上传？(y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    error "请先上传项目文件"
fi

echo ""

# ============================================
# 第七步：配置环境变量
# ============================================
echo "========================================="
echo "第七步：配置环境变量"
echo "========================================="

info "请输入数据库配置信息："
read -p "RDS内网地址: " RDS_HOST
read -p "RDS端口 (默认5432): " RDS_PORT
RDS_PORT=${RDS_PORT:-5432}
read -p "数据库名 (默认postgres): " RDS_DB
RDS_DB=${RDS_DB:-postgres}
read -p "数据库用户名: " RDS_USER
read -sp "数据库密码: " RDS_PASSWORD
echo
read -p "你的域名 (例如: api.yourdomain.com): " DOMAIN

# 创建.env文件
cat > $PROJECT_DIR/server/.env <<EOF
DATABASE_URL=postgresql://$RDS_USER:$RDS_PASSWORD@$RDS_HOST:$RDS_PORT/$RDS_DB?sslmode=require
JWT_SECRET=$(openssl rand -base64 32)
JWT_EXPIRES_IN=30d
REFRESH_TOKEN_EXPIRES_IN=7d
TRTC_SDK_APP_ID=1600138962
TRTC_SDK_SECRET_KEY=c6b77e940afbdb3e9d4cfa738b525572db88bd84391a9fb934d855afabeeda95
PORT=9091
NODE_ENV=production
CORS_ORIGIN=*
EOF

success "环境变量配置完成"
echo ""

# ============================================
# 第八步：初始化数据库
# ============================================
echo "========================================="
echo "第八步：初始化数据库"
echo "========================================="

if [ -f "$PROJECT_DIR/scripts/init-db.sql" ]; then
    info "执行数据库初始化脚本..."
    psql "$DATABASE_URL" < "$PROJECT_DIR/scripts/init-db.sql"
    success "数据库初始化完成"
else
    warning "未找到数据库初始化脚本，请手动执行"
fi

echo ""

# ============================================
# 第九步：安装依赖
# ============================================
echo "========================================="
echo "第九步：安装依赖"
echo "========================================="

cd $PROJECT_DIR/server
info "安装后端依赖..."
pnpm install
success "后端依赖安装完成"

echo ""

# ============================================
# 第十步：启动后端服务
# ============================================
echo "========================================="
echo "第十步：启动后端服务"
echo "========================================="

info "使用 PM2 启动服务..."
pm2 start ecosystem.config.json
pm2 save
pm2 startup

success "后端服务已启动"

# 测试健康检查
sleep 3
if curl -f http://localhost:9091/api/v1/health > /dev/null 2>&1; then
    success "健康检查通过"
else
    error "健康检查失败，请检查日志：pm2 logs"
fi

echo ""

# ============================================
# 第十一步：配置SSL证书
# ============================================
echo "========================================="
echo "第十一步：配置SSL证书"
echo "========================================="

read -p "是否获取SSL证书？(y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    if [ -f "$PROJECT_DIR/scripts/get-ssl-cert.sh" ]; then
        chmod +x $PROJECT_DIR/scripts/get-ssl-cert.sh
        $PROJECT_DIR/scripts/get-ssl-cert.sh $DOMAIN
    else
        error "SSL证书脚本不存在"
    fi
else
    warning "跳过SSL证书配置"
fi

echo ""

# ============================================
# 第十二步：配置Nginx
# ============================================
echo "========================================="
echo "第十二步：配置Nginx"
echo "========================================="

# 更新Nginx配置模板
if [ -f "$PROJECT_DIR/scripts/nginx.conf.template" ]; then
    sed "s/api.yourdomain.com/$DOMAIN/g" $PROJECT_DIR/scripts/nginx.conf.template > /etc/nginx/sites-available/$DOMAIN

    # 创建符号链接
    ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/

    # 测试配置
    nginx -t

    # 重启Nginx
    systemctl restart nginx

    success "Nginx 配置完成"
else
    warning "Nginx配置模板不存在"
fi

echo ""

# ============================================
# 完成
# ============================================
echo "========================================="
echo "🎉 部署完成！"
echo "========================================="
echo ""
success "部署成功！"
echo ""
info "服务信息："
echo "  后端API: http://localhost:9091"
echo "  Nginx: http://$DOMAIN"
echo "  HTTPS: https://$DOMAIN"
echo ""
info "常用命令："
echo "  查看日志: pm2 logs"
echo "  重启服务: pm2 restart video-chat-api"
echo "  停止服务: pm2 stop video-chat-api"
echo "  查看状态: pm2 status"
echo "  Nginx状态: systemctl status nginx"
echo ""
info "下一步："
echo "  1. 更新客户端环境变量：EXPO_PUBLIC_BACKEND_BASE_URL=https://$DOMAIN"
echo "  2. 重新构建应用"
echo "  3. 真机测试"
echo ""
echo "========================================="
