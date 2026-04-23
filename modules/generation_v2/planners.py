# Generation v2 角度路由器

import random
from typing import List, Dict, Any, Optional

from schema import (
    AngleResult,
    AUDIENCE_MAPPING,
)


def angleRouter(cleaned_note: dict, analysis_result: dict) -> AngleResult:
    """
    角度路由器 - 综合决策主角度和次角度
    """
    # 1. 收集所有可用信息
    angles = analysis_result.get("angles", [])
    pain_points = analysis_result.get("pain_points", [])
    selling_points = analysis_result.get("selling_points", [])
    content_type = analysis_result.get("content_type", "")
    title = cleaned_note.get("title_clean", "")
    tags = cleaned_note.get("tags", [])

    # 2. 评分并选择主角度
    primary = selectPrimaryAngle(angles, pain_points, selling_points, content_type, title, tags)
    primary_score = scoreAngle(primary, pain_points, selling_points, title)

    # 3. 选择次角度（避免文案单调）
    secondary = selectSecondaryAngle(primary, angles, tags)
    secondary_score = scoreAngle(secondary, pain_points, selling_points, title) if secondary else 0.0

    # 4. 确定目标人群
    audience = AUDIENCE_MAPPING.get(primary, primary + "姐妹") if primary else "姐妹"

    # 5. 汇总
    result = AngleResult(
        primary_angle=primary,
        secondary_angle=secondary,
        target_audience=audience,
        confidence=primary_score.get("total", 0.5),
        reason=primary_score.get("reason", ""),

        # 评分
        clarity_score=primary_score.get("clarity", 0),
        specificity_score=primary_score.get("specificity", 0),
        usability_score=primary_score.get("usability", 0),
        titleability_score=primary_score.get("titleability", 0),
    )

    # 6. 评分不够则给出警告但继续
    if result.confidence < 0.5:
        result.reason += " (角度置信度较低，请注意)"

    return result


def selectPrimaryAngle(
    angles: List[Any],
    pain_points: List[Dict],
    selling_points: List[Dict],
    content_type: str,
    title: str,
    tags: List[str]
) -> str:
    """
    选择主角度
    """
    # 1. 优先从 angles 数组选择
    if angles:
        angles.sort(key=lambda x: x.get("confidence", 0), reverse=True)
        best_angle = angles[0].get("name", "") if isinstance(angles[0], dict) else angles[0].name
        if best_angle:
            return best_angle

    # 2. 从标签推断
    for tag in tags:
        tag_str = str(tag).replace("#", "")
        if tag_str in AUDIENCE_MAPPING:
            return tag_str

    # 3. 从标题提取
    for keyword in AUDIENCE_MAPPING:
        if keyword in title:
            return keyword

    # 4. 从 pain_points 推断
    if pain_points:
        for pp in pain_points:
            text = pp.get("text", "") if isinstance(pp, dict) else pp.text
            for keyword in AUDIENCE_MAPPING:
                if keyword in text:
                    return keyword

    # 5. 默认
    return "通用"


def selectSecondaryAngle(
    primary: str,
    angles: List[Any],
    tags: List[str]
) -> Optional[str]:
    """
    选择次角度 - 避免文案单调
    """
    # 排除主角度
    candidates = []

    # 从 angles 获取
    for a in angles:
        name = a.get("name", "") if isinstance(a, dict) else a.name
        if name and name != primary:
            candidates.append(name)

    # 从 tags 获取
    for tag in tags:
        tag_str = str(tag).replace("#", "")
        if tag_str in AUDIENCE_MAPPING and tag_str != primary:
            candidates.append(tag_str)

    if candidates:
        return random.choice(candidates[:3])

    return None


def scoreAngle(
    angle: str,
    pain_points: List[Dict],
    selling_points: List[Dict],
    title: str
) -> Dict[str, float]:
    """
    角度评分器
    """
    scores = {
        "clarity": 0.5,      # 人群明确
        "specificity": 0.5,   # 痛点具体
        "usability": 0.5,    # 可执行
        "titleability": 0.5,  # 可做标题
        "total": 0.5,
        "reason": ""
    }

    if not angle:
        return scores

    # 1. clarity - 人群明确
    if angle in AUDIENCE_MAPPING:
        scores["clarity"] = 0.9
        scores["reason"] = "人群明确"
    elif "通用" in angle:
        scores["clarity"] = 0.3
    else:
        scores["clarity"] = 0.6

    # 2. specificity - 痛点具体
    for pp in pain_points[:2]:
        text = pp.get("text", "") if isinstance(pp, dict) else pp.text
        if text and len(text) > 3:
            scores["specificity"] = 0.8
            if not scores["reason"]:
                scores["reason"] = "痛点具体"
            break

    # 3. usability - 可执行
    if selling_points:
        scores["usability"] = 0.8
    else:
        scores["usability"] = 0.5

    # 4. titleability - 可做标题
    good_words = ["必入", "必看", "救星", "克星", "教程", "测评", "避坑", "平价"]
    if any(w in title for w in good_words):
        scores["titleability"] = 0.9
    elif len(title) > 5:
        scores["titleability"] = 0.7
    else:
        scores["titleability"] = 0.5

    # 计算总分
    scores["total"] = (
        scores["clarity"] * 0.25 +
        scores["specificity"] * 0.25 +
        scores["usability"] * 0.25 +
        scores["titleability"] * 0.25
    )

    return scores