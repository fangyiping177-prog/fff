# 小红书自动发布系统
# 模块化主入口

"""
使用方式：

1. 每日自动发布：
   python main.py run

2. 仅抓取内容：
   python main.py scrape <关键词>

3. 仅生成文案：
   python main.py generate

4. 仅发布：
   python main.py publish
"""

import sys
from pathlib import Path

# 添加模块路径
sys.path.insert(0, str(Path(__file__).parent))

from modules import (
    01_request,
    02_scraper,
    03_knowledge,
    04_mcp,
    05_generator,
    06_image,
    07_publisher,
)


def run_full_workflow():
    """运行完整工作流"""
    print("=" * 40)
    print("小红书自动发布系统")
    print("=" * 40)

    # 1. 解析需求
    print("\n[1/7] 解析需求...")
    request = 01_request.load_post_request()
    keywords = 01_request.get_keywords(request)
    print(f"  关键词: {keywords}")

    # 2. 抓取内容
    print("\n[2/7] 抓取热门内容...")
    for kw in keywords:
        result = 02_scraper.search_and_extract(kw)
        print(f"  {kw}: {len(result['titles'])} 条标题")

    # 3. 加载知识库
    print("\n[3/7] 加载知识库...")
    style = 03_knowledge.load_style_rules()
    topics = 03_knowledge.load_topics()
    viral = 03_knowledge.load_viral_analysis()
    drafts = 03_knowledge.load_drafts()
    print(f"  风格规则: {len(style)} 字符")
    print(f"  选题池: {len(topics)} 字符")
    print(f"  历史草稿: {len(drafts)} 篇")

    # 4. 检查 MCP
    print("\n[4/7] 检查 MCP 服务...")
    if not 04_mcp.check_mcp_running():
        print("  MCP 未运行，请先启动")
        return
    print("  MCP 服务运行中")

    # 5. 生成文案
    print("\n[5/7] 生成文案...")
    for kw in keywords:
        prompt = 05_generator.generate_prompt(kw, request)
        print(f"  已为 {kw} 生成 prompt")
    # 实际生成由 Claude 执行

    # 6. 生成图片
    print("\n[6/7] 图片生成...")
    print("  图片生成由外部工具完成")

    # 7. 发布
    print("\n[7/7] 发布...")
    print("  发布由 MCP 工具完成")

    print("\n" + "=" * 40)
    print("工作流完成")
    print("=" * 40)


def run_scrape(keyword: str):
    """仅运行抓取"""
    print(f"抓取关键词: {keyword}")
    result = 02_scraper.search_and_extract(keyword)
    print(f"找到 {len(result['titles'])} 条标题")

    # 保存到知识库
    if result['titles']:
        03_knowledge.save_hot_titles(keyword, result['titles'])
        print(f"已保存到知识库: 热门标题/{keyword}-热门标题.md")


def run_generate():
    """仅生成文案"""
    request = 01_request.load_post_request()
    keywords = 01_request.get_keywords(request)

    for kw in keywords:
        prompt = 05_generator.generate_prompt(kw, request)
        print(prompt)


def run_publish():
    """仅发布"""
    # 检查 MCP
    if not 04_mcp.check_mcp_running():
        print("MCP 未运行")
        return

    # 读取发布需求
    request = 01_request.load_post_request()

    # TODO: 调用 MCP 发布
    print("发布功能需要通过 MCP 工具调用")


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return

    cmd = sys.argv[1]

    if cmd == "run":
        run_full_workflow()
    elif cmd == "scrape":
        keyword = sys.argv[2] if len(sys.argv) > 2 else "油皮底妆"
        run_scrape(keyword)
    elif cmd == "generate":
        run_generate()
    elif cmd == "publish":
        run_publish()
    else:
        print(f"未知命令: {cmd}")
        print(__doc__)


if __name__ == "__main__":
    main()