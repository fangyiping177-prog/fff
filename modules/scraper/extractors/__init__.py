# 提取器模块
# 四层提取器：network, page_state, dom, meta

from .base import BaseExtractor, PartialResult, ExtractorPriority
from .network import NetworkExtractor
from .page_state import PageStateExtractor
from .dom import DOMExtractor
from .meta import MetaExtractor

# 提取器列表（按优先级排序）
EXTRACTORS = [
    NetworkExtractor(),
    PageStateExtractor(),
    DOMExtractor(),
    MetaExtractor(),

]

# 提取器名称映射
EXTRACTOR_BY_NAME = {e.name: e for e in EXTRACTORS}


def get_extractor(name: str) -> BaseExtractor:
    """获取指定名称的提取器"""
    return EXTRACTOR_BY_NAME.get(name)


def can_use_extractor(name: str, context: dict) -> bool:
    """检查是否可以使用指定提取器"""
    extractor = get_extractor(name)
    if extractor:
        return extractor.can_extract(context)
    return False


__all__ = [
    "BaseExtractor",
    "PartialResult",
    "ExtractorPriority",
    "NetworkExtractor",
    "PageStateExtractor",
    "DOMExtractor",
    "MetaExtractor",
    "EXTRACTORS",
    "get_extractor",
    "can_use_extractor",
]