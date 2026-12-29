# 自托管部署（192.168.0.134）

这套部署同时跑了两种形态：

- `8787`：纯 Web 版（HTTP / HTTPS 同端口，由 mux 按是否 TLS 分流）
- `8789`：CLI 本地版（服务端工作区存储），nginx 反代 + Cookie 登录网关

## 结构

- `docker-compose.yml`：`app-http` / `app-https` / `mux` / `local` / `local-proxy` / `local-auth`
- `nginx/mux.conf`：监听 8787，`ssl_preread_protocol` 分流到 app-http（明文）或 app-https（TLS）
- `nginx/https-web.conf`、`nginx/http-web.conf`：纯 Web 静态站点配置（含插件模块同源映射）
- `nginx/local-gateway.conf`：8789 的 HTTPS + `auth_request` 登录网关；把 Host/Origin 改写成 127.0.0.1:17371 以通过 CLI 后端的本机同源校验
- `auth/server.js`：登录页、会话 Cookie（HMAC，7 天）、`/logout`、`/ic-upload` 上传接口
- `migrate/`：浏览器 IndexedDB 备份导出（`ic-migrate.html`）、转换脚本 `convert_backup.py`、自动导入 `autoimport.sh`
- `ui/`：注入到 CLI 前端的脚本：退出登录按钮 `ic-logout.js`、加入资产文件夹选择与查重 `ic-save-folder.js`、非安全上下文 `crypto.subtle` 垫片 `insecure-context-crypto.js`

## 环境变量

在部署目录的 `.env` 里设置（不要提交到 git）：

- `AUTH_USER` / `AUTH_PASS` / `AUTH_SECRET`（会话签名密钥）
- `UPLOAD_TOKEN`（`ic-upload` 校验用）

`ic-migrate.html` 里的 `__UPLOAD_TOKEN__` 需要替换成同一个 `UPLOAD_TOKEN`。

## 证书

`server.crt`、`server.key` 放在 `/opt/infinite-canvas-web/https-stage/`（证书与私钥不入库），由本机 CA 签发，SAN 为 `IP:192.168.0.134`。

## 备注

- CLI 后端只绑定 `127.0.0.1:17371`，所以 `local-proxy` 必须用 `network_mode: "service:local"` 共享它的网络命名空间；`ic-local` 重启后要把 `local-proxy`、`local-auth` 一起重建
- `ic-migrate.html` 的导出格式是浏览器 `localStorage` + 全部 IndexedDB 数据库；转换脚本按 CLI 的 FsStorage 目录规则落盘（资产库要写到 `library/state.json`，调用脚本写到 `scripts/state.json`）
- 纯 Web 版对旧数据源做过的修复（b64_json 优先、response_format、ws/wss、重新生成不回填输入框等）见同仓库 `fix(...)` 提交