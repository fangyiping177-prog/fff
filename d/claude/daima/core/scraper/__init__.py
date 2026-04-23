# 抓取模块 V2
# 功能：增强版抓取器（4层提取器 + 统一评分）

from .schema import (
    ExtractionResult,
    NoteStats,
    ErrorCode,
    REQUIRED_FIELDS,
    create_empty_result,
    create_error_result,
)

from .workflow import (
    CrawlConfig,
    CrawlContext,
    CrawlWorkflow,
    crawl_url,
)

from .scorer import (
    score_extraction_result,
    select_best_result,
    ErrorStats,
)

from .retry import (
    RetryConfig,
    RetryResult,
    calculate_delay,
    create_navigation_sequence,
)

from .storage import (
    save_raw_evidence,
    load_raw_evidence,
    list_saved_notes,
)

from .extractors import (
    EXTRACTORS,
    get_extractor,
    can_use_extractor,
)

__all__ = [
    # Schema
    "ExtractionResult",
    "NoteStats",
    "ErrorCode",
    "REQUIRED_FIELDS",
    "create_empty_result",
    "create_error_result",

    # Workflow
    "CrawlConfig",
    "CrawlContext",
    "CrawlWorkflow",
    "crawl_url",

    # Scorer
    "score_extraction_result",
    "select_best_result",
    "ErrorStats",

    # Retry
    "RetryConfig",
    "RetryResult",
    "calculate_delay",
    "create_navigation_sequence",

    # Storage
    "save_raw_evidence",
    "load_raw_evidence",
    "list_saved_notes",

    # Extractors
    "EXTRACTORS",
    "get_extractor",
    "can_use_extractor",
]