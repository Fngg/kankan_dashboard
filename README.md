# Kankan Dashboard 配置说明

## 🔐 认证配置

### 默认访问令牌
```
kankan2026
```

### 自定义令牌
可以通过环境变量设置自定义令牌：

```bash
export DASHBOARD_TOKEN=你的自定义令牌
cd /root/.openclaw/workspace/kankan-dashboard
node server.js
```

## 📊 访问地址

- **公网**: http://47.103.9.32:5000
- **本地**: http://localhost:5000

## 🔑 使用说明

1. 首次访问会跳转到登录页面
2. 输入访问令牌登录
3. 登录状态保存 7 天
4. 点击右上角"退出登录"可登出

## 📁 数据文件

- 任务数据：`tasks.json`
- 认证配置：`auth.json`（可选）

## 🚀 启动命令

```bash
cd /root/.openclaw/workspace/kankan-dashboard
node server.js
```
