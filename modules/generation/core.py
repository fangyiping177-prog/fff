# Generation 核心模块
# 实现文案生成功能

import re
import random
from typing import List, Dict, Any, Optional
from dataclasses import asdict

import sys
import os

# 处理导入
if __name__ == "__main__":
    from schema import (
        GenerationResult,
        Title,
        OpeningHook,
        BodySection,
        ImagePlan,
        ContentStructure,
        STRUCTURE_TEMPLATES,
        TITLE_TEMPLATES,
        HOOK_TEMPLATES,
        CLOSING_TEMPLATES,
        IMAGE_TEMPLATES,
        AUDIENCE_MAPPING,
    )
else:
    try:
        from .schema import (
            GenerationResult,
            Title,
            OpeningHook,
            BodySection,
            ImagePlan,
            ContentStructure,
            STRUCTURE_TEMPLATES,
            TITLE_TEMPLATES,
            HOOK_TEMPLATES,
            CLOSING_TEMPLATES,
            IMAGE_TEMPLATES,
            AUDIENCE_MAPPING,
        )
    except ImportError:
        from schema import (
            GenerationResult,
            Title,
            OpeningHook,
            BodySection,
            ImagePlan,
            ContentStructure,
            STRUCTURE_TEMPLATES,
            TITLE_TEMPLATES,
            HOOK_TEMPLATES,
            CLOSING_TEMPLATES,
            IMAGE_TEMPLATES,
            AUDIENCE_MAPPING,
        )


# ============================================================
# 角度选择
# ============================================================

def selectAngle(cleaned_note: dict, analysis_result: dict) -> dict:
    """
    选择主打角度

    返回: {selected_angle, reason, confidence}
    """
    # 从 analysis 获取角度
    angles = []
    if analysis_result and "angles" in analysis_result:
        angles = analysis_result.get("angles", [])

    # 从 pain_points 获取痛点
    pain_points = []
    if analysis_result and "pain_points" in analysis_result:
        pain_points = analysis_result.get("pain_points", [])

    # 从 selling_points 获取卖点
    selling_points = []
    if analysis_result and "selling_points" in analysis_result:
        selling_points = analysis_result.get("selling_points", [])

    # 优先选择有高置信度的角度
    selected = None
    reason = ""
    confidence = 0.0

    # 按优先级选择
    if angles:
        # 选择置信度最高的
        angles.sort(key=lambda x: x.get("confidence", 0), reverse=True)
        selected = angles[0].get("name", "") if isinstance(angles[0], dict) else angles[0].name
        confidence = angles[0].get("confidence", 0.5) if isinstance(angles[0], dict) else angles[0].confidence
        reason = f"基于分析结果，角度「{selected}」置信度最高"

    if not selected:
        # 从标签推断
        tags = cleaned_note.get("tags", [])
        for tag in tags:
            tag_str = str(tag).replace("#", "")
            if tag_str in AUDIENCE_MAPPING:
                selected = tag_str
                reason = f"从标签推断：{tag_str}"
                confidence = 0.6
                break

    if not selected:
        # 默认选择
        selected = "通用"
        reason = "未能识别角度，使用默认"
        confidence = 0.3

    return {
        "selected_angle": selected,
        "reason": reason,
        "confidence": confidence,
    }


# ============================================================
# 结构选择
# ============================================================

