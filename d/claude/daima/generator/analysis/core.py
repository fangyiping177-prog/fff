# Analysis 核心模块
# 实现内容分析功能

import re
from typing import List, Optional, Dict, Any
from dataclasses import asdict

import sys
import os

# 处理导入
if __name__ == "__main__":
    from schema import (
        AnalysisResult,
        ContentType,
        NoteStructure,
        Angle,
        PainPointInfo,
        SellingPointInfo,
        HookSentence,
        RecommendationSentence,
        CONTENT_TYPE_PATTERNS,
        ANGLE_KEYWORDS,
        PAIN_POINT_KEYWORDS,
        SELLING_POINT_KEYWORDS,
    )
else:
    try:
        from .schema import (
            AnalysisResult,
            ContentType,
            NoteStructure,
            Angle,
            PainPointInfo,
            SellingPointInfo,
            HookSentence,
            RecommendationSentence,
            CONTENT_TYPE_PATTERNS,
            ANGLE_KEYWORDS,
            PAIN_POINT_KEYWORDS,
            SELLING_POINT_KEYWORDS,
        )
    except ImportError:
        from schema import (
            AnalysisResult,
            ContentType,
            NoteStructure,
            Angle,
            PainPointInfo,
            SellingPointInfo,
            HookSentence,
            RecommendationSentence,
            CONTENT_TYPE_PATTERNS,
            ANGLE_KEYWORDS,
            PAIN_POINT_KEYWORDS,
            SELLING_POINT_KEYWORDS,
        )


# ============================================================
# 内容类型识别
# ============================================================

def analyzeContentType(note: dict) -> tuple:
    """
    识别内容类型

    返回: (content_type, confidence)
    """
    title = note.get("title_clean", "")
    content = note.get("content_clean", "") or note.get("content_raw", "")
    tags = note.get("tags", [])

    # 合并文本
    text = f"{title} {content} {' '.join(tags)}"

    scores = {}

    for content_type, patterns in CONTENT_TYPE_PATTERNS.items():
        score = 0
        for pattern in patterns:
            if pattern in text:
                score += 1

        if score > 0:
            scores[content_type] = score

    if not scores:
        return ContentType.UNKNOWN, 0.0

    # 返回最高分类型
    best_type = max(scores, key=scores.get)
    best_score = scores[best_type]

    # 计算置信度 (归一化)
    confidence = best_score / sum(scores.values()) if sum(scores.values()) > 0 else 0.0
    # 提高置信度阈值
    if best_score >= 2:
        confidence = 0.8
    elif best_score == 1:
        confidence = 0.5

    return best_type, confidence


# ============================================================
# 切入角度提炼
# ============================================================

def extractAngles(note: dict) -> List[Angle]:
    """
    提取切入角度

    基于 title, tags, textFeatures 分析
    """
    title = note.get("title_clean", "")
    content = note.get("content_clean", "") or note.get("content_raw", "")
    tags = note.get("tags", [])
    text = f"{title} {content} {' '.join(tags)}"

    angles = []

    for angle_name, keywords in ANGLE_KEYWORDS.items():
        match_count = 0
        for keyword in keywords:
            if keyword in text:
                match_count += 1

        if match_count > 0:
            confidence = min(match_count / len(keywords), 1.0)
            angles.append(Angle(
                name=angle_name,
                description=f"基于关键词匹配: {keywords[:2]}",
                confidence=confidence
            ))

    # 按置信度排序，取前3个
    angles.sort(key=lambda x: x.confidence, reverse=True)
    return angles[:3]


# ============================================================
# 正文结构识别
# ============================================================

