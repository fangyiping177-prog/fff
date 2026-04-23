# Generation v2 首句和正文生成

import re
import random
from typing import List, Dict

from schema import (
    HookCandidate,
    BodySection,
    StructurePlan,
    STRUCTURE_SKELETONS,
    HOOK_TEMPLATES,
    CLOSING_TEMPLATES,
    IMAGE_TEMPLATE_PACKS,
    AUDIENCE_MAPPING,
)


# ============================================================
# 首句生成
# ============================================================

def generateHookByType(
    hook_type: str,
    audience: str,
    angle_data: dict
) -> List[HookCandidate]:
    """
    按类型生成首句
    """
    templates = HOOK_TEMPLATES.get(hook_type, [])
    candidates = []

    # 获取痛点/结果
    pain = ""
    if angle_data.get("pain_points"):
        p = angle_data["pain_points"][0]
        pain = p.get("text", "")[:8] if isinstance(p, dict) else p.text[:8]

    result = ""
    if angle_data.get("selling_points"):
        s = angle_data["selling_points"][0]
        result = s.get("text", "")[:8] if isinstance(s, dict) else s.text[:8]

    for template in templates[:2]:
        text = template.format(
            audience=audience,
            痛点=pain or "这个问题",
            pain_point=pain or "这个问题",
            效果=result or "效果好",
            effect=result or "效果好",
            结论=result or "真的好用",
            before="以前",
            after="现在",
            time="1个月",
            错误做法="这样做",
            错误="这样是错的",
        )

        candidate = HookCandidate(
            text=text,
            hook_type=hook_type,
            score=0.0
        )

        candidates.append(candidate)

    return candidates


def dedupeAndRankHooks(
    candidates: List[HookCandidate]
) -> List[HookCandidate]:
    """
    首句去重
    """
    if not candidates:
        return []

    # 1. 去重开头
    seen_starts = set()
    unique = []

    for c in candidates:
        start = c.text[:6]
        if start not in seen_starts:
            seen_starts.add(start)
            unique.append(c)

    # 2. 评分
    for c in unique:
        c = scoreHook(c)

    # 3. 排序
    unique.sort(key=lambda x: x.score, reverse=True)

    return unique


def scoreHook(candidate: HookCandidate) -> HookCandidate:
    """首句评分"""
    score = 0.7

    # 1. 新颖度
    if len(candidate.text) > 20:
        candidate.novelty_score = 0.8
    else:
        candidate.novelty_score = 0.6

    score += candidate.novelty_score * 0.15

    # 2. 钩子强度
    strong_words = ["！", "？", "!!", "??"]
    if any(w in candidate.text for w in strong_words):
        candidate.hook_strength_score = 0.8
    else:
        candidate.hook_strength_score = 0.5

    score += candidate.hook_strength_score * 0.15

    # 3. 非模板化
    common_starts = ["姐妹们", "救命", "求救", "谁懂啊"]
    if any(candidate.text.startswith(w) for w in common_starts):
        candidate.non_template_score = 0.3
        score -= 0.2
    else:
        candidate.non_template_score = 0.8

    candidate.score = max(score, 0.3)
    return candidate


# ============================================================
# 正文生成 - 结构驱动
# ============================================================

def buildBodyPlan(
    structure_type: str,
    angle_result: dict,
    analysis_result: dict
) -> StructurePlan:
    """
    构建正文结构规划
    """
    skeleton = STRUCTURE_SKELETONS.get(structure_type)
    if not skeleton:
        skeleton = STRUCTURE_SKELETONS["经验总结式"]

    return StructurePlan(
        structure_type=structure_type,
        sections=skeleton.get("required_sections", [])
    )


def writeSection(
    section_def: Dict,
    angle_result: dict,
    analysis_result: dict,
    available_content: dict
) -> BodySection:
    """
    写单个段落
    """
    section_type = section_def.get("type", "")
    source = section_def.get("source", "")
    min_len = section_def.get("min_len", 30)
    max_len = section_def.get("max_len", 80)

    content = ""
    angle_bind = angle_result.primary_angle if hasattr(angle_result, 'primary_angle') else ""

    # 按来源获取内容
    if source == "hooks":
        hooks = available_content.get("hooks", [])
        content = hooks[0] if hooks else "来看看这个！"
    elif source == "pain_points":
        pps = available_content.get("pain_points", [])
        if pps:
            for p in pps:
                t = p.get("text", "") if isinstance(p, dict) else p.text
                if t and min_len <= len(t) <= max_len:
                    content = t
                    break
    elif source == "selling_points":
        sps = available_content.get("selling_points", [])
        if sps:
            for s in sps:
                t = s.get("text", "") if isinstance(s, dict) else s.text
                if t and min_len <= len(t) <= max_len:
                    content = t
                    break
    elif source == "templates":
        content = random.choice(CLOSING_TEMPLATES)
    elif source == "angles":
        content = f"适合{angle_bind}的{angle_bind}人群"
    elif source == "summary":
        content = available_content.get("title_clean", "")[:50]

    if not content:
        content = f"{section_type}内容"

    # 限制长度
    if len(content) > max_len:
        content = content[:max_len-3] + "..."

    return BodySection(
        section_type=section_type,
        content=content,
        source=source,
        length_hint=max_len,
        angle_bind=angle_bind
    )


