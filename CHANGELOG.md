# CHANGELOG

## 2027-01-02

- 写明推送 `main` 即公开发布、每次须用户当轮确认（`AGENTS.md`）。
- 未到发布时间的文章不再进站点地图、IndexNow 推送和站内搜索，补产物断言（`publishing.mjs`、`astro.config.mjs`、`PostLayout.astro`）。
- 同步第 180 期《AI 写病历白送了，大医院的老 HIS 也会沦为赠品吗？》正文、封面与两张信息图（`ai-scribe-free-hospital-his-giveaway.md`、`posts.ts`）。
- 首页大字与默认描述改为“医疗 AI 进医院之后的账”，新增关于页和导航入口（`about.astro`、`blog.ts`），补产物断言。
- 修复手机端公众号二维码弹层超出屏幕右侧（`BaseLayout.astro`）。

## 2026-12-27

- 同步第 179 期《“大睡理论”火了，医疗行业也能躺着等新模型吗？》正文、封面与证据卡（`great-sleep-medical-guidelines.md`、`posts.ts`）。
- 将首页“已发布文章”列表日期挪至左侧等宽栏作为视觉锚点（`src/pages/index.astro`）。
- 移除首页、文章列表、分类、合集与文章页扉页的 `NO.xxx` 期号展示，`issue` 仅保留为跨库对账元数据并补产物断言。
- 删除已落实的根目录文档审阅：`docs/archive/reviews/2026-12-20-根目录文档审阅.md`。

## 2026-12-26

- 部署后改用本次构建的 sitemap 推送 IndexNow，并给请求加 15 秒超时（`deploy.yml`、`ping-indexnow.mjs`）。

## 2026-12-22

- 同步母本规范 8 篇已发文章的 CommonMark 中文标点加粗边界写法，确保全平台 Markdown 解析兼容。
- 升级 `077`、`078`、`090`、`092` 四篇已发文章的临床实证案例与脱敏口径，接入部署后 IndexNow 自动推送（43 条 URL 返回 `HTTP 202`），并在 `TODO.md` 登记 Search Console / Bing 后台登录核验项。

## 2026-12-20

- 改写 README 的博客介绍，将 TODO 中的维护决定分入项目规则和归档。

## 2026-12-08

- 接入 `remark-cjk-friendly` 修复中文标点贴边加粗漏解析问题，并在构建校验中禁止正文残留原始 `**`。
- 为 12 篇已发文章补齐关键词高亮并与母本同步，同时修整 2021—2023 三篇早期旧文的标题层级与关键词标亮。
- 全站重构为深海蓝蓝图刊物风，统一正文蓝破碎排印、左文右图文章扉页及两级高亮分类/合集目录。
- 为 2022 年「砍柴与放羊」和 2023 年 ChatGPT 旧文补齐 WebP 封面及文章页、归档元数据。
- 在博客两篇「砍柴与放羊」文章的延伸阅读中互链，标明 2022 年旧文与 2026 年系列开篇的关系。

## 2026-12-07

- 同步第 090 期公众号正文、首发时间与正式链接，新增封面和混合质控架构图。
- 将 `src/pages/index.astro` 的已发布文章区改为单列日期索引，统一标题、分类和归档入口的排版。

2026-09-30 及以前的记录见 [docs/archive/changelog-2026-09-30-及以前.md](docs/archive/changelog-2026-09-30-及以前.md)。

## 2026-12-03

- 同步第 098 期正文、双源元数据与两张 WebP 图，路径 `articles/medical-ai-scribe-roi/`，公众号发送 2026-11-25 20:14。

## 2026-11-12

- 同步第 092 期正文、双源元数据与两张图，路径 `articles/hospital-agent-ready/`，公众号发送 2026-11-09 20:10。
- Pages 工作流 `43244197685` 部署成功，线上文章、两图与 sitemap 返回 200 且含新 URL。

## 2026-11-06

- 同步第 158 期 `medical-ai-next-bet` 双源元数据与 WebP 封面，按发送时间 2026-11-06 22:08 公开。
- 回填第 115 期公众号链接，`publishAt` 校准为实测 2026-11-05 18:40（双源）。

## 2026-11-05

- 发布第 115 期 `personal-health-world-model`：正文用线上预览版，含双源元数据与四张 WebP 图。
- Search Console 为 115 期请求编入索引并补交 `sitemap-0.xml`。
