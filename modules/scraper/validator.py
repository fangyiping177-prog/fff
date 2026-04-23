# 值真实性校验器
# 检查数据是否真实有效

from typing import Dict, Any, List, Tuple
from .schema import NoteStats
from .utils import extract_publish_time


class ValidatorResult:
    def __init__(self):
        self.is_valid = True
        self.errors = []
        self.warnings = []

    def add_error(self, msg: str):
        self.is_valid = False
        self.errors.append(msg)

    def add_warning(self, msg: str):
        self.warnings.append(msg)


def validate_extraction_result(result: Any) -> ValidatorResult:
    """验证提取结果是否真实有效"""
    validator = ValidatorResult()

    if not result:
        validator.add_error("Result is empty")
        return validator

    # 检查 title
    title = result.title or ""
    if not title:
        validator.add_error("Title is empty")
    elif is_placeholder_title(title):
        validator.add_error(f"Title is placeholder: {title}")

    # 检查 author
    author = result.author or ""
    if not author:
        validator.add_error("Author is empty")

    # 检查 stats
    stats = result.stats
    if not stats:
        validator.add_error("Stats is empty")
    elif is_empty_stats(stats):
        validator.add_error("Stats are all zeros")

    # 检查 content
    content = result.content or ""
    if content and len(content) < 5:
        validator.add_warning(f"Content too short: {len(content)} chars")

    # 检查 publishTime
    publish_time = result.publish_time or ""
    if not publish_time:
        validator.add_error("PublishTime is empty")
    elif not is_valid_publish_time(publish_time):
        validator.add_error(f"PublishTime is invalid: {publish_time}")

    # 检查 xsecToken
    if not result.xsec_token:
        validator.add_error("xsecToken is empty")

    return validator


def is_placeholder_title(title: str) -> bool:
    """检查是否是占位符标题"""
    placeholders = [
        "test",
        "placeholder",
        "untitled",
        "无标题",
        "暂无",
        "default",
        "123",
        "abc",
    ]
    title_lower = title.lower()
    return any(p in title_lower for p in placeholders)


def is_empty_stats(stats: NoteStats) -> bool:
    """检查统计数据是否全为空"""
    return (
        stats.likes == 0 and
        stats.comments == 0 and
        stats.collects == 0 and
        stats.shares == 0
    )


def is_valid_publish_time(value: str) -> bool:
    """检查发布时间是否有效"""
    if not value:
        return False

    # 检查是否是有效的时间格式
    import re

    # 数字时间戳
    if value.isdigit() and len(value) >= 10:
        return True

    # ISO 格式
    if "T" in value or "-" in value:
        return True

    # 中文格式
    if "年" in value or "月" in value or "日" in value:
        return True

    # 英文月份
    months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
    if any(m in value.lower() for m in months):
        return True

    return False


__all__ = ["validate_extraction_result", "ValidatorResult"]