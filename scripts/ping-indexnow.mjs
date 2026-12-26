#!/usr/bin/env node
/**
 * 将已上线站点的 sitemap URL 批量推送至 IndexNow（覆盖 Bing、Yandex、Naver、Seznam 等）。
 *
 * 用法：
 *   node scripts/ping-indexnow.mjs              # 从线上 sitemap-index.xml 抓取并提交
 *   node scripts/ping-indexnow.mjs --dry-run    # 仅解析并打印待提交 payload，不发送 POST
 *   node scripts/ping-indexnow.mjs --from-dist  # 从本地 dist/sitemap-*.xml 取清单（部署流程用），可加 --dry-run
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const HOST = 'zenine.github.io';
const BASE_URL = `https://${HOST}/lanposui-blog`;
const INDEXNOW_KEY = '8bdb6f4a248478e45759a9814bf10c25';
const KEY_LOCATION = `${BASE_URL}/${INDEXNOW_KEY}.txt`;
const SITEMAP_INDEX_URL = `${BASE_URL}/sitemap-index.xml`;
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_BATCH = 10000;
const REQUEST_TIMEOUT_MS = 15000;

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const fromDist = args.has('--from-dist');

function extractLocs(xml) {
  const locs = [];
  const regex = /<loc>\s*([^<\s]+)\s*<\/loc>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    locs.push(match[1]);
  }
  return locs;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'lanposui-blog-indexnow/1.0' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`GET ${url} 失败：HTTP ${res.status}`);
  }
  return res.text();
}

async function waitForKeyFile(maxAttempts = 6, delayMs = 5000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const text = (await fetchText(KEY_LOCATION)).trim();
      if (text === INDEXNOW_KEY) {
        return;
      }
      console.warn(`[IndexNow] 密钥文件内容不匹配（第 ${attempt}/${maxAttempts} 次）`);
    } catch (err) {
      console.warn(`[IndexNow] 等待密钥文件生效（第 ${attempt}/${maxAttempts} 次）：${err.message}`);
    }
    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(`线上密钥文件不可用或内容不匹配：${KEY_LOCATION}`);
}

async function collectUrlsFromDist() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexXml = await fs.readFile(path.join(distDir, 'sitemap-index.xml'), 'utf8');
  const childSitemaps = extractLocs(indexXml);
  const allUrls = [];

  for (const childUrl of childSitemaps) {
    const fileName = path.basename(new URL(childUrl).pathname);
    const childXml = await fs.readFile(path.join(distDir, fileName), 'utf8');
    allUrls.push(...extractLocs(childXml));
  }

  return allUrls;
}

async function collectUrlsOnline() {
  const indexXml = await fetchText(SITEMAP_INDEX_URL);
  const childSitemaps = extractLocs(indexXml);
  const allUrls = [];

  for (const childUrl of childSitemaps) {
    const childXml = await fetchText(childUrl);
    allUrls.push(...extractLocs(childXml));
  }

  return allUrls;
}

async function main() {
  const rawUrls = fromDist ? await collectUrlsFromDist() : await collectUrlsOnline();

  // IndexNow 规范要求：当 keyLocation 位于子路径时，提交的 URL 必须位于同一路径前缀下
  const urlList = [...new Set(rawUrls)].filter(
    (u) => u === BASE_URL || u.startsWith(`${BASE_URL}/`),
  );

  if (urlList.length === 0) {
    throw new Error('未从 sitemap 中解析到任何符合路径前缀的有效 URL');
  }

  console.log(`[IndexNow] 共解析有效 URL ${urlList.length} 条（前缀：${BASE_URL}/）`);

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          host: HOST,
          key: INDEXNOW_KEY,
          keyLocation: KEY_LOCATION,
          urlCount: urlList.length,
          sampleUrls: urlList.slice(0, 5),
        },
        null,
        2,
      ),
    );
    return;
  }

  await waitForKeyFile();

  for (let i = 0; i < urlList.length; i += MAX_URLS_PER_BATCH) {
    const batch = urlList.slice(i, i + MAX_URLS_PER_BATCH);
    const payload = {
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList: batch,
    };

    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    const body = await res.text();
    if (res.status !== 200 && res.status !== 202) {
      throw new Error(`IndexNow 提交失败：HTTP ${res.status} ${body}`);
    }

    console.log(
      `[IndexNow] 批次 ${i / MAX_URLS_PER_BATCH + 1} 提交成功：HTTP ${res.status}（${batch.length} 条 URL）`,
    );
  }
}

main().catch((err) => {
  console.error(`[IndexNow] 错误：${err.message}`);
  process.exit(1);
});
