# Cleaner 模块
# 职责：清洗抓取模块输出的原始数据，转换为统一、干净、可分析的标准数据

from .core import (
    normalizeFields,
    cleanText,
    cleanContent,
    splitParagraphs,
    cleanStats,
    cleanTags,
    cleanImages,
    normalizePublishTime,
    extractTextFeatures,
    validateNote,
    cleanNote,
)

from .schema import (
    CleanedNote,
    TextFeatures,
    NoteStats,
    NoteAuthor,
    NoteImage,
    CleanResult,
)

__all__ = [
    # 核心函数
    "normalizeFields",
    "cleanText",
    "cleanContent",
    "splitParagraphs",
    "cleanStats",
    "cleanTags",
    "cleanImages",
    "normalizePublishTime",
    "extractTextFeatures",
    "validateNote",
    "cleanNote",
    # 数据结构
    "CleanedNote",
    "TextFeatures",
    "NoteStats",
    "NoteAuthor",
    "NoteImage",
    "CleanResult",
]