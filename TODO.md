# TODO

## 搜索引擎提交（需本人登录）

- [x] 2026-12-25 已完成 Google Search Console 与 Bing Webmaster Tools 后台登记：① GSC 已重新提交 `sitemap-index.xml` 与 `sitemap-0.xml`，并为 `178`、`167`、`163`、`164`、`165`、`090`、`162` 共 7 篇最新重点文章请求编入索引（全部成功入队）；② Bing Webmaster Tools 已通过 GSC 一键导入认领 `https://zenine.github.io/lanposui-blog/`，两条 sitemap 已自动导入并进入 Processing（IndexNow 自动推送已在 `.github/workflows/deploy.yml` 运行）。百度按裁定不做。
- [ ] 2026-12-27 之后抽空复查一次 GSC 与 Bing 后台：确认两条 sitemap 由“无法抓取/Processing”转为抓取成功、新文章已显示编入索引。
- [ ] 如需补全早期文章收录，可在 GSC 为历史篇 `077`、`078`、`092`、`098`、`108`、`115`、`148`、`149`、`150`、`158` 按需抽查请求编入索引（若 sitemap 抓取转绿则无需逐条手工点）。

## 内容待补

- [x] 第 078 期公众号正式链接已核验齐备（`https://mp.weixin.qq.com/s/qYTJpq9FQkLkT3G4dYrw_A`，实测首发 `2026-09-15 19:01`），双仓均已回填。

## 跨库遗留（修在 writing-craft）

- [x] 2026-12-25 核实三项跨库遗留均已结清：① `writing-craft/AGENTS.md` 已固化「公开正文唯一事实源 = 公众号已发版」；② `正式发布跟踪清单.md` 第 108 期已归档并回填双端链接；③ `077` 旧文章 URL slug 已全库清零（仅余 `images/077-medical-ai-benchmark-cover.webp` 封面文件名）。

## 暂缓（有明确决策）

- 域根 `robots.txt`（需新建 `Zenine/zenine.github.io` 根仓库）暂缓：手动提交 sitemap 后无增量价值，且根仓库占据 github.io 根路径；未来做根域个人主页时捎带。项目内 `/lanposui-blog/robots.txt` 爬虫不读，保留作声明。
- 产物断言的「读者价值」未回答：读者侧度量于 2026-08-31 裁决不再回填，需先接上 Search Console 展现与点击数据。消融结论见 `docs/assertion-ablation-2026-09-08.md`。
- 不要削弱 `npm test`：链路见 `AGENTS.md`「工程与视觉规范」，CI 接在 `.github/workflows/deploy.yml` 的部署门上。
