# 提取评论痛点
# 功能：从笔记评论中提取用户关心的痛点问题


def extract_pain_points(feeds: list = None) -> list:
    """从搜索结果中提取评论痛点"""
    if feeds is None:
        feeds = []

    pain_points = []
    seen = set()

    for feed in feeds:
        comments = feed.get("comments", []) or feed.get("comment_list", [])

        for comment in comments:
            text = comment.get("text", "") or comment.get("content", "")
            if not text:
                continue

            # 简短评论通常是问题或痛点
            if len(text) < 50 and text not in seen:
                seen.add(text)
                pain_points.append({
                    "text": text,
                    "likes": comment.get("liked_count", 0),
                    "user": comment.get("user", {}).get("nickname", "") if isinstance(comment.get("user"), dict) else ""
                })

    return pain_points


def format_pain_points(pain_points: list) -> str:
    """格式化痛点为 Markdown"""
    if not pain_points:
        return "未找到评论痛点"

    lines = ["# 评论痛点\n"]
    for i, point in enumerate(pain_points, 1):
        lines.append(f"{i}. {point['text']}")

    return "\n".join(lines)


__all__ = ["extract_pain_points", "format_pain_points"]