def selectStructure(cleaned_note: dict, analysis_result: dict) -> dict:
    """
    选择文案结构

    返回: {structure_type, sections, image_type}
    """
    # 从 analysis 获取内容类型
    content_type = ""
    structure_type = ""

    if analysis_result:
        content_type = analysis_result.get("content_type", "")
        if analysis_result.get("structure"):
            structure_type = analysis_result.get("structure", {}).get("type", "")

    # 映射内容类型到结构
    type_to_structure = {
        "教程": "教程步骤式",
        "TUTORIAL": "教程步骤式",
        "清单": "清单罗列式",
        "LIST": "清单罗列式",
        "对比": "对比式",
        "COMPARISON": "对比式",
        "避坑": "避坑式",
        "WARNING": "避坑式",
    }

    selected = type_to_structure.get(content_type, "总分式")

    # 如果 analysis 没有结构，使用结构类型匹配
    if not selected or selected == "总分式":
        if structure_type:
            if "教程" in structure_type:
                selected = "教程步骤式"
            elif "清单" in structure_type:
                selected = "清单罗列式"
            elif "对比" in structure_type:
                selected = "对比式"

    # 获取模板
    template = STRUCTURE_TEMPLATES.get(selected, STRUCTURE_TEMPLATES["总分式"])

    return {
        "structure_type": selected,
        "sections": template.get("sections", []),
        "image_type": template.get("image_type", "general"),
    }


# ============================================================
# 标题生成
# ============================================================

def generateTitles(
    cleaned_note: dict,
    analysis_result: dict,
    selected_angle: str,
) -> List[Title]:
    """
    生成标题列表

    - 一次生成 5~10 个标题
    - 覆盖痛点型/结果型/人群型/对比型/避坑型
    - 去重检测
    """
    titles = []
    audience = AUDIENCE_MAPPING.get(selected_angle, selected_angle + "姐妹")

    # 痛点关键词
    pain_keywords = []
    if analysis_result and analysis_result.get("pain_points"):
        for pp in analysis_result.get("pain_points", [])[:2]:
            text = pp.get("text", "") if isinstance(pp, dict) else pp.text
            if text:
                pain_keywords.append(text[:6])

    # 效果关键词
    effect_keywords = []
    if analysis_result and analysis_result.get("selling_points"):
        for sp in analysis_result.get("selling_points", [])[:2]:
            text = sp.get("text", "") if isinstance(sp, dict) else sp.text
            if text:
                effect_keywords.append(text[:6])

    # 结论关键词
    conclusion_keywords = effect_keywords[:1] or ["真的绝了", "亲测有效"]

    # 生成各类型标题
    title_types = ["痛点型", "结果型", "人群型", "对比型", "避坑型"]

    for title_type in title_types:
        templates = TITLE_TEMPLATES.get(title_type, [])

        for template in templates[:2]:  # 每种类型2个
            # 填充模板
            title_text = template.format(
                audience=audience,
                pain_point=pain_keywords[0] if pain_keywords else "这个问题",
                痛点=pain_keywords[0] if pain_keywords else "这个问题",
                效果=effect_keywords[0] if effect_keywords else "效果好",
                effect=effect_keywords[0] if effect_keywords else "效果好",
                结论=conclusion_keywords[0] if conclusion_keywords else "真的绝了",
            )

            # 评估分数
            score = evaluateTitle(title_text, title_type)

            titles.append(Title(
                text=title_text,
                type=title_type,
                score=score
            ))

    # 去重检测
    titles = deduplicateTitles(titles)

    return titles[:8]  # 最多8个


def evaluateTitle(title: str, title_type: str) -> float:
    """评估标题质量"""
    score = 0.7  # 基础分

    # 长度检查 (10-25字最佳)
    if 10 <= len(title) <= 25:
        score += 0.1

    # 数字检查
    if any(c.isdigit() for c in title):
        score += 0.1

    # 感叹号检查
    if "！" in title or "!" in title:
        score += 0.05

    # 问号检查
    if "？" in title or "?" in title:
        score += 0.05

    return min(score, 1.0)


def deduplicateTitles(titles: List[Title]) -> List[Title]:
    """标题去重"""
    if not titles:
        return []

    # 按前4个字分组
    prefix_groups = {}
    for t in titles:
        prefix = t.text[:4]
        if prefix not in prefix_groups:
            prefix_groups[prefix] = []
        prefix_groups[prefix].append(t)

    # 每组最多保留2个
    result = []
    for prefix, group in prefix_groups.items():
        # 按分数排序
        group.sort(key=lambda x: x.score, reverse=True)
        result.extend(group[:2])

    # 按分数排序
    result.sort(key=lambda x: x.score, reverse=True)
    return result