def extractStructure(note: dict) -> NoteStructure:
    """
    识别正文结构

    分析段落分布，识别常见结构模式
    """
    paragraphs = note.get("paragraphs", [])
    content = note.get("content_clean", "") or note.get("content_raw", "")

    if not paragraphs:
        return NoteStructure(type="未知", sections=[])

    # 检测结构类型
    structure_type = "未知"
    sections = []

    # 教程类: 通常有步骤/数字
    step_pattern = r"^\d+[.、]|^步骤[：:]|^第[一二三四五六七八九十]+[步部分]"
    tutorial_count = sum(1 for p in paragraphs if re.search(step_pattern, p))
    if tutorial_count >= 2:
        structure_type = "教程步骤式"
        sections = ["引入", "步骤1", "步骤2", "总结"]

    # 清单类: 列表形式
    list_pattern = r"^\d+[.、]|^必[备入]|^Top|^单品"
    list_count = sum(1 for p in paragraphs if re.search(list_pattern, p))
    if list_count >= 3:
        structure_type = "清单罗列式"
        sections = ["清单项1", "清单项2", "清单项3"]

    # 对比类: 有对比/区别
    if "对比" in content or "区别" in content or "vs" in content.lower():
        structure_type = "对比式"
        sections = ["A优点", "B优点", "总结"]

    # 故事类: 有变化/前后/打卡
    if "变化" in content or "前后" in content or "打卡" in content:
        structure_type = "故事经历式"
        sections = ["背景", "过程", "结果"]

    # 问答类: 有问号
    question_count = sum(1 for p in paragraphs if "?" in p or "？" in p)
    if question_count >= 1:
        structure_type = "问答式"
        sections = ["问题", "回答"]

    # 检测段落类型
    section_types = []
    for i, p in enumerate(paragraphs[:5]):  # 只看前5段
        p_type = "正文"
        # 开头通常是引入
        if i == 0:
            if any(k in p[:10] for k in ["今天", "分享", "教", "说", "聊聊"]):
                p_type = "引入"
        # 中间可能是步骤或清单
        elif i < len(paragraphs) - 1:
            if re.match(r"^\d+", p):
                p_type = "清单项"
            elif re.match(r"^步骤|^第", p):
                p_type = "步骤项"
        # 结尾通常是总结
        elif i >= len(paragraphs) - 2:
            if any(k in p[:10] for k in ["总结", "最后", "总之", " Tips", "小技巧"]):
                p_type = "总结"

        section_types.append(p_type)

    # 如果没有识别出结构，使用默认
    if structure_type == "未知":
        structure_type = "总分式"
        sections = ["引入", "展开", "总结"]

    return NoteStructure(
        type=structure_type,
        sections=section_types
    )


# ============================================================
# 痛点抽取
# ============================================================

def extractPainPoints(note: dict) -> List[PainPointInfo]:
    """
    抽取痛点

    基于关键词匹配和上下文分析
    """
    title = note.get("title_clean", "")
    content = note.get("content_clean", "") or note.get("content_raw", "")
    paragraphs = note.get("paragraphs", [])

    # 合并文本
    text = f"{title} {content}"
    sentences = content.split("。") + content.split("！") + content.split("？")

    pain_points = []
    seen = set()

    for sentence in sentences:
        sentence = sentence.strip()
        if len(sentence) < 5 or len(sentence) > 100:
            continue

        for keyword in PAIN_POINT_KEYWORDS:
            if keyword in sentence:
                # 避免重复
                key = sentence[:20]
                if key not in seen:
                    seen.add(key)
                    pain_points.append(PainPointInfo(
                        text=sentence[:50],
                        keywords=[keyword]
                    ))
                break

    # 去重并限制数量
    pain_points = pain_points[:5]
    return pain_points


# ============================================================
# 卖点抽取
# ============================================================

def extractSellingPoints(note: dict) -> List[SellingPointInfo]:
    """
    抽取卖点

    基于关键词匹配和上下文分析
    """
    title = note.get("title_clean", "")
    content = note.get("content_clean", "") or note.get("content_raw", "")
    paragraphs = note.get("paragraphs", [])

    # 合并文本
    text = f"{title} {content}"
    sentences = content.split("。") + content.split("！") + content.split("？")

    selling_points = []
    seen = set()

    for sentence in sentences:
        sentence = sentence.strip()
        if len(sentence) < 5 or len(sentence) > 100:
            continue

        for keyword in SELLING_POINT_KEYWORDS:
            if keyword in sentence:
                # 避免重复
                key = sentence[:20]
                if key not in seen:
                    seen.add(key)
                    selling_points.append(SellingPointInfo(
                        text=sentence[:50],
                        keywords=[keyword]
                    ))
                break

    # 去重并限制数量
    selling_points = selling_points[:5]
    return selling_points


# ============================================================
# 钩子句抽取
# ============================================================

