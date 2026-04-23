# 抓取模块
# 功能：从小红书搜索并抓取热门内容
# 注意：实际搜索需要通过 Claude Code 调用 MCP 工具

from pathlib import Path
from typing import List, Dict

BASE_DIR = Path("D:/claude/xhs-auto")


def generate_search_prompt(keyword: str) -> str:
    """生成搜索 prompt（供 Claude 执行）"""
    prompt = f"""请帮我搜索小红书并抓取热门内容：

1. 搜索关键词：{keyword}
2. 排序：按最多点赞
3. 时间范围：半年内

请调用 xiaohongshu-mcp 的 search_feeds 工具进行搜索。
"""
    return prompt


def generate_extract_prompt(keyword: str, feeds: List[Dict]) -> str:
    """生成提取 prompt"""
    # 从搜索结果中获取前5条笔记的详情
    feed_ids = [f.get("feed_id", "") for f in feeds[:5] if f.get("feed_id")]
    xsec_tokens = [f.get("xsec_token", "") for f in feeds[:5] if f.get("xsec_token")]

    prompt = f"""请帮我获取以下笔记的详情：

"""
    for feed_id, token in zip(feed_ids, xsec_tokens):
        if feed_id and token:
            prompt += f"- feed_id: {feed_id}, xsec_token: {token}\n"

    prompt += """
请调用 xiaohongshu-mcp 的 get_feed_detail 工具获取详情。
"""
    return prompt


def format_scrape_task(keyword: str) -> str:
    """生成完整的抓取任务 prompt"""
    return f"""请帮我完成以下抓取任务：

## 任务1：搜索热门笔记
搜索关键词：{keyword}

## 任务2：获取详情并提取
从搜索结果中获取前10条笔记的：
- 标题
- 点赞数
- 评论内容（提取用户痛点）

## 任务3：保存结果
将结果保存到知识库：
- 热门标题 → obsidian-sync/xhs-knowledge/04-热点素材库/热门标题/{keyword}-热门标题.md
- 评论痛点 → obsidian-sync/xhs-knowledge/04-热点素材库/评论痛点/{keyword}-评论痛点.md
- 对标笔记 → obsidian-sync/xhs-knowledge/04-热点素材库/对标素材/{keyword}-对标笔记.md
"""


def search_and_extract(keyword: str, limit: int = 20) -> Dict:
    """搜索并提取（返回提示，实际执行由 Claude 完成）"""
    return {
        "keyword": keyword,
        "feeds": [],
        "titles": [],
        "pain_points": [],
        "benchmarks": [],
        "prompt": format_scrape_task(keyword),
        "note": "此模块需要通过 Claude Code 执行 MCP 工具才能获取真实数据"
    }


if __name__ == "__main__":
    keyword = "675nk"
    print(f"关键词: {keyword}")
    print("=" * 40)
    print(format_scrape_task(keyword))