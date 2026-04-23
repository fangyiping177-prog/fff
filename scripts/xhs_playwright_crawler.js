/**
 * 小红书抓取适配器
 * 使用 Playwright 作为真实供数层
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// 导入模块
const baseDir = 'D:/claude/xhs-auto';
const workflow = require(baseDir + '/modules/scraper/workflow');
const schema = require(baseDir + '/modules/scraper/schema');

const CrawlWorkflow = workflow.CrawlWorkflow;
const CrawlConfig = workflow.CrawlConfig;
const CrawlContext = workflow.CrawlContext;


/**
 * 主抓取函数
 */
async function crawl(url) {
  console.log('\n[开始抓取] ' + url);
  console.log('='.repeat(60));

  const { browser, page } = await launchBrowser();

  const networkPayloads = [];
  await setupNetworkListener(page, networkPayloads);

  console.log('[1/6] 打开页面...');
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(2000);

  console.log('[2/6] 读取 HTML...');
  const html = await page.content();

  console.log('[3/6] 读取 page state...');
  const pageState = await extractPageState(page);

  console.log('[4/6] 保存截图...');
  const noteId = extractNoteId(url);
  const screenshotPath = await saveScreenshot(page, noteId);

  console.log('[5/6] 组装数据...');
  const input = {
    inputUrl: url,
    normalizedUrl: 'xiaohongshu://note/' + noteId,
    html: html,
    networkPayloads: networkPayloads,
    pageState: pageState,
    screenshotPath: screenshotPath
  };

  console.log('[6/6] 调用抓取模块...');
  const result = await callScraperModule(input, noteId);

  console.log('\n[结果]');
  console.log('  success: ' + (!result.error_code ? 'true' : 'false'));
  console.log('  sourceUsed: ' + result.source_used);
  console.log('  qualityScore: ' + result.quality_score.toFixed(2));
  console.log('  noteId: ' + result.note_id);
  console.log('  title: ' + (result.title ? result.title.substring(0, 30) : '(无)') + '...');
  console.log('  author: ' + (result.author || '(无)'));
  console.log('  errorCode: ' + (result.error_code || '(无)'));
  console.log('  missingFields: [' + result.missing_fields.join(', ') + ']');

  return result;

  await browser.close();
}


/**
 * 启动浏览器
 */
async function launchBrowser() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=Automation']
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });

  const page = await context.newPage();
  return { browser, page };
}


/**
 * 设置网络监听
 */
async function setupNetworkListener(page, payloads) {
  page.on('response', async (response) => {
    try {
      const url = response.url();
      const status = response.status();

      if (isNoteRelatedResponse(url, status)) {
        const headers = {};
        response.headers().forEach((v, k) => { headers[k] = v; });

        let body = '';
        try {
          const text = await response.text();
          body = text.substring(0, 10240);
        } catch {
          body = '[无法读取]';
        }

        payloads.push({ url, status, headers, body });
        console.log('  [网络] ' + status + ' ' + url.substring(0, 80));
      }
    } catch (e) {
      // 忽略
    }
  });
}


/**
 * 判断是否是需要保存的响应
 */
function isNoteRelatedResponse(url, status) {
  if (status !== 200) return false;
  if (!url.includes('xiaohongshu.com')) return false;

  const keywords = ['/api/', '/note/', '/explore/', '/detail/', 'xsc', 'feed'];
  return keywords.some(k => url.includes(k));
}


/**
 * 提取 noteId
 */
function extractNoteId(url) {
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
async function extractPageState(page) {
  return await page.evaluate(() => {
    const candidates = [
      window.__INITIAL_STATE__,
      window.__NEXT_DATA__,
      window.__INITIAL_DATA__
    ];

    for (const candidate of candidates) {
      if (candidate && typeof candidate === 'object') {
        return candidate;
      }
    }
    return null;
  });
}


/**
 * 保存截图
 */
async function saveScreenshot(page, noteId) {
  const dir = baseDir + '/modules/scraper/outputs/raw/' + noteId;
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const screenshotPath = path.join(dir, 'screenshot.png');
  await page.screenshot({ path: screenshotPath, fullPage: false });

  return screenshotPath;
}


/**
 * 调用抓取模块
 */
async function callScraperModule(input, noteId) {
  let networkJson = '';
  for (const payload of input.networkPayloads) {
    if (payload.body.startsWith('{') || payload.body.startsWith('[')) {
      try {
        JSON.parse(payload.body);
        networkJson = payload.body;
        break;
      } catch {
        // 不是有效 JSON
      }
    }
  }

  const context = new CrawlContext();
  context.url = input.inputUrl;
  context.html = input.html;
  context.page_state = input.pageState ? JSON.stringify(input.pageState) : '';
  context.network_response = networkJson;
  context.screenshot = '';

  const config = new CrawlConfig();
  config.max_retries = 2;
  config.save_raw = true;
  const workflow = new CrawlWorkflow(config);

  const result = workflow.crawl(input.inputUrl, context);

  await saveRawEvidence(noteId, input, result);

  return result;
}


/**
 * 保存原始证据
 */
async function saveRawEvidence(noteId, input, result) {
  const dir = baseDir + '/modules/scraper/outputs/raw/' + noteId;
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(path.join(dir, 'page.html'), input.html);

  if (input.pageState) {
    fs.writeFileSync(path.join(dir, 'page_state.json'), JSON.stringify(input.pageState, null, 2));
  }

  for (let i = 0; i < input.networkPayloads.length; i++) {
    const payload = input.networkPayloads[i];
    const safeName = payload.url.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
    fs.writeFileSync(path.join(dir, 'network_' + i + '_' + safeName + '.json'), payload.body);
  }

  fs.writeFileSync(path.join(dir, 'final_result.json'), JSON.stringify(result, null, 2));

  console.log('\n[已保存] ' + dir);
}


/**
 * 主入口
 */
async function main() {
  const url = process.argv[2];

  if (!url) {
    console.log('用法: node scripts/xhs_playwright_crawler.js <url>');
    console.log('示例: node scripts/xhs_playwright_crawler.js https://www.xiaohongshu.com/explore/xxx');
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