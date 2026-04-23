# 知识库管理模块
# 功能：存储和管理抓取的内容到 Obsidian

from .knowledge import (
    get_knowledge_dir,
    load_style_rules,
    load_topics,
    load_viral_analysis,
    load_hot_titles,
    load_pain_points,
    load_benchmarks,
    load_drafts,
    save_hot_titles,
    save_pain_points,
    save_benchmark,
)

__all__ = [
    "get_knowledge_dir",
    "load_style_rules",
    "load_topics",
    "load_viral_analysis",
    "load_hot_titles",
    "load_pain_points",
    "load_benchmarks",
    "load_drafts",
    "save_hot_titles",
    "save_pain_points",
    "save_benchmark",
]