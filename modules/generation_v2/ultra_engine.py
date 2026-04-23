# Generation v2.2 终极去重版 - 强制完全不同前缀

import random
import re
from typing import List, Dict, Set

# 绝对禁止重复的前缀集合 - 完全不重复
FORBIDDEN_TITLE_STARTS = [
    "救我！", "崩溃！", "上岸！", "真香！",
    "封神！", "绝绝子！", "YYDS！",
    "别划走！", "求求了！", "码住！",
    "后悔！", "惊了！", "裂开！",
    "懂了！", "悟了！", "冲！",
    "跪了！", "服了！", "吐血！",
    "逆袭！", "蜕变！", "开挂！",
    "上头！", "破防！", "泪目！",
    "笑死！", "绝了！", "香死！",
    "爱了！", "嗑死！", "上头！",
]

FORBIDDEN_HOOK_STARTS = [
    "家人们谁懂啊！", "救命！", "真的哭死！",
    "姐妹们听我说！", "我崩溃了！", "上岸了！",
    "真的栓Q！", "谁懂啊家人们！", "急急急！",
    "我真服了！", "笑死个人！", "绷不住！",
    "真的会被气死！", "无语住了！", "笑不活！",
]


def ultimate_dedupe_titles(candidates: List, max_per_prefix: int = 1) -> List:
    """终极去重 - 前2字开始就完全不同"""
    if not candidates:
        return []

    used_starts = set()
    result = []

    # 按分数排序
    candidates.sort(key=lambda x: x.score, reverse=True)

    for c in candidates:
        # 检查前2字
        start2 = c.text[:2]
        # 检查前4字
        start4 = c.text[:4]

        # 如果前2字或前4字已被使用，跳过
        if start2 in used_starts or start4 in used_starts:
            continue

        # 检查是否包含禁用词
        forbidden_found = False
        for fw in FORBIDDEN_TITLE_STARTS:
            if fw in c.text[:6]:
                forbidden_found = True
                break

        if forbidden_found:
            continue

        result.append(c)
        used_starts.add(start2)
        used_starts.add(start4)

        if len(result) >= 8:
            break

    return result


def ultimate_dedupe_hooks(candidates: List) -> List:
    """终极首句去重"""
    if not candidates:
        return []

    used_starts = set()
    result = []

    for c in candidates:
        start4 = c.text[:4]
        start6 = c.text[:6]

        if start4 in used_starts or start6 in used_starts:
            continue

        # 检查禁用词
        forbidden = False
        for fw in FORBIDDEN_HOOK_STARTS:
            if c.text.startswith(fw):
                forbidden = True
                break

        if forbidden:
            continue

        result.append(c)
        used_starts.add(start4)

        if len(result) >= 4:
            break

    return result


def generate_ultra_titles(
    angle_result,
    angle_name: str,
    audience: str,
) -> List:
    """超多样式标题生成"""
    from schema import TitleCandidate

    candidates = []

    # 不同起手式的标题模板 - 完全不同
    templates = [
        f"{{audience}}必看的{angle_name}！",
        f"{{audience}}的{angle_name}真的没谁了！",
        f"求求{audience}别再错过{angle_name}！",
        f"{angle_name}正确姿势，{audience}快收藏！",
        f"{audience}专属的{angle_name}攻略！",
        f"不会还有人不知道{angle_name}吧？",
        f"{audience}进！这样{angle_name}太香！",
        f"从{angle_name}小白到{angle_name}大神！",
    ]

    # 添加更多完全不同的前缀
    more_templates = []
    for prefix in ["自查！", "曝光！", "科普！", "避雷！", "种草！", "拔草！", "分享！", "安利！"]:
        more_templates.append(f"{prefix}{{audience}}的{angle_name}！")
        more_templates.append(f"{prefix}{angle_name}真的绝！")

    all_templates = templates + more_templates

    for tmpl in all_templates:
        try:
            text = tmpl.format(audience=audience, angle_name=angle_name)

            if 5 < len(text) < 35:
                score = 0.85 + random.random() * 0.12
                candidates.append(TitleCandidate(
                    text=text,
                    family="ultra",
                    intent="ultra",
                    score=score
                ))
        except:
            pass

    # 终极去重
    candidates = ultimate_dedupe_titles(candidates)
    candidates.sort(key=lambda x: x.score, reverse=True)

    return candidates[:10]


def generate_ultra_hooks(
    audience: str,
    angle_name: str,
) -> List:
    """超多样式首句生成"""
    from schema import HookCandidate

    candidates = []

    # 完全不同的首句模板
    templates = [
        f"先说结论：{angle_name}真的香！",
        f"重点：{audience}都给我看！",
        f"结论先行：{angle_name}才是的神！",
        f"核心信息：{angle_name}yyds！",
        f"说真的，{angle_name}这个价位没对手！",
        f"亲测结论：{angle_name}太香了家人们！",
        f"作为一个{audience}，我直接说：{angle_name}封神！",
        f"家人们，{angle_name}这个真的要码住！",
    ]

    # 添加更多
    more = [
        f"急急急！{audience}必看的{angle_name}！",
        f"曝光一个{audience}不知道的{angle_name}！",
        f"科普下{angle_name}，真的绝！",
        f"是谁还在错过{angle_name}？",
    ]

    for t in templates + more:
        try:
            text = t.format(audience=audience, angle_name=angle_name)
            if 8 < len(text) < 50:
                score = 0.82 + random.random() * 0.15
                candidates.append(HookCandidate(
                    text=text,
                    hook_type="ultra",
                    score=score
                ))
        except:
            pass

    # 终极去重
    candidates = ultimate_dedupe_hooks(candidates)
    candidates.sort(key=lambda x: x.score, reverse=True)

    return candidates[:5]


print("Ultra modules loaded!")