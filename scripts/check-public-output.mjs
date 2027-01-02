import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { posts } from "../src/data/posts.ts";
import { publishInstant } from "../src/data/publishing.mjs";

const root = new URL("..", import.meta.url).pathname;

const pages = [
  join(root, "dist", "index.html"),
  join(root, "dist", "articles", "index.html"),
  join(root, "dist", "categories", "index.html"),
  join(root, "dist", "collections", "index.html"),
  join(root, "dist", "search", "index.html"),
  join(root, "dist", "about", "index.html"),
];

for (const page of pages) {
  const html = readFileSync(page, "utf8");

  assertIncludes(html, 'class="wechat-qr"', page);
  assertIncludes(html, "/lanposui-blog/images/wechat-qr.jpg", page);
  assertIncludes(html, "公众号二维码", page);
  // weixin.qq.com/r/mp/... 是有期限的二维码短链,过期后不再通向公众号(2026-09-09 实测已失效)。
  // CHANGELOG 2026-08-06 也因同类短链换过第 002 期的 wechat 字段。站内一律不再使用。
  assertExcludes(html, "weixin.qq.com/r/mp/", page);
  assertExcludes(html, ">001<", page);
  assertExcludes(html, ">002<", page);
  assertExcludes(html, `>${["旧", "文"].join("")}<`, page);
  assertExcludes(html, "issue-badge", page);
  assertExcludes(html, "post-issue", page);
  assertExcludes(html, "rail-issue", page);
  if (/\bNO\.\d{3}\b/.test(html)) {
    throw new Error(`${page} should not expose internal draft issue numbers (NO.xxx)`);
  }
}

const requiredFiles = [
  join(root, "dist", "rss.xml"),
  join(root, "dist", "robots.txt"),
  join(root, "dist", "sitemap-index.xml"),
  join(root, "dist", "google2240070b3808c919.html"),
  join(root, "dist", "pagefind", "pagefind.js"),
];

for (const file of requiredFiles) {
  readFileSync(file, "utf8");
}

// 定时文章:构建时未到发布时间的不进 sitemap(IndexNow 推送同源),也不进站内搜索;已发布的必须在
const sitemapFile = join(root, "dist", "sitemap-0.xml");
const sitemapXml = readFileSync(sitemapFile, "utf8");
const builtAt = statSync(sitemapFile).mtimeMs;
for (const post of posts) {
  const html = readFileSync(join(root, "dist", post.href, "index.html"), "utf8");
  if (publishInstant(post) > builtAt) {
    assertExcludes(sitemapXml, `${post.href}</loc>`, `sitemap (scheduled ${post.href})`);
    assertIncludes(html, 'data-pagefind-ignore="all"', post.href);
  } else {
    assertIncludes(sitemapXml, `${post.href}</loc>`, `sitemap (published ${post.href})`);
    assertExcludes(html, 'data-pagefind-ignore="all"', post.href);
  }
}

const home = readFileSync(join(root, "dist", "index.html"), "utf8");
assertIncludes(home, "按分类阅读", "home");
assertIncludes(home, "继续读相关判断", "home");
assertIncludes(home, 'rel="canonical"', "home");

// 对外定位:首页大字、meta 描述与关于页用同一句话,每页都能走到关于页
const tagline = ["医疗 AI 进医院之后的账：", "谁付钱，谁签字，谁担责。"];
const about = readFileSync(join(root, "dist", "about", "index.html"), "utf8");
for (const [html, label] of [[home, "home"], [about, "about"]]) {
  const h1 = (html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "").replace(/<[^>]+>/g, "");
  for (const part of tagline) assertIncludes(h1, part, `${label} h1 tagline`);
  assertIncludes(html, `<meta name="description" content="${tagline.join("")}`, `${label} meta description`);
}
assertIncludes(about, "mailto:lanposui@gmail.com", "about contact");
for (const page of pages) {
  assertIncludes(readFileSync(page, "utf8"), 'href="/lanposui-blog/about/"', page);
}

const search = readFileSync(join(root, "dist", "search", "index.html"), "utf8");
assertIncludes(search, "new PagefindUI(", "search page");

// 品牌签名元素:页眉品牌弧、首页大弧、深色页脚带
assertIncludes(home, 'class="brand-arc"', "home");
assertIncludes(home, 'class="hero-arc"', "home");
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  assertIncludes(html, 'class="footer-inner"', page);
  assertIncludes(html, 'class="footer-qr"', page);
  assertExcludes(html, 'href="http://', page);
}
assertIncludes(home, "fetchpriority", "home");

