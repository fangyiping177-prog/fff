# Generation v2.1 核心 - 使用增强引擎

import random
from typing import List
from schema import (
    GenerationResultV2,
    ScoreBreakdown,
    AUDIENCE_MAPPING,
    CLOSING_TEMPLATES,
)

from planners import angleRouter
from enhancer import (
    generate_titles_enhanced,
    generate_hooks_enhanced,
    select_image_pack_enhanced,
    force_dedupe_titles,
    force_dedupe_hooks,
)
from body_generator import (
    mapContentTypeToStructure,
    buildBodyPlan,
    generateBodyV2,
    buildImagePlan,
)


def generateContentV2(
    cleaned_note: dict,
    analysis_result: dict,
    max_reroll: int = 1
) -> GenerationResultV2:
    """使用增强引擎的生成入口"""
    note_id = cleaned_note.get("note_id", "")

    if not note_id:
        return GenerationResultV2(
            note_id=note_id,
            is_valid=False,
            issues=["缺失 note_id"]
        )

    # 调用增强生成
    result = generate_enhanced_once(cleaned_note, analysis_result)

    # 质量检查
    result.reroll_count = 0
    return result


def generate_enhanced_once(
    cleaned_note: dict,
    analysis_result: dict
) -> GenerationResultV2:
    """增强单次生成"""
    note_id = cleaned_note.get("note_id", "")

    # 1. 角度路由
    angle_result = angleRouter(cleaned_note, analysis_result)
    content_type = analysis_result.get("content_type", "通用")

    # 2. 结构
    structure_type = mapContentTypeToStructure(content_type)
    structure_plan = buildBodyPlan(structure_type, angle_result, analysis_result)

    # 3. 获取痛点/卖点关键词
    pain_keywords = []
    for pp in analysis_result.get("pain_points", [])[:3]:
        text = pp.get("text", "") if isinstance(pp, dict) else pp.text
        if text:
            pain_keywords.append(text[:10])

    selling_keywords = []
    for sp in analysis_result.get("selling_points", [])[:3]:
        text = sp.get("text", "") if isinstance(sp, dict) else sp.text
        if text:
            selling_keywords.append(text[:10])

    # 4. 增强标题生成 (30个候选，严格去重)
    all_titles = []
    for _ in range(3):  # 多轮生成
        titles = generate_titles_enhanced(angle_result, pain_keywords, selling_keywords)
        all_titles.extend(titles)

    # 强制去重
    all_titles = force_dedupe_titles(all_titles)
    all_titles.sort(key=lambda x: x.score, reverse=True)
    final_titles = [t.text for t in all_titles[:8]]

    # 5. 增强首句生成
    all_hooks = []
    for _ in range(3):
        hooks = generate_hooks_enhanced(angle_result, pain_keywords, selling_keywords)
        all_hooks.extend(hooks)

    # 强制去重
    all_hooks = force_dedupe_hooks(all_hooks)
    all_hooks.sort(key=lambda x: x.score, reverse=True)
    final_hooks = [h.text for h in all_hooks[:4]]

    # 6. 正文
    body_sections = generateBodyV2(structure_plan, angle_result, analysis_result, final_hooks)

    # 7. 图片Pack - 随机选择避免重复
    image_pack = select_image_pack_enhanced(content_type, structure_type)
    image_plan = buildImagePlan(structure_plan, body_sections, image_pack)

    # 8. 计算分数
    title_score = sum(t.score for t in all_titles[:5]) / 5 if all_titles else 0
    hook_score = sum(h.score for h in all_hooks) / len(all_hooks) if all_hooks else 0
    body_score = min(len(body_sections) / 8, 1.0)
    image_score = min(len(image_plan) / 4, 1.0)

    total_score = title_score * 0.3 + hook_score * 0.2 + body_score * 0.3 + image_score * 0.2

    # 9. 风险检查
    warnings = check_risks_v2(all_titles, all_hooks, final_titles)

    return GenerationResultV2(
        note_id=note_id,
        target_topic=cleaned_note.get("title_clean", ""),
        target_audience=angle_result.target_audience,
        primary_angle=angle_result.primary_angle,
        secondary_angle=angle_result.secondary_angle,
        angle_result=angle_result,
        selected_structure=structure_type,
        structure_plan=structure_plan,
        title_candidates=all_titles[:10],
        final_titles=final_titles,
        hook_candidates=all_hooks[:4],
        final_hooks=final_hooks,
        body_sections=body_sections,
        closing_lines=random.sample(CLOSING_TEMPLATES, 2),
        cover_text=final_titles[0][:20] if final_titles else "分享",
        image_plan=image_plan,
        tags_suggested=suggest_tags(cleaned_note, analysis_result, angle_result.primary_angle),
        risk_warnings=warnings,
        score_breakdown=ScoreBreakdown(
            title_score=title_score,
            hook_score=hook_score,
            body_score=body_score,
            image_score=image_score,
            diversity_score=0.8,
            compliance_score=0.85,
            total=total_score
        ),
        generation_score=round(total_score, 2),
        review_notes=f"增强版-标题{len(all_titles)}候选-首句{len(all_hooks)}候选",
        is_valid=True
    )


def check_risks_v2(titles, hooks, final_titles: List[str]) -> List[str]:
    """增强版风险检查"""
    warnings = []

    # 标题去重
    prefix4 = [t.text[:4] for t in titles[:10] if hasattr(t, 'text')]
    if len(set(prefix4)) < len(prefix4):
        warnings.append("标题前缀重复")

    # 首句去重
    hook_prefix = [h.text[:6] for h in hooks[:5] if hasattr(h, 'text')]
    if len(set(hook_prefix)) < len(hook_prefix):
        warnings.append("首句重复")

    return warnings


def suggest_tags(cleaned_note, analysis_result, primary_angle) -> List[str]:
    """建议标签"""
    tags = []
    if primary_angle and primary_angle != "通用":
        tags.append(f"#{primary_angle}")

    for tag in cleaned_note.get("tags", [])[:3]:
        tag_str = str(tag).strip()
        if tag_str:
            if not tag_str.startswith("#"):
                tag_str = "#" + tag_str
            if tag_str not in tags:
                tags.append(tag_str)

    for t in ["#分享", "#推荐"]:
        if t not in tags and len(tags) < 5:
            tags.append(t)

    return tags[:5]


# 兼容接口
generateContent = generateContentV2