/**
 * 小红书抓取适配器
 * 使用 Playwright 作为真实供数层
 *
 * 使用方法：
 * npx ts-node scripts/xhs_playwright_crawler.ts <url>
 */

import { chromium, Browser, Page, Request, Response } from 'playwright';
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';

// 本地模块
import { CrawlWorkflow, CrawlConfig, CrawlContext } from '../modules/scraper/workflow';
import { ExtractionResult } from '../modules/scraper/schema';

interface NetworkPayload {
  url: string;
  status: number;
  headers: Record<string, string>;
  body: string;
}

interface CrawlInput {
  inputUrl: string;
  normalizedUrl: string;
  html: string;
  networkPayloads: NetworkPayload[];
  pageState: object | null;
  screenshotPath: string;
}


/**
 * 主抓取函数
 */
async function crawl(url: string): Promise<ExtractionResult> {
  console.log(`\n[开始抓取] ${url}`);
  console.log('='.repeat(60));

  // Step 1: 启动浏览器
  const { browser, page } = await launchBrowser();

  try {
    // Step 2: 监听网络响应
    const networkPayloads: NetworkPayload[] = [];
    await setupNetworkListener(page, networkPayloads);

    // Step 3: 打开页面
    console.log('[1/6] 打开页面...');
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(2000); // 等待动态内容加载

    // Step 4: 读取页面 HTML
    console.log('[2/6] 读取 HTML...');
    const html = await page.content();

    // Step 5: 读取 page state
    console.log('[3/6] 读取 page state...');
    const pageState = await extractPageState(page);

    // Step 6: 保存截图
    console.log('[4/6] 保存截图...');
    const noteId = extractNoteId(url);
    const screenshotPath = await saveScreenshot(page, noteId);

    // Step 7: 组装数据
    console.log('[5/6] 组装数据...');
    const input: CrawlInput = {
      inputUrl: url,
      normalizedUrl: `xiaohongshu://note/${noteId}`,
      html,
      networkPayloads,
      pageState,
      screenshotPath
    };

    // Step 8: 调用抓取模块
    console.log('[6/6] 调用抓取模块...');
    const result = await callScraperModule(input, noteId);

    console.log('\n[结果]');
    console.log(`  success: ${!result.error_code}`);
    console.log(`  sourceUsed: ${result.source_used}`);
    console.log(`  qualityScore: ${result.quality_score.toFixed(2)}`);
    console.log(`  noteId: ${result.note_id}`);
    console.log(`  title: ${result.title?.substring(0, 30) || '(无)')}...`);
    console.log(`  author: ${result.author || '(无)'}`);
    console.log(`  errorCode: ${result.error_code || '(无)'}`);
    console.log(`  missingFields: [${result.missing_fields.join(', ')}]`);

    return result;

  } finally {
    await browser.close();
  }
}


/**
 * 启动浏览器
 */
async function launchBrowser(): Promise<{ browser: Browser; page: Page }> {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=Automation']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });

  const page = await context.newPage();

  return { browser, page };
}


/**
 * 设置网络监听
 */
async function setupNetworkListener(page: Page, payloads: NetworkPayload[]): Promise<void> {
  // 监听所有响应
  page.on('response', async (response) => {
    try {
      const url = response.url();
      const status = response.status();

      // 只保留���能和笔记相关的 JSON 响应
      if (isNoteRelatedResponse(url, status)) {
        const headers: Record<string, string> = {};
        response.headers().forEach((v, k) => { headers[k] = v; });

        // 获取 body（异步）
        let body = '';
        try {
          const text = await response.text();
          // 只保存前 10KB
          body = text.substring(0, 10240);
        } catch {
          body = '[无法读取]';
        }

        payloads.push({
          url,
          status,
          headers,
          body
        });

        console.log(`  [网络] ${status} ${url.substring(0, 80)}`);
      }
    } catch (e) {
      // 忽略错误
    }
  });
}


/**
 * 判断是否是需要保存的响应
 */
function isNoteRelatedResponse(url: string, status: number): boolean {
  // 只保留成功的 JSON 响应
  if (status !== 200) return false;
  if (!url.includes('xiaohongshu.com')) return false;

  // 关键词：api、note、explore、detail
  const keywords = ['/api/', '/note/', '/explore/', '/detail/', 'xsc', 'feed'];
  return keywords.some(k => url.includes(k));
}


