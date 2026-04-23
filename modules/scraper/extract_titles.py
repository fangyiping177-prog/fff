# 提取热门标题
# 功能：从搜索结果中提取热门标题


def get_popular_titles(keyword: str = None, feeds: list = None) -> list:
    """从搜索结果中获取热门标题列表"""
    if feeds is None:
        feeds = []

    titles = []
    for feed in feeds:
        title = feed.get("title", "")
        if title:
            titles.append(title)

    return titles


def extract_title_patterns(titles: list) -> dict:
    """提取标题模式"""
    patterns = {
        "数字开头": [],
        "疑问句": [],
        "感叹句": [],
        "指南类": [],
        "推荐类": [],
    }

    for title in titles:
        title = title.strip()
        if not title:
            continue

        # 检测模式
        if title[0].isdigit():
            patterns["数字开头"].append(title)
        elif "？" in title or "?" in title or "吗" in title:
            patterns["疑问句"].append(title)
        elif "！" in title or "!" in title:
            patterns["感叹句"].append(title)
        elif "技巧" in title or "方法" in title or "步" in title:
            patterns["指南类"].append(title)
        elif "推荐" in title or "必备" in title:
            patterns["推荐类"].append(title)

    return patterns


__all__ = ["get_popular_titles", "extract_title_patterns"]