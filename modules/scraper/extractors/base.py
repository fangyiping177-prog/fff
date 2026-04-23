# 提取器基类
# 所有提取器继承的基类

from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field
from abc import ABC, abstractmethod

from ..schema import ExtractionResult, ErrorCode


@dataclass
class PartialResult:
    """单个提取器的部分结果"""
    source: str = ""  # network | page_state | dom | meta
    data: Dict[str, Any] = field(default_factory=dict)
    score: float = 0.0  # 0.0 - 1.0
    missing_fields: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    def to_result(self, input_url: str) -> ExtractionResult:
        """转换为完整结果"""
        # 基础字段
        result = ExtractionResult(
            input_url=input_url,
            source_used=self.source,
            quality_score=self.score,
            missing_fields=self.missing_fields,
        )

        # 映射数据
        data = self.data
        result.normalized_url = data.get("normalized_url", input_url)
        result.note_id = data.get("note_id", "")
        result.xsec_token = data.get("xsec_token", "")
        result.title = data.get("title", "")
        result.content = data.get("content", "")
        result.desc = data.get("desc", "")
        result.author = data.get("author", "")
        result.user_id = data.get("user_id", "")
        result.tags = data.get("tags", [])
        result.images = data.get("images", [])
        result.video = data.get("video", "")
        result.publish_time = data.get("publish_time", "")

        # 统计数据
        from ..schema import NoteStats
        result.stats = NoteStats(
            likes=data.get("likes", 0),
            comments=data.get("comments", 0),
            collects=data.get("collects", 0),
            shares=data.get("shares", 0)
        )

        # 原始证据
        if data.get("html"):
            result.raw_evidence.html = data.get("html")
        if data.get("page_state_json"):
            result.raw_evidence.page_state_json = data.get("page_state_json")
        if data.get("network_response"):
            result.raw_evidence.network_response = data.get("network_response")

        return result


class BaseExtractor(ABC):
    """提取器基类"""

    def __init__(self, timeout: int = 5000):
        self.timeout = timeout
        self.name = self.__class__.__name__.replace("Extractor", "").lower()

    @abstractmethod
    def extract(self, context: Dict[str, Any]) -> PartialResult:
        """提取数据"""
        pass

    @abstractmethod
    def can_extract(self, context: Dict[str, Any]) -> bool:
        """是否可以使用此提取器"""
        pass

    def calculate_score(self, data: Dict[str, Any], required_fields: List[str]) -> float:
        """计算提取分数"""
        if not data:
            return 0.0

        present_count = 0
        for field in required_fields:
            if field in data and data[field]:
                present_count += 1

        return present_count / len(required_fields) if required_fields else 0.0

    def get_missing_fields(self, data: Dict[str, Any], required_fields: List[str]) -> List[str]:
        """获取缺失字段"""
        missing = []
        for field in required_fields:
            if field not in data or not data[field]:
                missing.append(field)
        return missing


# 必需字段列表（用于计算分数）
EXTRACTOR_REQUIRED_FIELDS = [
    "note_id", "xsec_token", "title", "content", "author", "stats", "publish_time"
]

# 所有可能字段（用于计算缺失）
ALL_FIELDS = [
    "input_url", "normalized_url", "note_id", "xsec_token",
    "title", "content", "desc", "author", "user_id",
    "likes", "comments", "collects", "shares",
    "tags", "images", "video", "publish_time",
    "html", "page_state_json", "network_response"
]


class ExtractorPriority:
    """提取器优先级"""
    NETWORK = 1
    PAGE_STATE = 2
    DOM = 3
    META = 4


# 提取器名称映射
EXTRACTOR_NAMES = {
    1: "network",
    2: "page_state",
    3: "dom",
    4: "meta"
}