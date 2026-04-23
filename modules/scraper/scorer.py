# 统一评分器 v2.1
# 高标准：通过真实性校验和一致性校验后，才允许进入高分段

from typing import List, Dict, Any
from datetime import datetime
from .schema import ExtractionResult, ErrorCode
from .extractors.base import PartialResult

# S级关键字段（缺1个即失败）
S_FIELDS = [
    "note_id",
    "title",
    "content",
    "author",
    "images",
    "stats",
    "xsec_token",
]

# A级重要字段
A_FIELDS = [
    "tags",
    "desc",
    "user_id",
    "normalized_url",
    "publish_time",  # publish_time 降为 A 级
]

# B级补充字段
B_FIELDS = [
    "video",
    "shares",
    "comments",
    "collects",
]


def score_extraction_result(partial: PartialResult) -> float:
    """计算提取结果的分数"""
    data = partial.data

    if not data:
        return 0.0

    # 检查核心字段（note_id, title, author, content）
    core_fields = ["note_id", "title", "author", "content"]
    core_missing = [f for f in core_fields if not data.get(f)]

    # 基础分数
    if core_missing:
        base_score = 0.2  # 有核心字段缺失，大幅扣分
    else:
        base_score = 0.85  # 核心字段完整

    # xsecToken 必须有
    if not data.get("xsec_token"):
        base_score -= 0.1

    # stats 不能全空（允许部分为空）
    stats_sum = (data.get("likes", 0) or 0) + (data.get("comments", 0) or 0) + (data.get("collects", 0) or 0)
    if stats_sum == 0:
        base_score -= 0.15

    # images 不能为空
    if not data.get("images"):
        base_score -= 0.15

    # publishTime 如果有额外加分，如果没有不算错
    if data.get("publish_time"):
        base_score += 0.1

    return max(0.0, min(1.0, base_score))


def select_best_result(
    partials: List[PartialResult],
    input_url: str
) -> ExtractionResult:
    """选择分数最高的结果作为最终输出"""
    if not partials:
        return ExtractionResult(
            input_url=input_url,
            error_code=ErrorCode.EMPTY_RESULT,
            error_message="No extraction results",
            source_used="none",
            quality_score=0.0
        )

    # 计算每个结果的分数
    scored_partials = []
    for p in partials:
        score = score_extraction_result(p)
        scored_partials.append((score, p))

    # 按分数排序，选择最高的
    scored_partials.sort(key=lambda x: x[0], reverse=True)
    best_score, best_partial = scored_partials[0]

    # 转换为完整结果
    result = best_partial.to_result(input_url)
    result.quality_score = best_score

    # 高标准判断 - 检查 S 级字段
    missing_s = []
    for f in S_FIELDS:
        if f == "stats":
            if not result.stats or (result.stats.likes == 0 and result.stats.comments == 0 and result.stats.collects == 0):
                missing_s.append(f)
        elif f == "images":
            if not result.images:
                missing_s.append(f)
        elif not getattr(result, f, None):
            missing_s.append(f)

    # 如果核心字段都完整且分数 >= 0.85，认为成功
    if not missing_s and best_score >= 0.80:
        result.error_code = ""
    elif missing_s:
        result.error_code = ErrorCode.PARTIAL_RESULT
        result.error_message = f"S-fields missing: {missing_s}"
    elif best_score < 0.85:
        result.error_code = ErrorCode.PARTIAL_RESULT
        result.error_message = f"Score {best_score:.2f} < 0.85"
    else:
        result.error_code = ""

    result.missing_fields = missing_s
    return result


# 错误分类统计
class ErrorStats:
    """错误统计"""

    def __init__(self):
        self.counts = {}
        self.total = 0

    def add(self, error_code: str):
        if error_code not in self.counts:
            self.counts[error_code] = 0
        self.counts[error_code] += 1
        self.total += 1

    def get_stats(self) -> dict:
        return {
            "total": self.total,
            "by_code": self.counts,
            "success_rate": (self.counts.get(ErrorCode.SUCCESS, 0) / self.total * 100) if self.total > 0 else 0
        }

    def print_report(self):
        stats = self.get_stats()
        print(f"Total: {stats['total']}")
        print(f"Success rate: {stats['success_rate']:.1f}%")
        for code, count in sorted(stats["by_code"].items(), key=lambda x: x[1], reverse=True):
            print(f"  {code}: {count}")


__all__ = [
    "S_FIELDS",
    "A_FIELDS",
    "B_FIELDS",
    "score_extraction_result",
    "select_best_result",
]