# ============================================================
# 首句生成
# ============================================================

def generateHooks(
    cleaned_note: dict,
    analysis_result: dict,
    selected_angle: str,
) -> List[OpeningHook]:
    """
    生成首句钩子

    - 至少3个
    - 痛点型/结论前置型/情绪反差型
    - 参考 analysisResult 中的 hookSentences
    """
    hooks = []
    audience = AUDIENCE_MAPPING.get(selected_angle, selected_angle + "姐妹")

    # 痛点关键词
    pain_keywords = []
    if analysis_result and analysis_result.get("pain_points"):
        for pp in analysis_result.get("pain_points", [])[:1]:
            text = pp.get("text", "") if isinstance(pp, dict) else pp.text
            if text:
                pain_keywords.append(text[:8])

    # 效果关键词
    effect_keywords = []
    if analysis_result and analysis_result.get("selling_points"):
        for sp in analysis_result.get("selling_points", [])[:1]:
            text = sp.get("text", "") if isinstance(sp, dict) else sp.text
            if text:
                effect_keywords.append(text[:8])

    # 结论关键词
    conclusion = effect_keywords[0] if effect_keywords else "真的好用"

    # 首句类型
    hook_types = ["痛点型", "结论前置型", "情绪反差型"]

    for hook_type in hook_types:
        templates = HOOK_TEMPLATES.get(hook_type, [])

        for template in templates[:2]:
            # 填充模板
            hook_text = template.format(
                audience=audience,
                痛点=pain_keywords[0] if pain_keywords else "这个问题",
                pain_point=pain_keywords[0] if pain_keywords else "这个问题",
                效果=effect_keywords[0] if effect_keywords else "效果好",
                effect=effect_keywords[0] if effect_keywords else "效果好",
                结论=conclusion,
                before="以前",
                after="现在",
                时间="1个月",
            )

            # 评估
            score = evaluateHook(hook_text, hook_type)

            hooks.append(OpeningHook(
                text=hook_text,
                type=hook_type,
                score=score
            ))

    # 去重
    hooks = deduplicateHooks(hooks)

    return hooks[:4]  # 最多4个


def evaluateHook(hook: str, hook_type: str) -> float:
    """评估首句质量"""
    score = 0.7

    # 长度检查
    if 10 <= len(hook) <= 30:
        score += 0.1

    # 感叹词
    if any(w in hook for w in ["！", "啊", "姐妹"]):
        score += 0.1

    # 问号
    if "？" in hook or "?" in hook:
        score += 0.1

    return min(score, 1.0)


def deduplicateHooks(hooks: List[OpeningHook]) -> List[OpeningHook]:
    """首句去重"""
    if not hooks:
        return []

    # 检查常见模板
    common_templates = [
        "姐妹们",
        "求救",
        "求助",
        "救命",
        "谁懂啊",
    ]

    result = []
    seen_starts = set()

    for h in hooks:
        # 检查开头
        start = h.text[:6]
        is_duplicate = False

        for tmpl in common_templates:
            if start.startswith(tmpl):
                if tmpl in seen_starts:
                    is_duplicate = True
                else:
                    seen_starts.add(tmpl)
                break

        if not is_duplicate:
            result.append(h)

    return result


# ============================================================
# 正文生成
# ============================================================

