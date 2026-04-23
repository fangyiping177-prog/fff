# Analysis 模块
# 职责：分析清洗后的笔记，提取结构化内容特征

from .core import (
    analyzeContentType,
    extractAngles,
    extractStructure,
    extractPainPoints,
    extractSellingPoints,
    extractHookSentences,
    extractRecommendationSentences,
    generateSummary,
    analyzeNote,
)

from .schema import (
    AnalysisResult,
    ContentType,
    NoteStructure,
    Angle,
)

__all__ = [
    # 分析函数
    "analyzeContentType",
    "extractAngles",
    "extractStructure",
    "extractPainPoints",
    "extractSellingPoints",
    "extractHookSentences",
    "extractRecommendationSentences",
    "generateSummary",
    "analyzeNote",
    # 数据结构
    "AnalysisResult",
    "ContentType",
    "NoteStructure",
    "Angle",
]