/**
 * 提取 noteId
 */
function extractNoteId(url: string): string {
  // 从 URL 提取 note_id
  const patterns = [
    /\/explore\/([a-zA-Z0-9]+)/,
    /note\/([a-zA-Z0-9]+)/,
    /id=([a-zA-Z0-9]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }

  return 'unknown_' + Date.now();
}


/**
 * 提取页面状态
 */
async function extractPageState(page: Page): Promise<object | null> {
  return await page.evaluate(() => {
    // 尝试多个可能的全局变量
    const candidates = [
      (window as any).__INITIAL_STATE__,
      (window as any).__NEXT_DATA__,
      (window as any).__INITIAL_DATA__,
      (window as any).initialState,
      (window as any).pageData
    ];

    for (const candidate of candidates) {
      if (candidate && typeof candidate === 'object') {
        return candidate;
      }
    }

    // 尝试从 script 标签中提取
    const scripts = document.querySelectorAll('script[id*="state"], script[data-page]');
    for (const script of scripts) {
      try {
        const content = script.textContent || '';
        if (content.includes('{') && content.includes('note')) {
          return JSON.parse(content);
        }
      } catch {
        // 忽略解析错误
      }
    }

    return null;
  });
}


/**
 * 保存截图
 */
async function saveScreenshot(page: Page, noteId: string): Promise<string> {
  const dir = path.join('D:', 'claude', 'xhs-auto', 'modules', 'scraper', 'outputs', 'raw', noteId);
  fs.mkdirSync(dir, { recursive: true });

  const screenshotPath = path.join(dir, 'screenshot.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });

  return screenshotPath;
}


/**
 * 调用抓取模块
 */
async function callScraperModule(input: CrawlInput, noteId: string): Promise<ExtractionResult> {
  // 找到最佳 network payload
  let networkJson = '';
  for (const payload of input.networkPayloads) {
    if (payload.body.startsWith('{') || payload.body.startsWith('[')) {
      try {
        JSON.parse(payload.body); // 验证 JSON
        networkJson = payload.body;
        break;
      } catch {
        // 不是有效 JSON
      }
    }
  }

  // 构建上下文
  const context = new CrawlContext({
    url: input.inputUrl,
    html: input.html,
    page_state: input.pageState ? JSON.stringify(input.pageState) : '',
    network_response: networkJson,
    screenshot: ''
  });

  // 执行抓取
  const config = new CrawlConfig({ max_retries: 2, save_raw: true });
  const workflow = new CrawlWorkflow(config);

  const result = workflow.crawl(input.inputUrl, context);

  // 保存原���数��
  await saveRawEvidence(noteId, input, result);

  return result;
}


/**
 * 保存原始证据
 */
async function saveRawEvidence(noteId: string, input: CrawlInput, result: ExtractionResult): Promise<void> {
  const dir = path.join('D:', 'claude', 'xhs-auto', 'modules', 'scraper', 'outputs', 'raw', noteId);
  fs.mkdirSync(dir, { recursive: true });

  // html
  fs.writeFileSync(path.join(dir, 'page.html'), input.html);

  // page state
  if (input.pageState) {
    fs.writeFileSync(path.join(dir, 'page_state.json'), JSON.stringify(input.pageState, null, 2));
  }

  // network payloads
  for (let i = 0; i < input.networkPayloads.length; i++) {
    const payload = input.networkPayloads[i];
    const safeName = payload.url.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
    fs.writeFileSync(path.join(dir, `network_${i}_${safeName}.json`), payload.body);
  }

  // final result
  fs.writeFileSync(path.join(dir, 'final_result.json'), JSON.stringify(result, null, 2, (k, v) => {
    if (v === null) return undefined;
    return v;
  }));

  console.log(`\n[已保存] ${dir}`);
}


/**
 * 主入口
 */
async function main() {
  const url = process.argv[2];

  if (!url) {
    console.log('用法: npx ts-node scripts/xhs_playwright_crawler.ts <url>');
    console.log('示例: npx ts-node scripts/xhs_playwright_crawler.ts https://www.xiaohongshu.com/explore/xxx');
    process.exit(1);
  }

  try {
    await crawl(url);
  } catch (error) {
    console.error('\n[错误]', error);
    process.exit(1);
  }
}

main();