def generateBodyV2(
    structure_plan: StructurePlan,
    angle_result: dict,
    analysis_result: dict,
    hooks: List[str]
) -> List[BodySection]:
    """
    正文生成主入口
    """
    # 准备可用内容
    available_content = {
        "hooks": hooks,
        "pain_points": analysis_result.get("pain_points", []),
        "selling_points": analysis_result.get("selling_points", []),
        "title_clean": analysis_result.get("title", ""),
    }

    # 按结构规划写每个section
    body = []
    for section_def in structure_plan.sections:
        section = writeSection(section_def, angle_result, analysis_result, available_content)
        body.append(section)

    return body


# ============================================================
# 图片方案
# ============================================================

def selectImageTemplatePack(
    structure_type: str,
    content_type: str,
    primary_angle: str,
    target_audience: str
) -> str:
    """
    选择图片模板pack
    """
    # 结构优先
    pack_map = {
        "教程步骤式": "tutorial_steps_pack",
        "清单罗列式": "checklist_pack",
        "对比式": "comparison_pack",
        "避坑式": "avoid_mistake_pack",
        "经验总结式": "summary_card_pack",
        "问答式": "faq_pack",
    }

    # 尝试按结构选���
    if structure_type in pack_map:
        return pack_map[structure_type]

    # 按内容类型选择
    type_map = {
        "教程": "tutorial_steps_pack",
        "测评": "comparison_pack",
        "对比": "comparison_pack",
        "避坑": "avoid_mistake_pack",
        "清单": "checklist_pack",
        "故事": "before_after_pack",
        "问答": "faq_pack",
    }

    if content_type in type_map:
        return type_map[content_type]

    # 默认
    return "scenario_pack"


def buildImagePlan(
    structure_plan: StructurePlan,
    body_sections: List[BodySection],
    image_pack_name: str
) -> List:
    """
    构建图片方案
    """
    # 获取pack定义
    pack = IMAGE_TEMPLATE_PACKS.get(image_pack_name)
    if not pack:
        pack = IMAGE_TEMPLATE_PACKS["scenario_pack"]

    images = pack.get("images", [])
    result = []

    for i, img_def in enumerate(images):
        result.append({
            "image_index": i,
            "role": img_def.get("role", ""),
            "template_type": img_def.get("template", "result"),
            "template_pack": image_pack_name,
            "purpose": img_def.get("role", ""),
            "related_section": body_sections[i].section_type if i < len(body_sections) else "",
            "suggested_visual": "",
            "text_overlay": "",
            "must_show": img_def.get("must_show", [])
        })

    return result


# ============================================================
# 主入口 - 生成内容
# ============================================================

def generateContentV2(
    cleaned_note: dict,
    analysis_result: dict
) -> dict:
    """
    生成内容主入口
    """
    # 1. 角度路由
    from planners import angleRouter
    angle_result = angleRouter(cleaned_note, analysis_result)

    # 2. 结构选择
    content_type = analysis_result.get("content_type", "通用")
    structure_type = mapContentTypeToStructure(content_type)
    structure_plan = buildBodyPlan(structure_type, angle_result, analysis_result)

    # 3. 标题生成
    from title_generator import generateTitlesV2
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

    # 8. 构建结果
    return {
        "note_id": cleaned_note.get("note_id", ""),
        "primary_angle": angle_result.primary_angle,
        "secondary_angle": angle_result.secondary_angle,
        "target_audience": angle_result.target_audience,
        "selected_structure": structure_type,
        "structure_plan": structure_plan,
        "title_candidates": title_candidates,
        "final_titles": final_titles,
        "hook_candidates": hook_candidates,
        "final_hooks": final_hooks,
        "body_sections": body_sections,
        "image_plan": image_plan,
        "generation_score": score,
    }


def mapContentTypeToStructure(content_type: str) -> str:
    """内容类型映射到结构"""
    mapping = {
        "教程": "教程步骤式",
        "TUTORIAL": "教程步骤式",
        "清单": "清单罗列式",
        "LIST": "清单罗列式",
        "对比": "对比式",
        "COMPARISON": "对比式",
        "避坑": "避坑式",
        "WARNING": "避坑式",
        "故事": "经验总结式",
        "STORY": "经验总结式",
        "问答": "问答式",
        "QUESTION": "问答式",
    }
    return mapping.get(content_type, "经验总结式")


def generateHookCandidates(
    hooks: List[str],
    angle_result,
    analysis_result: dict
) -> List[HookCandidate]:
    """生成首句候选"""
    audience = angle_result.target_audience if hasattr(angle_result, 'target_audience') else "姐妹"
    angle_data = {
        "pain_points": analysis_result.get("pain_points", []),
        "selling_points": analysis_result.get("selling_points", []),
    }

    all_candidates = []

    # 按类型生成
    hook_types = list(HOOK_TEMPLATES.keys())
    for ht in hook_types:
        candidates = generateHookByType(ht, audience, angle_data)
        all_candidates.extend(candidates)

    # 去重
    final = dedupeAndRankHooks(all_candidates)

    return final[:4]


def calculateScore(
    titles: List,
    hooks: List[HookCandidate],
    body: List[BodySection],
    images: List
) -> float:
    """计算生成质量分"""
    score = 0.0

    # 标题
    if titles:
        title_score = sum(t.score for t in titles[:5]) / len(titles[:5])
        score += title_score * 0.3

    # 首句
    if hooks:
        hook_score = sum(h.score for h in hooks) / len(hooks)
        score += hook_score * 0.2

    # 正文
    if body:
        score += min(len(body) / 8, 1.0) * 0.3

    # 图片
    if images:
        score += min(len(images) / 4, 1.0) * 0.2

    return round(score, 2)