// 文章页:阅读进度弧 + 阅读时长
const articleDirs = readdirSync(join(root, "dist", "articles"), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .filter(entry => {
    const html = readFileSync(join(root, "dist", "articles", entry.name, "index.html"), "utf8");
    return !html.includes('http-equiv="refresh"');
  });
if (articleDirs.length === 0) {
  throw new Error("dist/articles has no article pages");
}
for (const dir of articleDirs) {
  const article = readFileSync(join(root, "dist", "articles", dir.name, "index.html"), "utf8");
  assertIncludes(article, 'class="progress-arc"', `article ${dir.name}`);
  assertIncludes(article, "分钟", `article ${dir.name}`);
  assertIncludes(article, 'class="article-share"', `article ${dir.name}`);
  assertIncludes(article, "data-share-url=", `article ${dir.name}`);
  assertIncludes(article, "复制链接", `article ${dir.name}`);
  assertIncludes(article, ">分享<", `article ${dir.name}`);
  assertIncludes(article, "公众号", `article ${dir.name}`);
}

// 前端脚本存活 + 滚动显现必须安全失败
// 由 2026-09-08 消融实验得出:整个 site.js 不加载时,html.js [data-reveal]{opacity:0} 仍生效,
// 而解除透明的 revealed 类永远不会来,页面大面积空白且旧断言全绿。
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  if (!html.includes("data-reveal")) continue;

  // 1) 根元素的 js 类只能由打包脚本添加。内联脚本无条件添加 = 脚本挂掉时内容永久不可见(危险失败)。
  //    视图切换时给下一个文档补 js 类是允许的,但必须先判断当前文档确实有该类。
  assertExcludes(html, 'documentElement.classList.add("js")', `${page} inline js-class guard`);

  // 2) 页面必须真的链上一个含滚动显现逻辑的模块脚本,否则 site.js 失联无人察觉。
  const moduleSrcs = [...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)].map(m => m[1]);
  const revealShipped = moduleSrcs.some(src => {
    const file = join(root, "dist", src.replace(/^\/lanposui-blog\//, ""));
    try {
      return readFileSync(file, "utf8").includes("revealed");
    } catch {
      return false;
    }
  });
  if (!revealShipped) {
    throw new Error(`${page} has [data-reveal] but no linked module script containing the reveal logic`);
  }
}

// 每个文章页只能有一个 h1。PostLayout 已渲染标题,正文再留一个 `# 标题` 会重复显示,
// 同时是多 H1 的 SEO 缺陷(2026-09-04 审阅发现六篇如此)。
for (const dir of articleDirs) {
  const article = readFileSync(join(root, "dist", "articles", dir.name, "index.html"), "utf8");
  const h1Count = (article.match(/<h1\b/g) ?? []).length;
  if (h1Count !== 1) {
    throw new Error(`article ${dir.name} has ${h1Count} <h1>, expected exactly 1`);
  }
}

// 文章详情页也要跑通用断言。
// 2026-09-08 消融实验发现:上面的 pages 数组只含 5 个列表页,把主题切换、页脚二维码、
// canonical 只从文章页移除时测试全绿,而 canonical 缺失有直接 SEO 后果。
for (const dir of articleDirs) {
  const article = readFileSync(join(root, "dist", "articles", dir.name, "index.html"), "utf8");
  assertIncludes(article, 'rel="canonical"', `article ${dir.name}`);
  assertIncludes(article, 'class="theme-toggle"', `article ${dir.name}`);
  assertIncludes(article, 'class="footer-inner"', `article ${dir.name}`);
  assertIncludes(article, 'class="footer-qr"', `article ${dir.name}`);
  assertExcludes(article, 'href="http://', `article ${dir.name}`);
}

// SEO:404 页、作者实体、站点/面包屑结构化数据、WebP 封面、正文图懒加载
readFileSync(join(root, "dist", "404.html"), "utf8");
assertIncludes(home, '"@type":"WebSite"', "home");
assertIncludes(home, '"name":"ZENINEXU"', "home");
assertIncludes(home, ".webp", "home");
assertExcludes(home, '"name":"Azen"', "home");
let lazyImageSeen = false;
let bodyImageDimensionsSeen = false;
for (const dir of articleDirs) {
  const article = readFileSync(join(root, "dist", "articles", dir.name, "index.html"), "utf8");
  assertIncludes(article, '"name":"ZENINEXU"', `article ${dir.name}`);
  assertIncludes(article, '"@type":"BreadcrumbList"', `article ${dir.name}`);
  assertExcludes(article, '"name":"Azen"', `article ${dir.name}`);
  // 只看正文 prose 区:页脚二维码图硬编码了 loading="lazy" 且自带宽高,
  // 会把「正文图懒加载」这条保障整个兜住(2026-09-08 消融实验实测)。
  const proseMatch = article.match(/class="prose"[\s\S]*?<\/article>/);
  const prose = proseMatch ? proseMatch[0] : "";
  const lazyImageTags = [...prose.matchAll(/<img\b[^>]*loading="lazy"[^>]*>/g)].map(match => match[0]);
  if (lazyImageTags.length > 0) {
    lazyImageSeen = true;
    for (const tag of lazyImageTags) {
      assertMatches(tag, /\bwidth="\d+"/, `article ${dir.name} lazy image width`);
      assertMatches(tag, /\bheight="\d+"/, `article ${dir.name} lazy image height`);
      bodyImageDimensionsSeen = true;
    }
  }
}
if (!lazyImageSeen) {
  throw new Error("no article page has lazy-loaded body images inside .prose");
}
if (!bodyImageDimensionsSeen) {
  throw new Error("no article page has dimensioned body images");
}
const webpCovers = [
  join(root, "dist", "images", "001-blue-broken-semicircle-cover.webp"),
  join(root, "dist", "images", "002-chopping-vs-herding-cover.webp"),
];
for (const file of webpCovers) {
  readFileSync(file);
}

// 全局样式:暗色模式、选中色、键盘焦点、hover 反馈
const cssDir = join(root, "dist", "_astro");
const cssBundle = readdirSync(cssDir)
  .filter(name => name.endsWith(".css"))
  .map(name => readFileSync(join(cssDir, name), "utf8"))
  .join("\n");
assertMatches(cssBundle, /prefers-color-scheme:\s*dark/, "css bundle dark mode");
assertMatches(cssBundle, /::selection/, "css bundle selection color");
assertMatches(cssBundle, /:focus-visible/, "css bundle focus outline");
assertMatches(cssBundle, /:hover/, "css bundle hover feedback");

// 亮/暗主题手动切换:防闪烁脚本、切换按钮、手动主题选择器、阴影 token
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  assertIncludes(html, 'class="theme-toggle"', page);
  assertIncludes(html, 'class="theme-toggle-text"', page);
  assertIncludes(html, ">跟随<", page);
  assertIncludes(html, "theme-choice", page);
}
assertMatches(cssBundle, /data-theme/, "css bundle manual theme selector");
assertMatches(cssBundle, /--shadow-hover/, "css bundle shadow token");

