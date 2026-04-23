# 冒烟测试脚本
# 测试抓取模块

import sys
import json
from pathlib import Path
from datetime import datetime

# 添加模块路径
sys.path.insert(0, str(Path(__file__).parent.parent))

from scraper import (
    CrawlWorkflow, CrawlConfig, CrawlContext,
    ExtractionResult, ErrorCode,
    save_raw_evidence
)


def run_single_test(url: str) -> dict:
    """运行单条测试"""
    print(f"\n{'='*60}")
    print(f"测试 URL: {url}")
    print(f"{'='*60}")

    # 尝试从 MCP 获取数据
    data = fetch_from_mcp(url)

    if not data:
        print("[错误] 无法获取数据")
        return {
            "url": url,
            "success": False,
            "error": "无法获取数据"
        }

    # 构建上下文
    context = CrawlContext(
        url=url,
        html=data.get("html", ""),
        page_state=data.get("page_state", ""),
        network_response=data.get("network_response", ""),
        screenshot=data.get("screenshot", "")
    )

    # 执行抓取
    config = CrawlConfig(max_retries=2, save_raw=True)
    workflow = CrawlWorkflow(config)

    result = workflow.crawl(url, context)

    # 输出结果
    print(f"\n[结果]")
    print(f"  success: {result.error_code == '' or result.error_code == ErrorCode.SUCCESS}")
    print(f"  sourceUsed: {result.source_used}")
    print(f"  qualityScore: {result.quality_score:.2f}")
    print(f"  noteId: {result.note_id}")
    print(f"  title: {result.title[:50] if result.title else ''}...")
    print(f"  author: {result.author}")
    print(f"  errorCode: {result.error_code}")
    print(f"  missingFields: {result.missing_fields}")

    # 检查 raw 文件
    if result.note_id:
        raw_dir = Path(f"outputs/raw/{result.note_id}")
        print(f"\n[Raw 文件]")
        print(f"  目录: {raw_dir}")
        if raw_dir.exists():
            files = list(raw_dir.glob("*"))
            for f in files:
                print(f"    - {f.name}")
        else:
            print("    (未保存)")

    return {
        "url": url,
        "success": result.error_code == "" or result.error_code == ErrorCode.SUCCESS,
        "source_used": result.source_used,
        "quality_score": result.quality_score,
        "note_id": result.note_id,
        "error_code": result.error_code,
        "missing_fields": result.missing_fields,
        "title": result.title[:50] if result.title else "",
        "author": result.author
    }


def fetch_from_mcp(url: str) -> dict:
    """从 MCP 获取数据"""
    # 尝试导入 MCP
    try:
        from mcp__xiaohongshu_mcp__search_feeds import search_feeds
        from mcp__xiaohongshu_mcp__get_feed_detail import get_feed_detail
    except ImportError:
        print("[警告] MCP 工具不可用，使用模拟数据")
        return get_mock_data(url)

    # 从 URL 提取 note_id
    note_id = extract_note_id(url)
    if not note_id:
        print("[警告] 无法从 URL 提取 note_id")
        return get_mock_data(url)

    try:
        # 调用 MCP 获取笔记详情
        # 注意：实际需要正确的 xsec_token
        result = get_feed_detail(feed_id=note_id, xsec_token="")

        if result:
            # 转换为网络响应格式
            return {
                "html": "",  # 需要浏览器获取
                "page_state": json.dumps(result, ensure_ascii=False),
                "network_response": json.dumps({"data": result}, ensure_ascii=False),
                "screenshot": ""
            }
    except Exception as e:
        print(f"[警告] MCP 调用失败: {e}")

    return get_mock_data(url)


def extract_note_id(url: str) -> str:
    """从 URL 提取 note_id"""
    import re
    # 支持多种格式
    patterns = [
        r'/explore/([a-zA-Z0-9]+)',
        r'note/([a-zA-Z0-9]+)',
        r'id=([a-zA-Z0-9]+)',
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)

    return ""


def get_mock_data(url: str) -> dict:
    """获取模拟数据（用于测试提取器）"""
    note_id = extract_note_id(url) or "mock123"

    return {
        "html": f"""
<html>
<head>
    <title>测试标题 - 小红书</title>
    <meta property="og:title" content="测试标题">
    <meta property="og:description" content="这是测试描述">
    <meta property="og:image" content="http://example.com/img.jpg">
</head>
<body>
    <h1>测试标题</h1>
    <div class="author">测试用户</div>
    <div class="content">这是测试内容</div>
    <div class="stats" data-likes="100" data-comments="20">点赞: 100</div>
</body>
</html>
        """,
        "page_state": json.dumps({
            "note": {
                "noteId": note_id,
                "title": "测试标题",
                "desc": "这是测试描述",
                "user": {
                    "nickname": "测试用户",
                    "userId": "user123"
                },
                "interactInfo": {
                    "likedCount": "100",
                    "commentCount": "20",
                    "collectCount": "10"
                },
                "tagList": [{"name": "测试标签1"}, {"name": "测试标签2"}]
            }
        }, ensure_ascii=False),
        "network_response": json.dumps({
            "data": {
                "note": {
                    "note_id": note_id,
                    "title": "网络测试标题",
                    "content": "这是网络返回的内容",
                    "user": {
                        "nickname": "网络用户"
                    },
                    "interact_info": {
                        "liked_count": "150",
                        "comment_count": "30"
                    }
                }
            }
        }, ensure_ascii=False),
        "screenshot": ""
    }


def main():
    if len(sys.argv) < 2:
        print("用法: python run_smoke_test.py <url>")
        print("\n示例:")
        print("  python run_smoke_test.py https://www.xiaohongshu.com/explore/xxx")
        print("\n或运行内置测试:")
        print("  python run_smoke_test.py --test")
        return

    if sys.argv[1] == "--test":
        # 运行内置测试
        test_urls = [
            "https://www.xiaohongshu.com/explore/test123",
            "https://www.xiaohongshu.com/explore/456",
            "https://www.xiaohongshu.com/explore/789",
        ]

        results = []
        for url in test_urls:
            result = run_single_test(url)
            results.append(result)

        # 统计
        success_count = sum(1 for r in results if r["success"])
        print(f"\n{'='*60}")
        print(f"测试统计: {success_count}/{len(results)} 成功")
        print(f"{'='*60}")
    else:
        # 单条测试
        url = sys.argv[1]
        run_single_test(url)


if __name__ == "__main__":
    main()