def extractHookSentences(note: dict) -> List[HookSentence]:
    """
    抽取钩子句

    位置: 开头和结尾
    类型: 悬念/数字/情感共鸣
    """
    paragraphs = note.get("paragraphs", [])
    content = note.get("content_clean", "") or note.get("content_raw", "")
    title = note.get("title_clean", "")

    hooks = []

    # 开头钩子 (第1-2段)
    for i, p in enumerate(paragraphs[:2]):
        p = p.strip()
        if len(p) < 5:
            continue

        hook_type = "其他"
        if any(k in p for k in ["？", "?", "想知道", "想知道吗"]):
            hook_type = "悬念"
        elif any(c.isdigit() for c in p):
            hook_type = "数字"
        elif any(k in p for k in ["太", "超", "巨", "绝"]):
            hook_type = "情感"

        hooks.append(HookSentence(
            text=p[:50],
            position=i,
            type=hook_type
        ))

    # 结尾钩子
    if len(paragraphs) > 2:
        last_p = paragraphs[-1].strip()
        if len(last_p) >= 5:
            hooks.append(HookSentence(
                text=last_p[:50],
                position=len(paragraphs) - 1,
                type="引导"
            ))

    return hooks[:5]


# ============================================================
# 推荐句抽取
# ============================================================

def extractRecommendationSentences(note: dict) -> List[RecommendationSentence]:
    """
    抽取推荐句

    识别推荐强度: strong/medium/weak
    """
    paragraphs = note.get("paragraphs", [])
    content = note.get("content_clean", "") or note.get("content_raw", "")
    tags = note.get("tags", [])

    # 合并文本
    text = content + " ".join(tags)
    sentences = text.split("。")

    recommendations = []

    # 推荐关键词
    strong_keywords = ["必入", "必买", "无限回购", "一生推", "封神", "yyds", "巨推荐"]
    medium_keywords = ["推荐", "可以入", "值得", "不错", "挺好"]
    weak_keywords = ["喜欢", "还行", "感觉"]

    for i, sentence in enumerate(sentences):
        sentence = sentence.strip()
        if len(sentence) < 5 or len(sentence) > 100:
            continue

        strength = ""
        if any(k in sentence for k in strong_keywords):
            strength = "strong"
        elif any(k in sentence for k in medium_keywords):
            strength = "medium"
        elif any(k in sentence for k in weak_keywords):
            strength = "weak"

        if strength:
            recommendations.append(RecommendationSentence(
                text=sentence[:50],
                position=i,
                strength=strength
            ))

    return recommendations[:5]


# ============================================================
# 摘要生成
# ============================================================

def generateSummary(note: dict, analysis: dict = None) -> str:
    """
    生成摘要

    基于分析结果生成结构化摘要
    """
    title = note.get("title_clean", "")
    content_type = ""
    angles = []
    pain_points = []
    selling_points = []

    if analysis:
        content_type = analysis.get("content_type", "")
        angles = analysis.get("angles", [])
        pain_points = analysis.get("pain_points", [])
        selling_points = analysis.get("selling_points", [])

    # 构建摘要
    parts = []

    if title:
        parts.append(f"《{title[:20]}》")

    if content_type:
        parts.append(f"是一篇{content_type}内容")

    if angles:
        angle_names = [a.name for a in angles[:2]]
        parts.append(f"针对{'_'.join(filter(None, angle_names))}人群")

    if pain_points:
        first_pp = pain_points[0].text if hasattr(pain_points[0], 'text') else ""
        if first_pp:
            parts.append(f"解决{first_pp[:15]}等痛点")

    if selling_points:
        first_sp = selling_points[0].text if hasattr(selling_points[0], 'text') else ""
        if first_sp:
            parts.append(f"特点是{first_sp[:15]}")

    summary = "，".join(parts)
    return summary if summary else "内容分析中"


# ============================================================
# 主入口: 分析笔记
# ============================================================

