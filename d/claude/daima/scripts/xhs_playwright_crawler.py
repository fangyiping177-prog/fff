# 小红书抓取适配器
# 使用 Playwright 作为真实供数层

import asyncio
import json
import os
import sys
from pathlib import Path
from playwright.async_api import async_playwright, Browser, Page

# 导入模块
sys.path.insert(0, str(Path(__file__).parent.parent))
from modules.scraper.workflow import CrawlWorkflow, CrawlConfig, CrawlContext
from modules.scraper.schema import ExtractionResult


class NetworkPayload:
    def __init__(self, url: str, status: int, headers: dict, body: str):
        self.url = url
        self.status = status
        self.headers = headers
        self.body = body


class CrawlInput:
    def __init__(self, input_url: str, normalized_url: str, html: str,
                 network_payloads: list, page_state: dict, screenshot_path: str):
        self.input_url = input_url
        self.normalized_url = normalized_url
        self.html = html
        self.network_payloads = network_payloads
        self.page_state = page_state
        self.screenshot_path = screenshot_path


async def crawl(url: str):
    """主抓取函数"""
    print(f"\n[开始抓取] {url}")
    print("=" * 60)

    # 启动浏览器
    browser, page = await launch_browser()

    try:
        # 监听网络
        network_payloads = []
        await setup_network_listener(page, network_payloads)

        # 打开页面
        print("[1/6] 打开页面...")
        await page.goto(url, wait_until="load", timeout=30000)
        await page.wait_for_timeout(2000)

        # 读取 HTML
        print("[2/6] 读取 HTML...")
        html = await page.content()

        # 读取 page state
        print("[3/6] 读取 page state...")
        page_state = await extract_page_state(page)

        # 保存截图
        print("[4/6] 保存截图...")
        note_id = extract_note_id(url)
        screenshot_path = await save_screenshot(page, note_id)

        # 组装数据
        print("[5/6] 组装数据...")
        input_data = CrawlInput(
            input_url=url,
            normalized_url=f"xiaohongshu://note/{note_id}",
            html=html,
            network_payloads=network_payloads,
            page_state=page_state,
            screenshot_path=screenshot_path
        )

        # 调用抓取模块
        print("[6/6] 调用抓取模块...")
        result = await call_scraper_module(input_data, note_id)

        # 输出结果
        print("\n[结果]")
        print(f"  success: {not result.error_code}")
        print(f"  sourceUsed: {result.source_used}")
        print(f"  qualityScore: {result.quality_score:.2f}")
        print(f"  noteId: {result.note_id}")
        print(f"  title: {result.title[:30] if result.title else '(无)'}...")
        print(f"  author: {result.author or '(无)'}")
        print(f"  errorCode: {result.error_code or '(无)'}")
        print(f"  missingFields: [{', '.join(result.missing_fields)}]")

        return result

    finally:
        await browser.close()


async def launch_browser():
    """启动浏览器"""
    playwright = await async_playwright().start()
    browser = await playwright.chromium.launch(
        headless=True,
        args=["--disable-blink-features=Automation"]
    )
    context = await browser.new_context(
        viewport={"width": 1920, "height": 1080},
        user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    )
    page = await context.new_page()
    return browser, page


async def setup_network_listener(page: Page, payloads: list):
    """���置网络监听"""
    async def handle_response(response):
        url = response.url
        status = response.status

        if is_note_related_response(url, status):
            headers = dict(response.headers)

            try:
                body = (await response.text())[:10240]
            except:
                body = "[无法读取]"

            payloads.append(NetworkPayload(url, status, headers, body))
            print(f"  [网络] {status} {url[:80]}")

    page.on("response", handle_response)


def is_note_related_response(url: str, status: int) -> bool:
    """判断是否是需要保存的响应"""
    if status != 200:
        return False
    if "xiaohongshu.com" not in url:
        return False

    keywords = ["/api/", "/note/", "/explore/", "/detail/", "xsc", "feed"]
    return any(k in url for k in keywords)


def extract_note_id(url: str) -> str:
    """提取 noteId"""
    import re
    patterns = [
        r"/explore/([a-zA-Z0-9]+)",
        r"note/([a-zA-Z0-9]+)",
        r"id=([a-zA-Z0-9]+)"
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)

    return f"unknown_{int(asyncio.get_event_loop().time())}"


async def extract_page_state(page: Page) -> dict:
    """提取页面状态"""
    return await page.evaluate("""() => {
        const candidates = [
            window.__INITIAL_STATE__,
            window.__NEXT_DATA__,
            window.__INITIAL_DATA__
        ];
        for (const c of candidates) {
            if (c && typeof c === 'object') return c;
        }
        return null;
    }""")


async def save_screenshot(page: Page, note_id: str) -> str:
    """保存截图"""
    base_dir = Path(__file__).parent.parent
    output_dir = base_dir / "modules" / "scraper" / "outputs" / "raw" / note_id
    output_dir.mkdir(parents=True, exist_ok=True)

    screenshot_path = str(output_dir / "screenshot.png")
    await page.screenshot(path=screenshot_path, full_page=False)

    return screenshot_path


async def call_scraper_module(input_data: CrawlInput, note_id: str):
    """调用抓取模块"""
    # 找到最佳 network payload
    network_json = ""
    for payload in input_data.network_payloads:
        if payload.body.startswith("{") or payload.body.startswith("["):
            try:
                json.loads(payload.body)
                network_json = payload.body
                break
            except:
                pass

    # 构建上下文
    context = CrawlContext(
        url=input_data.input_url,
        html=input_data.html,
        page_state=json.dumps(input_data.page_state) if input_data.page_state else "",
        network_response=network_json,
        screenshot=""
    )

    # 执行抓取
    config = CrawlConfig(max_retries=2, save_raw=True, save_dir=str(Path(__file__).parent.parent / "modules" / "scraper" / "outputs" / "raw"))
    workflow = CrawlWorkflow(config)

    result = workflow.crawl(input_data.input_url, context)

    # 保存原始证据
    await save_raw_evidence(note_id, input_data, result)

    return result


async def save_raw_evidence(note_id: str, input_data: CrawlInput, result: ExtractionResult):
    """保存原始证据"""
    base_dir = Path(__file__).parent.parent
    output_dir = base_dir / "modules" / "scraper" / "outputs" / "raw" / note_id
    output_dir.mkdir(parents=True, exist_ok=True)

    # HTML
    (output_dir / "page.html").write_text(input_data.html, encoding="utf-8")

    # page state
    if input_data.page_state:
        (output_dir / "page_state.json").write_text(
            json.dumps(input_data.page_state, ensure_ascii=False, indent=2),
            encoding="utf-8"
        )

    # network payloads
    for i, payload in enumerate(input_data.network_payloads):
        safe_name = payload.url.replace("[^a-zA-Z0-9]", "_")[:50]
        (output_dir / f"network_{i}_{safe_name}.json").write_text(payload.body, encoding="utf-8")

    # final result
    (output_dir / "final_result.json").write_text(
        json.dumps(result, default=lambda x: x.__dict__ if hasattr(x, "__dict__") else str(x), ensure_ascii=False, indent=2),
        encoding="utf-8"
    )

    print(f"\n[已保存] {output_dir}")


async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else None

    if not url:
        print("用法: python scripts/xhs_playwright_crawler.py <url>")
        print("示例: python scripts/xhs_playwright_crawler.py https://www.xiaohongshu.com/explore/xxx")
        sys.exit(1)

    try:
        await crawl(url)
    except Exception as e:
        print(f"\n[错误] {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())