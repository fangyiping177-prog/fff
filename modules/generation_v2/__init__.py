# Generation v2 模块入口 (Ultra版)

from .core_ultra import generateContent, generateContentV2

from .schema import (
    GenerationResultV2,
    TitleCandidate,
    HookCandidate,
    BodySection,
    StructurePlan,
    ScoreBreakdown,
    IMAGE_TEMPLATE_PACKS,
    TITLE_FAMILIES,
    STRUCTURE_SKELETONS,
)

__all__ = [
    "generateContent",
    "generateContentV2",
    "GenerationResultV2",
    "TitleCandidate",
    "HookCandidate",
    "BodySection",
    "StructurePlan",
    "ScoreBreakdown",
    "IMAGE_TEMPLATE_PACKS",
    "TITLE_FAMILIES",
    "STRUCTURE_SKELETONS",
]