# cpxjazz (Vue 3 + Vite + Cloudflare)

暖杏樱粉 Bento 风格个人 Wiki / 博客与硬件手记站点，基于 **Vue 3 + TypeScript + Vite + Tailwind CSS v4** 构建，集成与参考站同款 **Chino Live2D** 看板娘，开箱适配 **Cloudflare Pages / Cloudflare Workers Static Assets** 部署。

## 本地开发

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

构建产物输出至 `dist/` 目录。

## 媒体与散步日记

- 图片/音频不在仓库里：站点图片、背景音乐、散步日记照片都放在对象存储，
  页面通过 `/media/<key>` 按需请求（滚动到/点播放才加载，`loading="lazy"`），
  Worker 支持 Range（音频拖动）与长缓存。后端优先 R2 桶 `neko-wiki-media`，
  账号未开通 R2 时自动退到同名 KV，开通后迁移对象并带上 R2 binding 即可。
- 散步日记在 `/diary`（列表）与 `/diary/:slug`（详情），索引在 `src/data/diary-index.json`、
  每篇详情在 `src/data/diary-entries/<slug>.json` 按需加载，照片 key 为 `diary/<slug>/NN.jpg`。
- 背景音乐是全局单例播放器（`src/stores/musicStore.ts` + App 根部 audio），
  路由切换不断歌，非首页有悬浮小播放器。

## 部署到 Cloudflare

### 方式一：Cloudflare Pages（推荐，连接 Git 自动部署）
1. 将代码推送到 GitHub / GitLab。
2. 在 Cloudflare Dashboard -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**。
3. 构建命令填写：`npm run build`
4. 构建输出目录填写：`dist`
5. `public/_redirects` 已包含 `/* /index.html 200`，支持 Vue Router History 模式刷新不 404。

### 方式二：Cloudflare Workers Static Assets（命令行一键部署）
项目根目录已包含 `wrangler.jsonc`（配置了 `not_found_handling: "single-page-application"`）：

```bash
npx wrangler login
npm run deploy:cf
```

## 音频署名（CC BY 4.0）

内置背景音乐来自 Kevin MacLeod ([incompetech.com](https://incompetech.com))，遵循 Creative Commons: By Attribution 4.0 License：
- *Carefree* — Kevin MacLeod
- *Lobby Time* — Kevin MacLeod

