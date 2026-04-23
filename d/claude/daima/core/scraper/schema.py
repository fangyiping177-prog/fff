# 抓取输出 Schema
# 统一所有抓取结果的输出格式

from typing import Optional, List, Dict, Any
from dataclasses import dataclass, field, asdict
from datetime import datetime


@dataclass
class NoteStats:
    """笔记统计数据"""
    likes: int = 0
    comments: int = 0
    collects: int = 0
    shares: int = 0


@dataclass
class NoteContent:
    """笔记内容"""
    title: str = ""
    content: str = ""
    desc: str = ""


@dataclass
class NoteAuthor:
    """笔记作者"""
    user_id: str = ""
    nickname: str = ""
    avatar: str = ""


@dataclass
class RawEvidence:
    """原始证据"""
    html: str = ""
    page_state_json: str = ""
    network_response: str = ""
    screenshot: str = ""


@dataclass
class ExtractionResult:
    """单次抓取结果"""
    # 必需字段
    input_url: str = ""
    normalized_url: str = ""
    note_id: str = ""
    xsec_token: str = ""

    # 内容字段
    title: str = ""
    content: str = ""
    desc: str = ""

    # 作者信息
    author: str = ""
    user_id: str = ""

    # 统计数据
    stats: NoteStats = field(default_factory=NoteStats)

    # 标签和媒体
    tags: List[str] = field(default_factory=list)
    images: List[str] = field(default_factory=list)
    video: str = ""

    # 元数据
    publish_time: str = ""
    source_used: str = ""  # network | page_state | dom | meta
    quality_score: float = 0.0  # 0.0 - 1.0
    missing_fields: List[str] = field(default_factory=list)

    # 错误信息
    error_code: str = ""
    error_message: str = ""

    # 原始证据
    raw_evidence: RawEvidence = field(default_factory=RawEvidence)

    # 时间戳
    crawled_at: str = field(default_factory=lambda: datetime.now().isoformat())

    def to_dict(self) -> dict:
        """转换为字典"""
        data = asdict(self)
        # 处理嵌套对象
        data["stats"] = asdict(self.stats)
        data["raw_evidence"] = asdict(self.raw_evidence)
        return data

    def get_missing_fields(self) -> List[str]:
        """获取缺失字段"""
        required = [
            "input_url", "normalized_url", "note_id", "xsec_token",
            "title", "content", "author", "stats",
            "tags", "publish_time"
        ]
        missing = []
        for field in required:
            value = getattr(self, field, None)
            if not value or (isinstance(value, (list, dict)) and len(value) == 0):
                missing.append(field)
        return missing

    def calculate_quality_score(self) -> float:
        """计算质量分数"""
        required_count = 10  # 必需字段数量
        missing_count = len(self.get_missing_fields())
        return (required_count - missing_count) / required_count


class ErrorCode:
    """错误代码常量"""
    INVALID_URL = "INVALID_URL"
    NAVIGATION_TIMEOUT = "NAVIGATION_TIMEOUT"
    NOT_NOTE_PAGE = "NOT_NOTE_PAGE"
    NETWORK_PAYLOAD_NOT_FOUND = "NETWORK_PAYLOAD_NOT_FOUND"
    PAGE_STATE_NOT_FOUND = "PAGE_STATE_NOT_FOUND"
    DOM_EXTRACTION_FAILED = "DOM_EXTRACTION_FAILED"
    EMPTY_RESULT = "EMPTY_RESULT"
    PARTIAL_RESULT = "PARTIAL_RESULT"
    RATE_LIMITED = "RATE_LIMITED"
    UNKNOWN = "UNKNOWN"
    SUCCESS = "SUCCESS"


# ��认字段列表
REQUIRED_FIELDS = [
    "inputUrl",
    "normalizedUrl",
    "noteId",
    "xsecToken",
    "title",
    "content",
    "desc",
    "author",
    "stats",
    "tags",
    "images",
    "video",
    "publishTime",
    "sourceUsed",
    "qualityScore",
    "missingFields",
    "rawEvidence"
]


def create_empty_result(input_url: str) -> ExtractionResult:
    """创建空结果"""
    return ExtractionResult(input_url=input_url)


def create_error_result(input_url: str, error_code: str, message: str = "") -> ExtractionResult:
    """创建错误结果"""
    return ExtractionResult(
        input_url=input_url,
        error_code=error_code,
        error_message=message,
        source_used=ErrorCode.UNKNOWN,
        quality_score=0.0
    )


if __name__ == "__main__":
    # 测试
    result = ExtractionResult(
        input_url="https://www.xiaohongshu.com/explore/123",
        normalized_url="xiaohongshu://note/123",
        note_id="123",
        xsec_token="abc",
        title="测试标题",
        content="测试内容",
        author="测试作者",
        stats=NoteStats(likes=100, comments=10),
        tags=["测试"],
        source_used="dom"
    )

    print("Result:")
    print(f"  quality_score: {result.calculate_quality_score()}")
    print(f"  missing_fields: {result.get_missing_fields()}")
    print(f"  to_dict: {result.to_dict()}")