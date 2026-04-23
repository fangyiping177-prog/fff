# 提取对标笔记
# 功能：从高赞笔记中提取结构和内容作为参考


def extract_benchmark(feeds: list = None, min_likes: int = 100) -> list:
    """提取对标笔记"""
    if feeds is None:
        feeds = []

    benchmarks = []

    for feed in feeds:
        # 提取关键信息
        benchmark = {
            "title": feed.get("title", ""),
            "content": feed.get("content", ""),
            "likes": feed.get("liked_count", 0) or feed.get("likes", 0),
            "comments": feed.get("comment_count", 0),
            "collects": feed.get("collect_count", 0),
            "user": feed.get("user", {}).get("nickname", "") if isinstance(feed.get("user"), dict) else "",
            "tags": feed.get("tag_list", []) or feed.get("tags", []),
        }

        # 只保留高赞笔记作为对标
        if benchmark["likes"] >= min_likes:
            benchmarks.append(benchmark)

    return benchmarks


def format_benchmark_md(benchmark: dict) -> str:
    """格式化为 Markdown"""
    lines = [
        f"# {benchmark['title']}",
        "",
        f"**作者**: {benchmark['user']}",
        f"**点赞**: {benchmark['likes']} | **评论**: {benchmark['comments']} | **收藏**: {benchmark['collects']}",
        "",
        "## 正文",
        "",
        benchmark.get("content", "")[:500],  # 限制长度
    ]

    if benchmark.get("tags"):
        lines.append("")
        lines.append("## 标签")
        lines.append("")
        for tag in benchmark["tags"]:
            if isinstance(tag, dict):
                tag = tag.get("name", "")
            lines.append(f"- {tag}")

    return "\n".join(lines)


__all__ = ["extract_benchmark", "format_benchmark_md"]