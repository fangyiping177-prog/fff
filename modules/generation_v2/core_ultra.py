# Generation v2.2 核心 - 使用Ultra引擎

import random
from schema import (
    GenerationResultV2,
    ScoreBreakdown,
    CLOSING_TEMPLATES,
)

from planners import angleRouter
from ultra_engine import (
    generate_ultra_titles,
    generate_ultra_hooks,
    ultimate_dedupe_titles,
    ultimate_dedupe_hooks,
)
from body_generator import (
    mapContentTypeToStructure,
    buildBodyPlan,
    generateBodyV2,
    buildImagePlan,
)
from enhancer import select_image_pack_enhanced


def generateContentV2(cleaned_note: dict, analysis_result: dict) -> GenerationResultV2:
    """Ultra引擎生成入口"""
    note_id = cleaned_note.get("note_id", "")

    if not note_id:
        return GenerationResultV2(
            note_id=note_id,
            is_valid=False,
            issues=["缺失 note_id"]
        )

    return generate_ultra_once(cleaned_note, analysis_result)


def generate_ultra_once(cleaned_note: dict, analysis_result: dict) -> GenerationResultV2:
    """Ultra单次生成"""
    note_id = cleaned_note.get("note_id", "")

    # 1. 角度
    angle_result = angleRouter(cleaned_note, analysis_result)
    content_type = analysis_result.get("content_type", "通用")

    # 2. 结构
    structure_type = mapContentTypeToStructure(content_type)
    structure_plan = buildBodyPlan(structure_type, angle_result, analysis_result)

    audience = angle_result.target_audience
    angle_name = angle_result.primary_angle or "宝藏"

    # 3. Ultra标题 (强制去重)
    all_titles = []
    for _ in range(5):  # 多轮
        titles = generate_ultra_titles(angle_result, angle_name, audience)
        all_titles.extend(titles)

    all_titles = ultimate_dedupe_titles(all_titles)
    all_titles.sort(key=lambda x: x.score, reverse=True)
    final_titles = [t.text for t in all_titles[:8]]

    # 4. Ultra首句
    all_hooks = []
    for _ in range(5):
        hooks = generate_ultra_hooks(audience, angle_name)
        all_hooks.extend(hooks)

    all_hooks = ultimate_dedupe_hooks(all_hooks)
    all_hooks.sort(key=lambda x: x.score, reverse=True)
    final_hooks = [h.text for h in all_hooks[:4]]

    # 5. 正文
    body_sections = generateBodyV2(structure_plan, angle_result, analysis_result, final_hooks)

    # 6. 图片
    image_pack = select_image_pack_enhanced(content_type, structure_type)
    image_plan = buildImagePlan(structure_plan, body_sections, image_pack)

    # 7. 分数
    title_score = sum(t.score for t in all_titles[:5]) / 5 if all_titles else 0
    hook_score = sum(h.score for h in all_hooks) / len(all_hooks) if all_hooks else 0
    body_score = min(len(body_sections) / 8, 1.0)
    image_score = min(len(image_plan) / 4, 1.0)

    total = title_score * 0.3 + hook_score * 0.2 + body_score * 0.3 + image_score * 0.2

    # 8. 风险
    warnings = []
    prefixes = [t[:2] for t in final_titles]
    if len(set(prefixes)) < len(prefixes) * 0.8:
        warnings.append("标题2字重复")

    # 9. 结果
    return GenerationResultV2(
        note_id=note_id,
        target_topic=cleaned_note.get("title_clean", ""),
        target_audience=audience,
        primary_angle=angle_name,
        secondary_angle=angle_result.secondary_angle,
        angle_result=angle_result,
        selected_structure=structure_type,
        structure_plan=structure_plan,
        title_candidates=all_titles[:10],
        final_titles=final_titles,
        hook_candidates=all_hooks[:5],
        final_hooks=final_hooks,
        body_sections=body_sections,
        closing_lines=random.sample(CLOSING_TEMPLATES, 2),
        cover_text=final_titles[0][:20] if final_titles else "分享",
        image_plan=image_plan,
        tags_suggested=suggest_tags(cleaned_note, angle_name),
        risk_warnings=warnings,
        score_breakdown=ScoreBreakdown(
            title_score=title_score,
            hook_score=hook_score,
            body_score=body_score,
            image_score=image_score,
            diversity_score=0.85,
            compliance_score=0.9,
            total=total
        ),
        generation_score=round(total, 2),
        review_notes="Ultra v2.2引擎",
        is_valid=True
    )


def suggest_tags(cleaned_note, angle_name) -> list:
    tags = []
    if angle_name:
        tags.append(f"#{angle_name}")
    for t in cleaned_note.get("tags", [])[:3]:
        ts = str(t).strip()
        if ts and not ts.startswith("#"):
            ts = "#" + ts
        if ts and ts not in tags and len(tags) < 5:
            tags.append(ts)
    return tags[:5]


# 兼容
generateContent = generateContentV2