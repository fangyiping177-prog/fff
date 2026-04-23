# Generation v2 标题系统

import re
import random
from typing import List, Set

from schema import (
    TitleCandidate,
    TITLE_FAMILIES,
    TITLE_BANNED_STARTS,
    AUDIENCE_MAPPING,
)


# ============================================================
# 标题意图构建
# ============================================================

def buildTitleIntents(primary_angle: str, content_type: str) -> List[str]:
    """
    构建标题意图列表
    基于角度和内容类型构建不同的标题意图
    """
    intents = []

    # 基础意图
    base_intents = [
        "pain_direct", "result_first", "crowd_targeted",
        "comparison_conclusion", "avoid_warning", "budget_focus",
        "scenario_in", "counter_knowledge"
    ]

    # 根据内容类型调整权重
    if content_type == "教程":
        intents = ["result_first", "scenario_in", "crowd_targeted"]
    elif content_type == "测评" or content_type == "对比":
        intents = ["comparison_conclusion", "result_first", "avoid_warning"]
    elif content_type == "避坑":
        intents = ["avoid_warning", "counter_knowledge"]
    elif content_type == "清单":
        intents = ["crowd_targeted", "budget_focus"]
    else:
        intents = base_intents

    # 确保8类都有
    while len(intents) < 8:
        for intent in base_intents:
            if intent not in intents:
                intents.append(intent)
            if len(intents) >= 8:
                break

    return intents[:8]


# ============================================================
# 标题生成
# ============================================================

def generateTitleByFamily(
    family: str,
    audience: str,
    angle_data: dict,
    primary_angle: str
) -> List[TitleCandidate]:
    """
    按家族生成标题
    """
    templates = TITLE_FAMILIES.get(family, [])
    candidates = []

    # 获取痛点/结果关键词
    pain_keywords = []
    selling_keywords = []
    result_keywords = []

    if angle_data.get("pain_points"):
        for pp in angle_data["pain_points"][:1]:
            text = pp.get("text", "") if isinstance(pp, dict) else pp.text
            if text:
                pain_keywords.append(text[:8])

    if angle_data.get("selling_points"):
        for sp in angle_data["selling_points"][:2]:
            text = sp.get("text", "") if isinstance(sp, dict) else sp.text
            if text:
                selling_keywords.append(text[:8])
                result_keywords.append(text[:8])

    # 填充模板
    for template in templates[:3]:  # 每家族最多3个
        # 替换占位符
        title_text = template.format(
            audience=audience,
            痛点=pain_keywords[0] if pain_keywords else "这个问题",
            结果=result_keywords[0] if result_keywords else "效果好",
            before="之前",
            after="现在",
            time="1个月",
            错误做法="这样做",
            错误="这样做是错的",
        )

        # 创建候选
        candidate = TitleCandidate(
            text=title_text,
            family=family,
            intent=family,
            score=0.0
        )

        # 评分
        candidate = scoreTitle(candidate, primary_angle, audience)
        candidates.append(candidate)

    return candidates


def dedupeAndRankTitles(
    candidates: List[TitleCandidate],
    min_diversity: float = 0.92
) -> List[TitleCandidate]:
    """
    去重并排序标题
    """
    if not candidates:
        return []

    # 1. 前4字去重
    prefix4_groups = {}
    for c in candidates:
        prefix = c.text[:4]
        if prefix not in prefix4_groups:
            prefix4_groups[prefix] = []
        prefix4_groups[prefix].append(c)

    # 每组取分数最高的
    deduped = []
    for prefix, group in prefix4_groups.items():
        group.sort(key=lambda x: x.score, reverse=True)
        deduped.append(group[0])

    # 2. 前6字去重
    prefix6_groups = {}
    for c in deduped:
        prefix = c.text[:6]
        if prefix not in prefix6_groups:
            prefix6_groups[prefix] = []
        prefix6_groups[prefix].append(c)

    deduped = []
    for prefix, group in prefix6_groups.items():
        group.sort(key=lambda x: x.score, reverse=True)
        deduped.append(group[0])

    # 3. 句式骨架去重
    # 简化：检查开头词
    starter_groups = {}
    for c in deduped:
        # 提取开头词
        starter = c.text.split("！")[0].split("？")[0].split("。" + c.text[0])[0][:4]
        if starter not in starter_groups:
            starter_groups[starter] = []
        starter_groups[starter].append(c)

    deduped = []
    for starter, group in starter_groups.items():
        group.sort(key=lambda x: x.score, reverse=True)
        deduped.append(group[0])

    # 4. 封禁词检查和惩罚
    for c in deduped:
        for banned in TITLE_BANNED_STARTS:
            if c.text.startswith(banned):
                c.cliché_penalty = 0.3
                c.score -= 0.3
                break

    # 5. 按分数排序
    deduped.sort(key=lambda x: x.score, reverse=True)

    return deduped


