# Generation v2 主入口

import random
from typing import List, Dict
from schema import (
    GenerationResultV2,
    ScoreBreakdown,
    AUDIENCE_MAPPING,
    CLOSING_TEMPLATES,
)

from planners import angleRouter
from title_generator import generateTitlesV2
from body_generator import (
    mapContentTypeToStructure,
    buildBodyPlan,
    generateHookCandidates,
    generateBodyV2,
    selectImageTemplatePack,
    buildImagePlan,
    calculateScore,
    dedupeAndRankHooks,
)


def generateContentV2(
    cleaned_note: dict,
    analysis_result: dict,
    max_reroll: int = 2
) -> GenerationResultV2:
    """
    生成内容主入口 - 带自检和重生成
    """
    note_id = cleaned_note.get("note_id", "")

    if not note_id:
        return GenerationResultV2(
            note_id=note_id,
            is_valid=False,
            issues=["缺失 note_id"]
        )

    best_result = None
    best_score = 0.0
    reroll_count = 0

    # 最多重生成2轮
    for attempt in range(max_reroll + 1):
        result = generateOnce(cleaned_note, analysis_result)

        # 检查分数
        if result.generation_score > best_score:
            best_score = result.generation_score
            best_result = result
            best_result.reroll_count = attempt

        # 检查是否达标
        if best_score >= 0.8:
            break

        reroll_count += 1

    if best_result is None:
        best_result = GenerationResultV2(
            note_id=note_id,
            is_valid=False,
            issues=["生成失败"]
        )

    return best_result


def generateOnce(
    cleaned_note: dict,
    analysis_result: dict
) -> GenerationResultV2:
    """单次生成"""
    note_id = cleaned_note.get("note_id", "")

    # 1. 角度路由
    angle_result = angleRouter(cleaned_note, analysis_result)

    # 2. 结构选择
    content_type = analysis_result.get("content_type", "通用")
    structure_type = mapContentTypeToStructure(content_type)
    structure_plan = buildBodyPlan(structure_type, angle_result, analysis_result)

    # 3. 标题生成
    title_candidates = generateTitlesV2(cleaned_note, analysis_result, angle_result)
    final_titles = [t.text for t in title_candidates[:5]]

    # 4. 首句生成
    hooks = []
    for t in title_candidates[:3]:
        hooks.append(t.text)
    hook_candidates = generateHookCandidates(hooks, angle_result, analysis_result)
    final_hooks = [h.text for h in hook_candidates[:3]]

    # 5. 正文生成
    body_sections = generateBodyV2(
        structure_plan, angle_result, analysis_result, final_hooks
    )

    # 6. 图片方案
    image_pack = selectImageTemplatePack(
        structure_type, content_type,
        angle_result.primary_angle,
        angle_result.target_audience
    )
    image_plan = buildImagePlan(structure_plan, body_sections, image_pack)

    # 7. 计算质量分
    score = calculateScore(
        title_candidates, hook_candidates, body_sections, image_plan
    )

    # 8. 评分分解
    title_score = sum(t.score for t in title_candidates[:5]) / 5 if title_candidates else 0
    hook_score = sum(h.score for h in hook_candidates) / len(hook_candidates) if hook_candidates else 0
    body_score = min(len(body_sections) / 8, 1.0)
    image_score = min(len(image_plan) / 4, 1.0)

    # 9. 风险检查
    risk_warnings = checkRisks(title_candidates, hook_candidates, final_titles)

    # 10. 生成审查备注
    review_notes = f"标题{len(title_candidates)}个, 首句{len(hook_candidates)}个, 正文{len(body_sections)}段, 图片{len(image_plan)}张"

    # 构建结果
    return GenerationResultV2(
        note_id=note_id,
        target_topic=cleaned_note.get("title_clean", ""),
        target_audience=angle_result.target_audience,
        primary_angle=angle_result.primary_angle,
        secondary_angle=angle_result.secondary_angle,
        angle_result=angle_result,
        selected_structure=structure_type,
        structure_plan=structure_plan,
        title_candidates=title_candidates,
        final_titles=final_titles,
        hook_candidates=hook_candidates,
        final_hooks=final_hooks,
        body_sections=body_sections,
        closing_lines=random.sample(CLOSING_TEMPLATES, 2),
        cover_text=final_titles[0][:20] if final_titles else "必看分享",
        image_plan=image_plan,
        tags_suggested=suggestTags(cleaned_note, analysis_result, angle_result.primary_angle),
        risk_warnings=risk_warnings,
        score_breakdown=ScoreBreakdown(
            title_score=title_score,
            hook_score=hook_score,
            body_score=body_score,
            image_score=image_score,
            diversity_score=0.7,
            compliance_score=0.8,
            total=score
        ),
        generation_score=score,
        review_notes=review_notes,
        is_valid=True
    )


def checkRisks(
    title_candidates: List,
    hook_candidates: List,
    final_titles: List[str]
) -> List[str]:
    """风险检查"""
    warnings = []

    # 标题去重检查
    if len(title_candidates) >= 2:
        prefixes = [t.text[:4] for t in title_candidates[:5]]
        if len(set(prefixes)) < len(prefixes):
            warnings.append("标题前缀重复")

    # 首句去重检查
    if len(hook_candidates) >= 2:
        starts = [h.text[:6] for h in hook_candidates[:3]]
        if len(set(starts)) < len(starts):
            warnings.append("首句模板重复")

    return warnings


def suggestTags(
    cleaned_note: dict,
    analysis_result: dict,
    primary_angle: str
) -> List[str]:
    """建议标签"""
    tags = []

    if primary_angle and primary_angle != "通用":
        tags.append(f"#{primary_angle}")

    original = cleaned_note.get("tags", [])
    for tag in original[:3]:
        tag_str = str(tag).strip()
        if tag_str:
            if not tag_str.startswith("#"):
                tag_str = "#" + tag_str
            if tag_str not in tags:
                tags.append(tag_str)

    common_tags = ["#分享", "#推荐"]
    for t in common_tags:
        if t not in tags and len(tags) < 5:
            tags.append(t)

    return tags[:5]


# 单次入口（兼容旧版接口）
def generateContent(
    cleaned_note: dict,
    analysis_result: dict
) -> GenerationResultV2:
    """兼容旧版接口"""
    return generateContentV2(cleaned_note, analysis_result)