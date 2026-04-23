# Generation v2.1 增强去重引擎和模板系统

import random
from typing import List, Set, Dict
from schema import (
    TITLE_FAMILIES,
    TITLE_BANNED_STARTS,
    HOOK_TEMPLATES,
    IMAGE_TEMPLATE_PACKS,
    AUDIENCE_MAPPING,
)

# ============================================================
# 增强标题模板 - 取消前缀家族关联，真正随机分布
# ============================================================

# 每组8个完全不同前缀
TITLE_PREFIX_GROUPS = {
    "pain直击": ["自救！", "有救！", "别慌！", "克星！", "真难！", "求助！", "崩溃！", "上岸！"],
    "结果前置": ["成功了！", "亲测！", "香！", "绝了！", "搞定！", "有用！", "惊艳！", "巅峰！"],
    "人群定向": ["进！", "看！", "收！", "追！", "冲！", "码！", "存！", "传！"],
    "对比结论": ["vs", "对决", "PK", "battle", "真相", "差距", "选谁", "哪个"],
    "避坑警告": ["别买！", "拔草！", "雷！", "退！", "避！", "坑！", "撤！", "甩！"],
    "预算福利": ["省钱！", "白菜！", "白嫖！", "低至", "狂省", "超值", "划算", "捡漏"],
    "场景代入": ["通勤！", "约会！", "五一！", "面试！", "拍照！", "海边！", "周末！", "早八！"],
    "反常识": ["错了！", "反转！", "真相是", "被骗！", "揭秘！", "揭开", "90%", "其实"],
}

# 更多标题模板，按不同前缀分类
EXTENDED_TITLE_TEMPLATES = []

for group_name, prefixes in TITLE_PREFIX_GROUPS.items():
    for prefix in prefixes:
        EXTENDED_TITLE_TEMPLATES.append(prefix + "{audience}的{痛点}")
        EXTENDED_TITLE_TEMPLATES.append(prefix + "{audience}{结果}")
        EXTENDED_TITLE_TEMPLATES.append(prefix + "求求{audience}别再")
        EXTENDED_TITLE_TEMPLATES.append(prefix + "{audience}都给我")


# ============================================================
# 增强首句模板 - 不同起手式
# ============================================================

HOOK_PREFIX_GROUPS = {
    "痛点": ["哭死！", "吐血！", "真的！", "救命啊！", "谁懂！", "求助！", "急！", "慌！"],
    "结论": ["先说！", "结论：", "重点：", "直接说：", "结论先行：", "先讲：", "核心：", "关键："],
    "反差": ["震惊！", "意外！", "落差！", "没想到！", "惊呆！", "吓到！", "反转！", "差别！"],
    "场景": ["早八党！", "通勤人！", "五一去！", "约会前！", "面试前！", "拍照时！", "海边玩！", "日常！"],
    "纠错": ["错大了！", "一直错！", "别再错！", "根本错！", "大错特错！", "误区！", "误导！", "坑！"],
    "对比": ["之前vs", "用前vs", "左边是", "右边的", "人家是", "vs我是", "对比", "差距"],
}


# ============================================================
# 强制去重函数 - 严格版本
# ============================================================

def force_dedupe_titles(candidates: List, max_per_prefix: int = 1) -> List:
    """强制标题去重 - 每个前4字最多1个"""
    if not candidates:
        return []

    groups = {}
    for c in candidates:
        prefix = c.text[:4]
        if prefix not in groups:
            groups[prefix] = []
        groups[prefix].append(c)

    result = []
    used_prefixes = set()

    # 先按分数排序每组
    for prefix, group in groups.items():
        group.sort(key=lambda x: x.score, reverse=True)

    # 每组取1个，并跳过已被大量使用的
    for _ in range(len(candidates)):
        for prefix, group in groups.items():
            if not group:
                continue
            if prefix in used_prefixes:
                continue
            # 选择这一组中分数最高的
            best = group.pop(0)
            result.append(best)
            used_prefixes.add(prefix)
            break

    # 按分数重新排序
    result.sort(key=lambda x: x.score, reverse=True)
    return result


