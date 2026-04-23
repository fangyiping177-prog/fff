# 多来源一致性校验器
# 检查不同提取器结果之间的一致性

from typing import Dict, Any, List, Tuple, Optional
from .extractors.base import PartialResult


class ConsistencyResult:
    def __init__(self):
        self.is_consistent = True
        self.conflicts = []
        self.warnings = []

    def add_conflict(self, field: str, source1: str, value1: Any, source2: str, value2: Any):
        self.is_consistent = False
        self.conflicts.append({
            "field": field,
            "source1": source1,
            "value1": value1,
            "source2": source2,
            "value2": value2
        })

    def add_warning(self, msg: str):
        self.warnings.append(msg)


def check_consistency(partials: List[PartialResult], input_url: str) -> ConsistencyResult:
    """检查多个提取器结果之间的一致性"""
    result = ConsistencyResult()

    if len(partials) <= 1:
        result.add_warning("Only one source, consistency check skipped")
        return result

    # 收集所有来源的数据
    sources_data = {}
    for p in partials:
        sources_data[p.source] = p.data

    # 检查 note_id 一致性
    note_ids = {}
    for source, data in sources_data.items():
        if data.get("note_id"):
            note_ids[source] = data["note_id"]

    if len(set(note_ids.values())) > 1:
        first_source = list(note_ids.keys())[0]
        result.add_conflict(
            "note_id",
            first_source, note_ids[first_source],
            list(note_ids.keys())[1], note_ids[list(note_ids.keys())[1]]
        )

    # 检查 title 一致性
    titles = {}
    for source, data in sources_data.items():
        if data.get("title"):
            titles[source] = data["title"]

    if len(set(titles.values())) > 1:
        first_source = list(titles.keys())[0]
        result.add_conflict(
            "title",
            first_source, titles[first_source],
            list(titles.keys())[1], titles[list(titles.keys())[1]]
        )

    # 检查 author 一致性
    authors = {}
    for source, data in sources_data.items():
        if data.get("author"):
            authors[source] = data["author"]

    if len(set(authors.values())) > 1:
        first_source = list(authors.keys())[0]
        result.add_conflict(
            "author",
            first_source, authors[first_source],
            list(authors.keys())[1], authors[list(authors.keys())[1]]
        )

    # 检查 images 数量一致性
    images_counts = {}
    for source, data in sources_data.items():
        images = data.get("images", [])
        if isinstance(images, list):
            images_counts[source] = len(images)

    if images_counts:
        avg_count = sum(images_counts.values()) / len(images_counts)
        # 允许 20% 差异
        for source, count in images_counts.items():
            if abs(count - avg_count) > avg_count * 0.2:
                result.add_warning(
                    f"Images count mismatch: {source}={count}, avg={avg_count:.0f}"
                )

    return result


__all__ = ["check_consistency", "ConsistencyResult"]