# ============================================================
# 标题评分
# ============================================================

def scoreTitle(
    candidate: TitleCandidate,
    primary_angle: str,
    audience: str
) -> TitleCandidate:
    """
    标题评分器
    """
    score = 0.7  # 基础分

    # 1. 信息密度检查
    info_count = 0

    # 人群
    if audience in candidate.text:
        info_count += 1

    # 痛点/结果关键词
    pain_words = ["脱妆", "油", "干", "敏感肌", "痘"]
    if any(w in candidate.text for w in pain_words):
        info_count += 1

    # 结果
    result_words = ["有用", "有效", "香", "绝", "搞定"]
    if any(w in candidate.text for w in result_words):
        info_count += 1

    # 预算/条件
    money_words = ["钱", "价", "性价比", "学生党"]
    if any(w in candidate.text for w in money_words):
        info_count += 1

    candidate.info_density_score = min(info_count / 3, 1.0)
    score += candidate.info_density_score * 0.2

    # 2. ���度匹配
    if primary_angle in candidate.text:
        candidate.angle_match_score = 0.9
    else:
        candidate.angle_match_score = 0.5

    score += candidate.angle_match_score * 0.15

    # 3. 可读性
    if 10 <= len(candidate.text) <= 25:
        candidate.readability_score = 0.9
    elif len(candidate.text) < 10:
        candidate.readability_score = 0.5
    else:
        candidate.readability_score = 0.7

    score += candidate.readability_score * 0.1

    # 4. 多样性（作为惩罚）
    # 已在dedupeAndRankTitles处理

    # 5. 多样性评分（正向）
    if len(candidate.text) > 15:
        candidate.diversity_score = 0.8
    else:
        candidate.diversity_score = 0.5

    score += (1 - candidate.cliché_penalty) * 0.05

    candidate.score = min(score, 1.0)

    return candidate


# ============================================================
# 主入口
# ============================================================

def generateTitlesV2(
    cleaned_note: dict,
    analysis_result: dict,
    angle_result
) -> List[TitleCandidate]:
    """
    标题系统主入口
    """
    # 获取角度
    primary_angle = angle_result.primary_angle if hasattr(angle_result, 'primary_angle') else angle_result.get("primary_angle", "通用")
    audience = angle_result.target_audience if hasattr(angle_result, 'target_audience') else angle_result.get("target_audience", primary_angle + "姐妹")
    content_type = analysis_result.get("content_type", "")

    # 构建意图
    intents = buildTitleIntents(primary_angle, content_type)

    # 准备角度数据
    angle_data = {
        "pain_points": analysis_result.get("pain_points", []),
        "selling_points": analysis_result.get("selling_points", []),
    }

    # 按家族生成
    all_candidates = []
    for intent in intents:
        candidates = generateTitleByFamily(
            intent, audience, angle_data, primary_angle
        )
        all_candidates.extend(candidates)

    # 去重排序
    final_candidates = dedupeAndRankTitles(all_candidates)

    return final_candidates[:8]  # 最多8个