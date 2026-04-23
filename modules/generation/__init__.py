# Generation 模块
# 职责：根据 cleaner + analysis 结果生成小红书文案候选

from .core import (
    selectAngle,
    selectStructure,
    generateTitles,
    generateHooks,
    generateBody,
    generateImagePlan,
    generateContent,
)

from .schema import (
    GenerationResult,
    Title,
    OpeningHook,
    BodySection,
    ImagePlan,
    ContentStructure,
)

__all__ = [
    # 生成函数
    "selectAngle",
    "selectStructure",
    "generateTitles",
    "generateHooks",
    "generateBody",
    "generateImagePlan",
    "generateContent",
    # 数据结构
    "GenerationResult",
    "Title",
    "OpeningHook",
    "BodySection",
    "ImagePlan",
    "ContentStructure",
]