def analyzeNote(note: dict) -> AnalysisResult:
    """
    分析笔记主入口

    接收 cleaner 输出的 cleanedNote，返回分析结果
    """
    # 检查输入
    note_id = note.get("note_id", "")

    if not note_id:
        return AnalysisResult(
            note_id=note_id,
            is_valid=False,
            issues=["缺失 note_id"]
        )

    # 1. 内容类型识别
    content_type, confidence = analyzeContentType(note)

    # 2. 切入角度提炼
    angles = extractAngles(note)

    # 3. 正文结构识别
    structure = extractStructure(note)

    # 4. 痛点抽取
    pain_points = extractPainPoints(note)

    # 5. 卖点抽取
    selling_points = extractSellingPoints(note)

    # 6. 钩子句抽取
    hook_sentences = extractHookSentences(note)

    # 7. 推荐句抽取
    recommendation_sentences = extractRecommendationSentences(note)

    # 8. 生成摘要
    analysis_dict = {
        "content_type": content_type,
        "angles": angles,
        "pain_points": pain_points,
        "selling_points": selling_points,
    }
    summary = generateSummary(note, analysis_dict)

    # 构建结果
    result = AnalysisResult(
        note_id=note_id,

        # 内容分析
        content_type=content_type,
        content_type_confidence=confidence,

        # 角度
        angles=angles,

        # 结构
        structure=structure,

        # 痛点
        pain_points=pain_points,

        # 卖点
        selling_points=selling_points,

        # 钩子句
        hook_sentences=hook_sentences,

        # 推荐句
        recommendation_sentences=recommendation_sentences,

        # 摘要
        summary=summary,

        # 状态
        is_valid=True,
    )

    # 添加警告
    if not content_type or content_type == ContentType.UNKNOWN:
        result.warnings.append("未能识别内容类型")

    if len(angles) == 0:
        result.warnings.append("未能提取切入角度")

    return result


# ============================================================
# 批量分析
# ============================================================

def analyzeNotes(notes: List[dict]) -> List[AnalysisResult]:
    """批量分析笔记"""
    return [analyzeNote(note) for note in notes]


# ============================================================
# 测试
# ============================================================

if __name__ == "__main__":
    # 测试数据
    test_notes = [
        {
            "note_id": "test001",
            "title_clean": "油皮必入！夏日持妆神器分享",
            "content_clean": "今天分享一个油皮亲测的持妆技巧！步骤一：用控油妆前乳。步骤二：粉底液少量多次。步骤三：定妆喷雾+散粉。真的不脱妆！无限回购！",
            "content_raw": "今天分享一个油皮亲测的持妆技巧！步骤一：用控油妆前乳。步骤二：粉底液少量多次。步骤三：定妆喷雾+散粉。真的不脱妆！无限回购！",
            "paragraphs": ["今天分享一个油皮亲测的持妆技巧！", "步骤一：用控油妆前乳。", "步骤二：粉底液少量多次。", "步骤三：定妆喷雾+散粉。", "真的不脱妆！", "无限回购！"],
            "tags": ["#油皮", "#持妆", "#教程"],
            "stats": {"likes": 1000, "comments": 50},
        },
        {
            "note_id": "test002",
            "title_clean": "5款粉底液红黑榜测评",
            "content_clean": "测评了5款热门粉底液！A款：遮瑕好但干。B款：持久但妆感重。C款：轻薄但脱妆快。D款：性价比高。E款：难用不推荐。",
            "content_raw": "测评了5款热门粉底液！A款：遮瑕好但干。B款：持久但妆感重。C款：轻薄但脱妆快。D款：性价比高。E款：难用不推荐。",
            "paragraphs": ["测评了5款热门粉底液！", "A款：遮瑕好但干。", "B款：持久但妆感重。", "C款：轻薄但脱妆快。", "D款：性价比高。", "E款：难用不推荐。"],
            "tags": ["#测评", "#粉底液"],
            "stats": {"likes": 500, "comments": 100},
        },
    ]

    print("Analysis Module Test")
    print("=" * 60)

    for note in test_notes:
        result = analyzeNote(note)
        print(f"\nnote_id: {result.note_id}")
        print(f"  content_type: {result.content_type} ({result.content_type_confidence})")
        print(f"  angles: {[a.name for a in result.angles]}")
        print(f"  structure: {result.structure.type}")
        print(f"  pain_points: {len(result.pain_points)}")
        print(f"  selling_points: {len(result.selling_points)}")
        print(f"  hooks: {len(result.hook_sentences)}")
        print(f"  recommendations: {len(result.recommendation_sentences)}")
        print(f"  summary: {result.summary[:50]}...")