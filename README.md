# LetChat

LetChat 是一个轻量聊天原型：

- 前端：原生 HTML / CSS / JavaScript
- 后端：Python FastAPI
- 数据库：Neon Postgres
- 媒体：图片、动图、语音消息，媒体接口支持 HTTP Range 分段播放

## 项目结构

```text
.
├── index.html              # 应用页面
├── config.js               # 前端运行时配置，公网部署时填写后端 API 地址
├── app.js                  # 前端状态、渲染、交互、录音/播放
├── styles.css              # 应用样式
├── schema.sql              # Postgres 表结构与约束
├── backend/
│   ├── main.py             # 兼容入口：uvicorn backend.main:app
│   ├── app.py              # FastAPI 应用装配、CORS、异常处理、路由注册
│   ├── config.py           # 环境变量、容量限制、缓存、连接池配置
│   ├── database.py         # schema 初始化、连接池生命周期、依赖注入
│   ├── dependencies.py     # 当前用户鉴权依赖
│   ├── security.py         # ID 校验、密码哈希、token 签发与解析
│   ├── serializers.py      # API 输出结构
│   ├── media_store.py      # 上传校验、媒体保存、Range 响应
│   ├── friend_service.py   # 好友关系/申请查询与写入辅助
│   ├── schemas.py          # Pydantic 输入模型
│   └── routes/
│       ├── auth.py
│       ├── profile.py
│       ├── friends.py
│       ├── messages.py
│       ├── media.py
│       ├── search.py
│       ├── health.py
│       └── static.py
└── requirements.txt
```

`backend.main:app` 仍然可用，内部只导出 `backend.app` 创建好的 FastAPI 实例。

## 配置

复制并填写 `.env`：

```bash
cp .env.example .env
```

示例：

```text
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler/neondb?sslmode=require&channel_binding=require"
DATABASE_DIRECT_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require&channel_binding=require"
APP_SECRET="replace-with-a-long-random-secret"
AUTO_INIT_DB="true"
```

建议：

- `DATABASE_URL` 使用 Neon pooled connection string，给 Web 请求使用。
- `DATABASE_DIRECT_URL` 使用 direct connection string，给 schema 初始化使用。
- 生产环境务必替换 `APP_SECRET`。

## 本地启动

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

访问：

```text
http://127.0.0.1:8000
```

## Netlify 发布

Netlify 适合托管本项目的前端静态文件，但不会自动运行 FastAPI 后端。公网发布需要“两段式”：

1. 前端：Netlify
2. 后端：Render、Railway、Fly.io、VPS 等可以运行 `uvicorn backend.main:app` 的平台
3. 数据库：Neon Postgres

### 1. 部署后端

以 Render 为例：

- New Web Service
- 连接 GitHub 仓库
- Runtime 选择 Python
- Build Command：

```bash
pip install -r requirements.txt
```

- Start Command：

```bash
uvicorn backend.main:app --host 0.0.0.0 --port $PORT
```

- Environment Variables：

```text
DATABASE_URL="你的 Neon pooled connection string"
DATABASE_DIRECT_URL="你的 Neon direct connection string"
APP_SECRET="一段足够长的随机字符串"
AUTO_INIT_DB="true"
ALLOWED_ORIGINS="https://soft-quokka-66d4b8.netlify.app"
```

如果后续绑定自定义域名，把 `ALLOWED_ORIGINS` 改成：

```text
ALLOWED_ORIGINS="https://soft-quokka-66d4b8.netlify.app,https://你的域名"
```

后端部署成功后，访问：

```text
https://你的后端域名/api/health
```

看到 `{"status":"ok"}` 表示后端和数据库连通。

### 2. 配置 Netlify 前端

编辑 [config.js](./config.js)，把 `apiBase` 改成你的后端域名：

```js
window.LETCHAT_CONFIG = {
  apiBase: "https://你的后端域名",
};
```

注意不要在末尾加 `/`。例如：

```js
window.LETCHAT_CONFIG = {
  apiBase: "https://letchat-api.onrender.com",
};
```

提交并推送到 GitHub，Netlify 重新部署后，登录请求会从：

```text
https://soft-quokka-66d4b8.netlify.app/api/auth/login
```

变成：

```text
https://你的后端域名/api/auth/login
```

### 3. Netlify 构建设置

如果使用 GitHub 导入仓库：

- Build command：留空
- Publish directory：项目根目录 `.`

因为本项目没有前端构建步骤，`index.html`、`app.js`、`styles.css`、`config.js` 可以直接作为静态文件发布。

### 常见错误

- 登录显示“请求失败”：前端没有连到后端，检查 `config.js` 的 `apiBase`。
- 浏览器控制台有 CORS 错误：后端 `ALLOWED_ORIGINS` 没包含 Netlify 域名。
- 后端启动失败：检查 Render/Railway 的环境变量，尤其是 `DATABASE_URL` 和 `APP_SECRET`。
- 本地能用、公网不能录音：浏览器要求麦克风在 HTTPS 或 localhost 下使用；Netlify HTTPS 是可用的。

## 语音消息策略

- 浏览器录音优先使用 `MediaRecorder`，不支持时回退到 Web Audio + WAV 编码。
- 单条语音最长 `61` 秒；到达上限后自动停止录音，并保留发送/取消选择。
- 点击语音后先进入加载态；浏览器确认真实播放后才展示播放波形。
- 媒体接口支持 `Range` 请求与长期缓存，便于音频分段播放和复播提速。

前端相关常量集中在 [app.js](./app.js) 顶部：

- `voiceMaxDurationMs`
- `voiceMinDurationMs`
- `voiceRecorderTimesliceMs`
- `voicePlaybackSyncMs`
- `searchDebounceMs`
- `refreshIntervalMs`
- `highlightDurationMs`

后端容量、缓存和连接池配置集中在 [backend/config.py](./backend/config.py)。

## 验证

```bash
node --check app.js
python3 -m compileall backend
```

如果要做运行级验证，需要先安装 `requirements.txt` 并配置可用的 Neon 数据库。

## 当前 API

- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/me`
- `GET /api/bootstrap`
- `PATCH /api/me`
- `POST /api/me/avatar`
- `GET /api/users/by-profile/{profile_id}`
- `GET /api/friends`
- `PATCH /api/friends/{friend_id}`
- `GET /api/search`
- `GET /api/friend-requests`
- `POST /api/friend-requests`
- `POST /api/friend-requests/{request_id}/accept`
- `POST /api/friend-requests/{request_id}/decline`
- `GET /api/messages/{friend_id}`
- `POST /api/messages`
- `POST /api/messages/upload`
- `GET /api/media/{media_id}`

## 后续扩展建议

- 加 WebSocket：复用当前 token 鉴权，服务端写入消息后向在线接收方实时推送。
- 消息分页：把 `GET /api/messages/{friend_id}` 的固定 `LIMIT 200` 改成游标分页。
- 媒体对象存储：当前媒体存在 Postgres `BYTEA`，原型简单；文件变大后可迁移到对象存储，只在数据库保存 metadata。