// 页脚:构建日期与 RSS 引导
assertIncludes(home, "最近更新于", "home");
assertIncludes(home, "订阅 RSS", "home");

// 滚动显现与首页 Hero 弧生长动画
assertIncludes(home, "data-reveal", "home");
assertMatches(cssBundle, /arc-draw/, "css bundle hero arc draw");
assertMatches(cssBundle, /\.feature[^{]* img[^{]*\{[^}]*object-fit:contain/, "css bundle home feature image contains full cover");
const homeArticleIndex = home.match(/<section[^>]+aria-labelledby="article-list-title"[^>]*>([\s\S]*?)<\/section>/)?.[1];
if (!homeArticleIndex) {
  throw new Error("home is missing the article index");
}
assertExcludes(homeArticleIndex, "<img", "home article index");
assertIncludes(homeArticleIndex, 'href="/lanposui-blog/articles/"', "home article index");
const homeFeatureHref = extractCardHref(home, "feature");
const homeIndexHrefs = [...homeArticleIndex.matchAll(/<li[^>]+data-publish-at="\d+"[^>]*>\s*<a[^>]+href="([^"]+)"/g)]
  .map(match => match[1]);
assertExcludes(homeArticleIndex, `href="${homeFeatureHref}"`, "home article index");

// 灯箱、代码块复制按钮与标题锚点图标尺寸样式
assertMatches(cssBundle, /lightbox/, "css bundle lightbox");
assertMatches(cssBundle, /copy-code/, "css bundle copy button");
assertMatches(cssBundle, /\.anchor-icon[^{]*\{[^}]*width:/, "css bundle heading anchor icon size");

// 归档页:按年份分组 + 封面缩略图
const archive = readFileSync(join(root, "dist", "articles", "index.html"), "utf8");
assertIncludes(archive, 'class="year-block"', "archive");
assertMatches(archive, /year-block[\s\S]*?>\d{4}</, "archive year headings");
assertIncludes(archive, 'class="thumb', "archive");
assertIncludes(archive, "data-publish-at=", "archive scheduled publish metadata");

// 归档页必须列出 posts.ts 里的每一篇(含未到 publishAt 的定时文章——详情页与入口始终生成,
// 列表由客户端按 data-publish-at 运行时隐藏)。此处不写死任何具体 slug:
// CHANGELOG 2026-08-06 清理过一次数据绑定断言,2026-09-04 审阅发现又被写回了具体文章 slug。
const postsSource = readFileSync(join(root, "src", "data", "posts.ts"), "utf8");
const postHrefs = [...postsSource.matchAll(/href:\s*"(\/articles\/[^"]+)"/g)].map(m => m[1]);
if (postHrefs.length === 0) {
  throw new Error("posts.ts yielded no article hrefs");
}
for (const href of postHrefs) {
  assertIncludes(archive, `/lanposui-blog${href}`, "archive lists every post in posts.ts");
  const url = `/lanposui-blog${href}`;
  if (url !== homeFeatureHref && !homeIndexHrefs.includes(url)) {
    throw new Error(`home article index is missing a scheduled link for ${url}`);
  }
}

const collectionsIndex = readFileSync(join(root, "dist", "collections", "index.html"), "utf8");
assertIncludes(collectionsIndex, "/lanposui-blog/collections/agent-harness/", "collections scheduled collection");
assertIncludes(collectionsIndex, "data-publish-at=", "collections scheduled publish metadata");

const categoriesIndex = readFileSync(join(root, "dist", "categories", "index.html"), "utf8");
assertIncludes(categoriesIndex, "/lanposui-blog/categories/ai-engineering/", "categories scheduled category");
assertIncludes(categoriesIndex, "data-publish-at=", "categories scheduled publish metadata");

// 文章页:目录、标题锚点、构建期 OG 图，以及正文不得残留未解析的原始 ** 加粗标记
for (const dir of articleDirs) {
  const article = readFileSync(join(root, "dist", "articles", dir.name, "index.html"), "utf8");
  assertIncludes(article, 'class="toc-list"', `article ${dir.name}`);
  assertIncludes(article, 'class="heading-anchor"', `article ${dir.name}`);
  assertIncludes(article, `/lanposui-blog/og/${dir.name}.png`, `article ${dir.name}`);
  readFileSync(join(root, "dist", "og", `${dir.name}.png`));
  const mastheadMatch = article.match(/<header class="article-masthead"[\s\S]*?<\/header>/);
  if (mastheadMatch && /\bNO\.\d{3}\b/.test(mastheadMatch[0])) {
    throw new Error(`article ${dir.name} masthead should not expose internal issue number`);
  }
  const proseMatch = article.match(/<div class="prose"[^>]*>([\s\S]*?)<\/div>\s*(?:<nav class="toc"|<\/div>)/);
  if (proseMatch) {
    const proseWithoutCode = proseMatch[1]
      .replace(/<pre[\s\S]*?<\/pre>/g, "")
      .replace(/<code[\s\S]*?<\/code>/g, "");
    assertExcludes(proseWithoutCode, "**", `article ${dir.name} prose raw bold syntax`);
  }
}

// OG 模板:右侧蓝弧应完整落在 1200px 画布内,避免社交卡片右缘裁切。
const ogTemplate = readFileSync(join(root, "src", "pages", "og", "[slug].png.ts"), "utf8");
const ogArcTransform = ogTemplate.match(/<g transform="translate\((\d+(?:\.\d+)?) 320\) scale\((\d+(?:\.\d+)?)\)">/);
if (!ogArcTransform) {
  throw new Error("OG template is missing the brand arc transform");
}
const ogArcLeft = Number(ogArcTransform[1]);
const ogArcScale = Number(ogArcTransform[2]);
const ogArcRight = ogArcLeft + 194 * ogArcScale;
if (ogArcRight > 1200) {
  throw new Error(`OG brand arc is clipped at right edge: ${ogArcRight}px > 1200px`);
}

// 图片宽高属性:首页封面与正文图构建期补齐,消除 CLS
assertMatches(
  home,
  /class="feature"[\s\S]*?<img[^>]+width="\d+"[^>]+height="\d+"/,
  "home feature image dimensions",
);
function assertIncludes(html, expected, page) {
  if (!html.includes(expected)) {
    throw new Error(`${page} is missing ${expected}`);
  }
}

function assertMatches(text, pattern, label) {
  if (!pattern.test(text)) {
    throw new Error(`${label} is missing ${pattern}`);
  }
}

function assertExcludes(html, unexpected, page) {
  if (html.includes(unexpected)) {
    throw new Error(`${page} should not include ${unexpected}`);
  }
}

function extractCardHref(html, className) {
  const match = html.match(new RegExp(`<a class="${className}" href="([^"]+)"`));
  if (!match) {
    throw new Error(`home is missing href for ${className}`);
  }
  return match[1];
}