def generateBody(
    cleaned_note: dict,
    analysis_result: dict,
    selected_angle: str,
    selected_structure: str,
    opening_hook: str = "",
) -> List[BodySection]:
    """
    生成正文段落

    按 section 输出: hook/pain_point/solution/recommendation/closing
    """
    sections = []
    audience = AUDIENCE_MAPPING.get(selected_angle, selected_angle + "姐妹")

    # 获取痛点
    pain_points = []
    if analysis_result and analysis_result.get("pain_points"):
        pain_points = analysis_result.get("pain_points", [])

    # 获取卖点
    selling_points = []
    if analysis_result and analysis_result.get("selling_points"):
        selling_points = analysis_result.get("selling_points", [])

    # 结构模板
    template = STRUCTURE_TEMPLATES.get(selected_structure, STRUCTURE_TEMPLATES["总分式"])
    section_names = template.get("sections", [])

    # 生成各段落
    for section_name in section_names:
        content = ""
        keywords = []

        if section_name == "引入" or section_name == "hook":
            content = opening_hook or f"{audience}看过来！今天分享一个超棒的方法！"
            keywords = ["分享", "方法"]

        elif section_name.startswith("步骤") or section_name.startswith("清单项") or section_name.startswith("单品"):
            idx = len(sections)
            if idx < len(selling_points):
                sp = selling_points[idx - 1]
                text = sp.get("text", "") if isinstance(sp, dict) else sp.text
                content = f"第{idx}点：{text}"
                keywords = sp.get("keywords", []) if isinstance(sp, dict) else []
            else:
                content = f"{section_name}内容待补充"
                keywords = []

        elif "坑点" in section_name:
            idx = len([s for s in section_names if "坑点" in s]) - 1
            if idx < len(pain_points):
                pp = pain_points[idx]
                text = pp.get("text", "") if isinstance(pp, dict) else pp.text
                content = f"坑{idx+1}：{text}"
                keywords = pp.get("keywords", []) if isinstance(pp, dict) else []
            else:
                content = f"{section_name}内容待补充"

        elif "A面" in section_name or "B面" in section_name:
            content = f"{section_name}：详细描述"
            keywords = []

        elif "对比" in section_name:
            content = "总结：两者对比如上，根据需求选择"
            keywords = ["对比", "选择"]

        elif "避坑" in section_name or "建议" in section_name:
            if selling_points:
                sp = selling_points[0]
                text = sp.get("text", "") if isinstance(sp, dict) else sp.text
                content = f"建议：{text}"
                keywords = sp.get("keywords", []) if isinstance(sp, dict) else []
            else:
                content = "建议：选择适合自己的最重要"
                keywords = ["建议"]

        elif "总结" in section_name or "结论" in section_name or "closing" in section_name:
            content = "总结：以上就是全部内容啦~有问题评论区见！"
            keywords = ["总结"]

        else:
            content = f"{section_name}内容"
            keywords = []

        # 限制长度
        if len(content) > 80:
            content = content[:77] + "..."

        sections.append(BodySection(
            section=section_name,
            content=content,
            keywords=keywords
        ))

    return sections


# ============================================================
# 配图方案生成
# ============================================================

def generateImagePlan(
    cleaned_note: dict,
    analysis_result: dict,
    selected_angle: str,
    selected_structure: str,
    body_sections: List[BodySection] = None,
) -> List[ImagePlan]:
    """
    生成配图方案

    - 每张图说明用途、建议内容、对应文案段落
    - 根据 contentType 切换模板
    """
    image_plan = []

    # 获取图片类型
    template = STRUCTURE_TEMPLATES.get(selected_structure, STRUCTURE_TEMPLATES["总分式"])
    image_type = template.get("image_type", "general")

    # 获取图片模板
    image_templates = IMAGE_TEMPLATES.get(image_type, IMAGE_TEMPLATES["general"])

    # 生成配图方案
    for i, img_template in enumerate(image_templates):
        purpose = img_template.get("purpose", "")
        template_type = img_template.get("template", "result")

        # 对应的正文段落
        related_section = ""
        if body_sections:
            # 尝试匹配
            section_names = [s.section for s in body_sections]
            for sn in section_names:
                if purpose in sn or sn in purpose:
                    related_section = sn
                    break

            if not related_section and body_sections:
                # 默认对应
                related_section = body_sections[min(i, len(body_sections)-1)].section

        # 建议内容
        suggested_content = generateImageContent(purpose, template_type, selected_angle)

        image_plan.append(ImagePlan(
            image_index=i,
            purpose=purpose,
            suggested_content=suggested_content,
            related_section=related_section,
            template_type=template_type
        ))

    return image_plan


