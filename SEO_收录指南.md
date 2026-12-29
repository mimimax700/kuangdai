# 三个网站搜索引擎收录指南（从易到难，百度最后）

站点：水泊胶带 shuipobelt.com（原 kuangdai.duckdns.org，2026-12-29 换域名） / 字间 zijian.duckdns.org / 雾岛图鉴 mistatlas.duckdns.org
每个站都要在各平台单独添加、单独验证。密码/验证码不要发聊天，自己在平台登录。

## 第 1 步（免账号，已预置，部署后自动）：必应 IndexNow
- 三个站根目录已放 IndexNow key 文件，部署上线后运行各项目 `node scripts/indexnow-push.mjs`，
  全部 sitemap URL 一次推给必应（及 Yandex 等 IndexNow 参与方）。200/202 即成功。
- 必应国内可直接用；想看数据再注册 Bing Webmaster（bing.com/webmasters），可从 Google Search Console 导入站点免验证。

## 第 2 步（免登录提交，手动点一次）：搜狗网址提交
- 打开 help.sogou.com/submit.html，填网站首页地址提交（三个站各一次）。只能交首页，属"报个到"。
- 360 的 URL 提交入口 zhanzhang.so.com/?m=siteSubmit 现在会跳回首页、需登录，归到第 3 步。

## 第 3 步（注册站长平台，逐个验证+交 sitemap）：360 → 神马 → 搜狗
顺序按容易程度；每个平台流程相同：注册登录 → 添加网站（填 https://域名/）→ 选「HTML 标签验证」
→ 把平台给的 content 值发给 Muse（这串是公开验证码、不是密码，可以发）→ Muse 填入并部署
（水泊胶带填 seo-verification.json；字间/雾岛填 index.html 占位注释处）→ 回平台点「验证」
→ 在「sitemap/链接提交」里填 https://域名/sitemap.xml 提交。
- 360：zhanzhang.so.com（360 账号登录）
- 神马：zhanzhang.sm.cn（阿里/淘宝账号登录，覆盖 UC/夸克移动搜索）
- 搜狗：zhanzhang.sogou.com（微信/QQ 账号；sitemap 可能是邀请制，没入口就用链接手动提交首页+主要页面）

## 第 4 步（最后）：百度搜索资源平台
- ziyuan.baidu.com，百度账号登录 → 用户中心 → 站点管理 → 添加网站 → 文件验证或 HTML 标签验证
  （标签 content 值发给 Muse 填入部署，或下载验证文件发给 Muse 放根目录）→ 点验证。
- 验证后：资源提交 → 普通收录 → 手动提交（粘贴主要页面 URL，水泊胶带中文 30 条在 sitemap.txt）
  / sitemap 提交（填 sitemap.xml 地址；注意百度 sitemap 工具可能只对已 ICP 备案站点开放，
  duckdns 子域名无备案，若无此入口就用手动提交+API）/ API 提交（平台给 token 后发给 Muse，
  注意 token 相当于密钥，只发给 Muse 配置、不要公开）。
- 现实预期：无备案+境外托管（GitHub Pages）的站点百度收录慢、可能只收首页；长期想做好百度，
  建议注册自有域名并备案、国内或香港服务器。先把前三步做完，百度当加分项。

## 已预置（代码侧）
- robots.txt：允许 Baiduspider/搜狗/360Spider/YisouSpider，指向 sitemap，Host 声明。
- sitemap.xml（水泊胶带中英 60 条、字间中英 2 条、雾岛 1 条）+ 水泊胶带 sitemap.txt（中文 30 条）。
- 每页 title/description/keywords（水泊胶带按页面生成，含矿用输送带/钢丝绳芯/阻燃等词）。
- IndexNow key 文件 + 推送脚本；各平台验证标签占位机制。
