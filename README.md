# 梁山水泊胶带股份有限公司官网

矿用阻燃输送带制造商企业站。2026-12-21 从 Manus 迁移：静态前端 + Supabase 后端，
保留管理后台与询价留言，不再依赖 Manus。

## 架构

- 前端：React 19 + Vite + wouter，纯静态构建，部署到 GitHub Pages。
  深链接刷新靠构建时生成的 `dist/404.html`（与 `index.html` 相同）回退。
- 后端：Supabase（复用字间项目，表一律 `kuangdai_` 前缀，与字间数据隔离）。
  - `kuangdai_site_content`：整站内容 JSON（企业信息/产品/资讯/案例/资质/服务/厂区/首页）。
    公众可读（RLS），只有管理员 RPC 能写。
  - `kuangdai_inquiries`：询价留言。公众只能提交（insert），不能读取。
  - `kuangdai_admins` / `kuangdai_admin_sessions`：管理员账号（bcrypt 哈希）与会话
    （令牌只存 SHA-256 哈希，12 小时过期，连续输错 5 次锁定 15 分钟）。
    两表无公开 policy，只能经 `kuangdai_admin_*` security definer RPC 访问。
  - Storage 公共桶 `kuangdai-media`：公开读；上传必须带有效管理员会话令牌请求头
    `x-kuangdai-admin-token`（Storage RLS 校验）。
- 前端数据层在 `client/src/lib/api.ts`，只含 Supabase publishable key（公开密钥，
  权限由 RLS/RPC 控制）。service_role / 管理 token 绝不能进入前端。
- 数据库结构见 `supabase/schema.sql`，迁移时的真实内容种子见 `supabase/seed-content.json`。
- 注意：种子内容里的图片仍指向原 Manus 存储的绝对 URL（33 张），尚未迁入
  `kuangdai-media` 桶；后台新上传的图片直接进新桶。图片迁移待后续处理，
  在此之前不要删除原 Manus 站点。

## 本地运行

```bash
pnpm install
pnpm dev        # 开发服务器，PORT 可覆盖，默认 3000
pnpm check      # tsc 类型检查
pnpm test       # vitest
pnpm build      # 产出 dist/（含 404.html 回退）
pnpm preview    # 预览构建产物
```

## 部署（GitHub Pages）

1. 把本仓库推到 GitHub，Settings → Pages 选择从分支或 GitHub Actions 部署 `dist/`。
2. 推荐绑定自定义域名（根路径，`base` 保持 `/`）。
   若只能用 `https://<user>.github.io/<repo>/` 子路径，构建时设置
   `VITE_BASE_PATH=/<repo>/`；注意站内链接为根路径，子路径下跳转会出问题，
   因此子路径仅作临时预览，正式上线请绑域名。

## 管理后台

- 入口：`https://你的域名/admin`，用户名 `admin` + 管理员密码登录（见 ADMIN_GUIDE.md）。
- 改密码：后台「账号与权限」页自助修改（至少 10 位），改后其他设备会话注销。
- 忘记密码：在 Supabase SQL 中重置 `kuangdai_admins.password_hash`
  （`extensions.crypt('新密码', extensions.gen_salt('bf', 12))`），内容与留言不受影响。
- 初始化新库：执行 `supabase/schema.sql`，再插入管理员行与
  `supabase/seed-content.json` 内容（写入 `kuangdai_site_content` 的 `main` 行）。