def generateImageContent(purpose: str, template_type: str, angle: str) -> str:
    """生成图片内容建议"""
    audience = AUDIENCE_MAPPING.get(angle, angle + "姐妹")

    content_templates = {
        "before_after": f"{audience}前后对比效果",
        "demo": f"步骤演示/产品展示",
        "result": f"效果展示/最终结果",
        "list_intro": f"{audience}必看清单",
        "product_shot": f"单品特写/使用展示",
        "comparison_intro": f"{audience}对比测评",
        "comparison_chart": f"对比图表/参数对比",
        "warning_intro": f"{audience}避坑指南",
        "warning_shot": f"踩坑案例/反面教材",
    }

    return content_templates.get(template_type, f"{purpose}配图建议")


# ============================================================
# 标签建议
# ============================================================

def suggestTags(
    cleaned_note: dict,
    analysis_result: dict,
    selected_angle: str,
) -> List[str]:
    """建议标签"""
    tags = []

    # 添加角度标签
    if selected_angle and selected_angle != "通用":
        tags.append(f"#{selected_angle}")

    # 从原文获取标签
    original_tags = cleaned_note.get("tags", [])
    for tag in original_tags[:3]:
        tag_str = str(tag).strip()
        if tag_str and not tag_str.startswith("#"):
            tag_str = "#" + tag_str
        if tag_str and tag_str not in tags:
            tags.append(tag_str)

    # 添加通用标签
    common_tags = ["#分享", "#推荐", "#好物分享"]
    for tag in common_tags:
        if tag not in tags and len(tags) < 5:
            tags.append(tag)

    return tags[:5]


# ============================================================
# 主入口: 生成内容
# ============================================================

def generateContent(
    cleaned_note: dict,
    analysis_result: dict,
) -> GenerationResult:
    """
    生成内容主入口

    接收 cleaner 输出的 cleanedNote 和 analysis 输出的 analysisResult
    """
    # 检查输入
    note_id = cleaned_note.get("note_id", "")

    if not note_id:
        return GenerationResult(
            note_id=note_id,
            is_valid=False,
            issues=["缺失 note_id"]
        )

    # 1. 选择角度
    angle_result = selectAngle(cleaned_note, analysis_result)
    selected_angle = angle_result.get("selected_angle", "通用")

    # 2. 选择结构
    structure_result = selectStructure(cleaned_note, analysis_result)
    selected_structure = structure_result.get("structure_type", "总分式")

    # 3. 生成标题
    titles = generateTitles(cleaned_note, analysis_result, selected_angle)

    # 4. 生成首句
    hooks = generateHooks(cleaned_note, analysis_result, selected_angle)
    first_hook = hooks[0].text if hooks else ""

    # 5. 生成正文
    body_sections = generateBody(
        cleaned_note, analysis_result,
        selected_angle, selected_structure,
        opening_hook=first_hook
    )

    # 6. 生成配图方案
    image_plan = generateImagePlan(
        cleaned_note, analysis_result,
        selected_angle, selected_structure,
        body_sections
    )

    # 7. 标签建议
    tags_suggested = suggestTags(cleaned_note, analysis_result, selected_angle)

    # 8. 结尾
    closing_lines = random.sample(CLOSING_TEMPLATES, 2)

    # 9. 封面文案
    cover_text = first_hook[:20] if first_hook else "必看分享"

    # 10. 风险警告
    risk_warnings = checkRisks(titles, hooks, body_sections)

    # 11. 生成质量分
    score = calculateGenerationScore(titles, hooks, body_sections, image_plan)

    # 构建结果
    result = GenerationResult(
        note_id=note_id,

        # 选题
        target_topic=cleaned_note.get("title_clean", ""),
        target_audience=selected_angle,
        selected_angle=selected_angle,
        angle_reason=angle_result.get("reason", ""),

        # 结构
        selected_structure=selected_structure,

        # 标题
        titles=titles,

        # 首句
        opening_hooks=hooks,

        # 正文
        body_sections=body_sections,

        # 结尾
        closing_lines=closing_lines,

        # 封面
        cover_text=cover_text,

        # 配图
        image_plan=image_plan,

        # 标签
        tags_suggested=tags_suggested,

        # 风险
        risk_warnings=risk_warnings,

        # 分数
        generation_score=score,

        # 状态
        is_valid=True,
    )

    return result