def force_dedupe_hooks(candidates: List) -> List:
    """强制首句去重 - 前6字去重"""
    if not candidates:
        return []

    groups = {}
    for c in candidates:
        prefix = c.text[:6]
        if prefix not in groups:
            groups[prefix] = []
        groups[prefix].append(c)

    result = []
    for prefix, group in groups.items():
        group.sort(key=lambda x: x.score, reverse=True)
        result.append(group[0])

    # 再去除前4字重复
    final_groups = {}
    for c in result:
        prefix = c.text[:4]
        if prefix not in final_groups:
            final_groups[prefix] = c

    result = list(final_groups.values())
    result.sort(key=lambda x: x.score, reverse=True)
    return result[:4]


def randomize_title_templates() -> List:
    """随机打乱标题模板池"""
    templates = EXTENDED_TITLE_TEMPLATES.copy()
    random.shuffle(templates)
    return templates[:50]


def randomize_hook_templates() -> List:
    """随机打乱首句模板"""
    all_hooks = []
    for hooks in HOOK_TEMPLATES.values():
        all_hooks.extend(hooks)
    random.shuffle(all_hooks)
    return all_hooks


# ============================================================
# 注入到各个生成器
# ============================================================

def generate_titles_enhanced(
    angle_result,
    pain_keywords: List[str],
    result_keywords: List[str]
) -> List:
    """增强版标题生成"""
    from schema import TitleCandidate

    candidates = []
    templates = randomize_title_templates()

    audience = angle_result.target_audience
    pain = random.choice(pain_keywords) if pain_keywords else "问题"
    result = random.choice(result_keywords) if result_keywords else "效果好"

    for template in templates[:30]:
        try:
            # 随机选择关键词
            title_text = template.format(
                audience=audience,
                痛点=pain,
                结果=result,
            )

            if len(title_text) > 5 and len(title_text) < 40:
                score = 0.8 + random.random() * 0.15
                candidates.append(TitleCandidate(
                    text=title_text,
                    family="random",
                    intent="random",
                    score=score
                ))
        except:
            pass

    # 强制去重
    candidates = force_dedupe_titles(candidates)
    candidates.sort(key=lambda x: x.score, reverse=True)

    return candidates[:10]


def generate_hooks_enhanced(
    angle_result,
    pain_keywords: List[str],
    result_keywords: List[str]
) -> List:
    """增强版首句生成"""
    from schema import HookCandidate

    candidates = []
    hooks = randomize_hook_templates()

    audience = angle_result.target_audience
    pain = random.choice(pain_keywords) if pain_keywords else "问题"
    result = random.choice(result_keywords) if result_keywords else "好用"

    for hook_template in hooks[:20]:
        try:
            text = hook_template.format(
                audience=audience,
                痛点=pain,
                pain_point=pain,
                效果=result,
                effect=result,
                结论=result,
                before="之前",
                after="现在",
                time="1个月",
            )

            if len(text) > 8:
                score = 0.75 + random.random() * 0.2
                hook_type = "enhanced"
                for known_type in HOOK_TEMPLATES:
                    if hook_template in HOOK_TEMPLATES[known_type]:
                        hook_type = known_type
                        break

                candidates.append(HookCandidate(
                    text=text,
                    hook_type=hook_type,
                    score=score
                ))
        except:
            pass

    # 强制去重
    candidates = force_dedupe_hooks(candidates)
    candidates.sort(key=lambda x: x.score, reverse=True)

    return candidates[:5]


def select_image_pack_enhanced(content_type: str, structure: str) -> str:
    """增强版图片Pack选择"""
    # 按内容类型分流
    type_to_pack = {
        "教程": "tutorial_steps_pack",
        "测评": "comparison_pack",
        "对比": "comparison_pack",
        "避坑": "avoid_mistake_pack",
        "清单": "checklist_pack",
        "故事": "before_after_pack",
        "问答": "faq_pack",
    }

    packs = list(IMAGE_TEMPLATE_PACKS.keys())
    random.shuffle(packs)

    # 优先类型匹配
    if content_type in type_to_pack:
        return type_to_pack[content_type]

    # 随机选择避免重复
    return random.choice(packs)


print("Enhanced modules loaded!")