def checkRisks(
    titles: List[Title],
    hooks: List[OpeningHook],
    body_sections: List[BodySection],
) -> List[str]:
    """检查风险"""
    warnings = []

    # 检查标题重复
    if len(titles) >= 2:
        prefixes = [t.text[:4] for t in titles[:5]]
        if len(set(prefixes)) < len(prefixes):
            warnings.append("标题前缀重复率过高")

    # 检查首句重复
    if len(hooks) >= 2:
        hook_starts = [h.text[:6] for h in hooks[:3]]
        if len(set(hook_starts)) < len(hook_starts):
            warnings.append("首句模板重复")

    # 检查正文是否为空
    if not body_sections:
        warnings.append("正文生成为空")

    return warnings


def calculateGenerationScore(
    titles: List[Title],
    hooks: List[OpeningHook],
    body_sections: List[BodySection],
    image_plan: List[ImagePlan],
) -> float:
    """计算生成质量分"""
    score = 0.0

    # 标题 (30%)
    title_score = sum(t.score for t in titles) / len(titles) if titles else 0
    score += title_score * 0.3

    # 首句 (20%)
    hook_score = sum(h.score for h in hooks) / len(hooks) if hooks else 0
    score += hook_score * 0.2

    # 正文 (30%)
    body_score = min(len(body_sections) / 5, 1.0) if body_sections else 0
    score += body_score * 0.3

    # 配图 (20%)
    image_score = min(len(image_plan) / 4, 1.0) if image_plan else 0
    score += image_score * 0.2

    return round(score, 2)


# ============================================================
# 批量生成
# ============================================================

def generateContents(
    cleaned_notes: List[dict],
    analysis_results: List[dict],
) -> List[GenerationResult]:
    """批量生成内容"""
    results = []
    for note, analysis in zip(cleaned_notes, analysis_results):
        result = generateContent(note, analysis)
        results.append(result)
    return results


# ============================================================
# 测试
# ============================================================

if __name__ == "__main__":
    # 测试数据
    test_note = {
        "note_id": "test001",
        "title_clean": "油皮必入！夏日持妆教程",
        "tags": ["#油皮", "#持妆"],
    }

    test_analysis = {
        "content_type": "教程",
        "angles": [
            {"name": "油皮", "confidence": 0.9},
        ],
        "pain_points": [
            {"text": "容易脱妆", "keywords": ["脱妆"]},
        ],
        "selling_points": [
            {"text": "持久不脱妆", "keywords": ["持久"]},
        ],
        "structure": {
            "type": "教程步骤式",
        },
    }

    result = generateContent(test_note, test_analysis)

    print("Generation Result:")
    print(f"  selected_angle: {result.selected_angle}")
    print(f"  selected_structure: {result.selected_structure}")
    print(f"  titles: {len(result.titles)}")
    for t in result.titles:
        print(f"    - {t.text} ({t.type})")
    print(f"  hooks: {len(result.opening_hooks)}")
    for h in result.opening_hooks:
        print(f"    - {h.text[:30]}...")
    print(f"  body_sections: {len(result.body_sections)}")
    print(f"  image_plan: {len(result.image_plan)}")
    print(f"  tags: {result.tags_suggested}")
    print(f"  score: {result.generation_score}")