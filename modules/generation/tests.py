# Generation Module Test

import sys
import os
sys.path.insert(0, "D:/claude/xhs-auto/modules")

from cleaner.core import cleanNote
from analysis.core import analyzeNote
from generation.core import generateContent, selectAngle, selectStructure


# ============================================================
# Test Samples (20)
# ============================================================

TEST_SAMPLES = [
    {
        "note_id": "gen001",
        "title_clean": "油皮必入！夏日持妆教程",
        "content_raw": "油皮姐妹看过来！今天教你们一个超简单的持妆技巧！步骤1：用控油妆前乳。步骤2：粉底液少量多次。步骤3：定妆喷雾+散粉。真的不脱妆！无限回购！",
        "content_clean": "油皮姐妹看过来！今天教你们一个超简单的持妆技巧！步骤1：用控油妆前乳。步骤2：粉底液少量多次。步骤3：定妆喷雾+散粉。真的不脱妆！无限回购！",
        "paragraphs": ["油皮姐妹看过来！", "今天教你们一个超简单的持妆技巧！", "步骤1：用控油妆前乳。", "步骤2：粉底液少量多次。", "步骤3：定妆喷雾+散粉。", "真的不脱妆！", "无限回购！"],
        "tags": ["#油皮", "#持妆", "#教程"],
    },
    {
        "note_id": "gen002",
        "title_clean": "5款粉底液红黑榜测评",
        "content_raw": "测评了5款热门粉底液！A款：遮瑕好但干。B款：持久但妆感重。C款：轻薄但脱妆快。D款：性价比高。E款：难用不推荐。",
        "content_clean": "测评了5款热门粉底液！A款：遮瑕好但干。B款：持久但妆感重。C款：轻薄但脱妆快。D款：性价比高。E款：难用不推荐。",
        "paragraphs": ["测评了5款热门粉底液！", "A款：遮瑕好但干。", "B款：持久但妆感重。", "C款：轻薄但脱妆快。", "D款：性价比高。", "E款：难用不推荐。"],
        "tags": ["#测评", "#粉底液"],
    },
    {
        "note_id": "gen003",
        "title_clean": "无限回购的平价好物分享",
        "content_raw": "这个真的太好用了！学生党必入！便宜但是超好用！用了半年了真的爱了！",
        "content_clean": "这个真的太好用了！学生党必入！便宜但是超好用！用了半年了真的爱了！",
        "paragraphs": ["这个真的太好用了！", "学生党必入！", "便宜但是超好用！", "用了半年了真的爱了！"],
        "tags": ["#平价", "#好物"],
    },
    {
        "note_id": "gen004",
        "title_clean": "这些网红产品千万别买",
        "content_raw": "踩雷了！这些产品真的难用！用了之后就过敏了！大家千万别买！浪费钱！",
        "content_clean": "踩雷了！这些产品真的难用！用了之后就过敏了！大家千万别买！浪费钱！",
        "paragraphs": ["踩雷了！", "这些产品真的难用！", "用了之后就过敏了！", "大家千万别买！", "浪费钱！"],
        "tags": ["#避坑", "#踩雷"],
    },
    {
        "note_id": "gen005",
        "title_clean": "A醇 vs B醇 哪款更值得入",
        "content_raw": "A醇：温和但见效慢。B醇：见效快但刺激。选哪款？看这篇！",
        "content_clean": "A醇：温和但见效慢。B醇：见效快但刺激。选哪款？看这篇！",
        "paragraphs": ["A醇：温和但见效慢。", "B醇：见效快但刺激。", "选哪款？看这篇！"],
        "tags": ["#对比", "#A醇"],
    },
    # 5-20 简化版本
    {
        "note_id": "gen006",
        "title_clean": "2024年度爱用物清单",
        "content_raw": "年度爱用物Top10分享",
        "content_clean": "年度爱用物Top10分享",
        "paragraphs": ["年度爱用物Top10分享"],
        "tags": ["#清单", "#年度爱用"],
    },
    {
        "note_id": "gen007",
        "title_clean": "油皮怎么选粉底液？",
        "content_raw": "有姐妹问油皮怎么选粉底液？我来解答！",
        "content_clean": "有姐妹问油皮怎么选粉底液？我来解答！",
        "paragraphs": ["有姐妹问油皮怎么选粉底液？", "我来解答！"],
        "tags": ["#问答", "#油皮"],
    },
    {
        "note_id": "gen008",
        "title_clean": "我的早八妆5分钟变化",
        "content_raw": "以前我化妆要1小时！现在只需要5分钟！",
        "content_clean": "以前我化妆要1小时！现在只需要5分钟！",
        "paragraphs": ["以前我化妆要1小时！", "现在只需要5分钟！"],
        "tags": ["#故事", "#早八"],
    },
    {
        "note_id": "gen009",
        "title_clean": "今天天气真好",
        "content_raw": "今天天气真好呀！",
        "content_clean": "今天天气真好呀！",
        "paragraphs": ["今天天气真好呀！"],
        "tags": [],
    },
    {
        "note_id": "gen010",
        "title_clean": "油皮脱妆党必看",
        "content_raw": "油皮真的太难了！容易脱妆、斑驳、浮粉！",
        "content_clean": "油皮真的太难了！容易脱妆、斑驳、浮粉！",
        "paragraphs": ["油皮真的太难了！", "容易脱妆、斑驳、浮粉！"],
        "tags": ["#油皮", "#脱妆"],
    },
    {
        "note_id": "gen011",
        "title_clean": "这款产品真的绝了",
        "content_raw": "持久！清透！养肤！性价比高！",
        "content_clean": "持久！清透！养肤！性价比高！",
        "paragraphs": ["持久！", "清透！", "养肤！", "性价比高！"],
        "tags": ["#推荐"],
    },
    {
        "note_id": "gen012",
        "title_clean": "99%的人都不知道",
        "content_raw": "99%的人都不知道这个技巧！",
        "content_clean": "99%的人都不知道这个技巧！",
        "paragraphs": ["99%的人都不知道这个技巧！"],
        "tags": ["#技巧"],
    },
    {
        "note_id": "gen013",
        "title_clean": "敏感肌必看温和修护",
        "content_raw": "敏感肌真的伤不起！容易过敏！",
        "content_clean": "敏感肌真的伤不起！容易过敏！",
        "paragraphs": ["敏感肌真的伤不起！", "容易过敏！"],
        "tags": ["#敏感肌", "#修护"],
    },
    {
        "note_id": "gen014",
        "title_clean": "学生党必备平价好物",
        "content_raw": "学生党看过来！平价好物分享！",
        "content_clean": "学生党看过来！平价好物分享！",
        "paragraphs": ["学生党看过来！", "平价好物分享！"],
        "tags": ["#学生党", "#平价"],
    },
    {
        "note_id": "gen015",
        "title_clean": "新手入门教程",
        "content_raw": "新手小白看过来！第一次化妆不用怕！",
        "content_clean": "新手小白看过来！第一次化妆不用怕！",
        "paragraphs": ["新手小白看过来！", "第一次化妆不用怕！"],
        "tags": ["#新手", "#教程"],
    },
    {
        "note_id": "gen016",
        "title_clean": "孕期护肤分享",
        "content_raw": "孕期真的要注意！不能用刺激产品！",
        "content_clean": "孕期真的要注意！不能用刺激产品！",
        "paragraphs": ["孕期真的要注意！", "不能用刺激产品！"],
        "tags": ["#孕期", "#护肤"],
    },
    {
        "note_id": "gen017",
        "title_clean": "超全护肤步骤分享",
        "content_raw": "超全护肤步骤！洁面-爽肤水-精华-眼霜-面霜-防晒",
        "content_clean": "超全护肤步骤！洁面-爽肤水-精华-眼霜-面霜-防晒",
        "paragraphs": ["超全护肤步骤！", "洁面-爽肤水-精华-眼霜-面霜-防晒"],
        "tags": ["#护肤", "#教程", "#步骤"],
    },
    {
        "note_id": "gen018",
        "title_clean": "随便发发",
        "content_raw": "就是随便发发，没有什么特别的。",
        "content_clean": "就是随便发发，没有什么特别的。",
        "paragraphs": ["就是随便发发，没有什么特别的。"],
        "tags": [],
    },
    {
        "note_id": "gen019",
        "title_clean": "震惊！",
        "content_raw": "内容很少很短。",
        "content_clean": "内容很少很短。",
        "paragraphs": ["内容很少很短。"],
        "tags": [],
    },
    {
        "note_id": "gen020",
        "title_clean": "油皮敏感肌必入养肤粉底液",
        "content_raw": "油皮敏感肌的姐妹看过来！这个粉底液真的绝了！",
        "content_clean": "油皮敏感肌的姐妹看过来！这个粉底液真的绝了！",
        "paragraphs": ["油皮敏感肌的姐妹看过来！", "这个粉底液真的绝了！"],
        "tags": ["#油皮", "#敏感肌", "#养肤", "#粉底液", "#推荐"],
    },
]


def run_single_test():
    """单条生成测试"""
    print("=" * 80)
    print("Test 1: Single Generation (5 samples)")
    print("=" * 80)

    results = []
    for i, note in enumerate(TEST_SAMPLES[:5], 1):
        # 分析
        analysis = analyzeNote(note)
        # 生成
        result = generateContent(note, analysis.to_dict())
        results.append(result)

        print(f"\n[{i}] note_id: {result.note_id}")
        print(f"  selected_angle: {result.selected_angle}")
        print(f"  selected_structure: {result.selected_structure}")
        print(f"  titles ({len(result.titles)}):")
        for t in result.titles[:3]:
            print(f"    - {t.text[:30]}...")
        print(f"  hooks ({len(result.opening_hooks)}):")
        for h in result.opening_hooks[:2]:
            print(f"    - {h.text[:30]}...")
        print(f"  body_sections: {len(result.body_sections)}")
        print(f"  image_plan: {len(result.image_plan)}")
        print(f"  score: {result.generation_score}")


def run_batch_test():
    """批量生成测试"""
    print("\n" + "=" * 80)
    print("Test 2: Batch Generation (20 samples)")
    print("=" * 80)

    results = []
    for note in TEST_SAMPLES:
        analysis = analyzeNote(note)
        result = generateContent(note, analysis.to_dict())
        results.append(result)

    # 统计
    print(f"\nTotal: {len(results)}")
    print(f"Valid: {sum(1 for r in results if r.is_valid)}")

    # 角度分布
    angles = {}
    for r in results:
        a = r.selected_angle
        angles[a] = angles.get(a, 0) + 1

    print(f"\n[Angle Distribution]")
    for a, c in sorted(angles.items(), key=lambda x: -x[1]):
        print(f"  {a}: {c}")

    # 结构分布
    structures = {}
    for r in results:
        s = r.selected_structure
        structures[s] = structures.get(s, 0) + 1

    print(f"\n[Structure Distribution]")
    for s, c in sorted(structures.items(), key=lambda x: -x[1]):
        print(f"  {s}: {c}")

    # 标题统计
    title_types = {}
    for r in results:
        for t in r.titles:
            tt = t.type
            title_types[tt] = title_types.get(tt, 0) + 1

    print(f"\n[Title Types]")
    for t, c in sorted(title_types.items(), key=lambda x: -x[1]):
        print(f"  {t}: {c}")

    # 平均分数
    scores = [r.generation_score for r in results]
    avg_score = sum(scores) / len(scores) if scores else 0
    print(f"\n[Average Score]: {avg_score:.2f}")


def analyze_duplicates():
    """去重复分析"""
    print("\n" + "=" * 80)
    print("Test 3: Duplicate Analysis")
    print("=" * 80)

    results = []
    for note in TEST_SAMPLES:
        analysis = analyzeNote(note)
        result = generateContent(note, analysis.to_dict())
        results.append(result)

    # 1. 标题前缀重复率
    all_prefixes = []
    for r in results:
        for t in r.titles[:5]:
            all_prefixes.append(t.text[:4])

    prefix_unique = len(set(all_prefixes))
    prefix_total = len(all_prefixes)
    prefix_dup_rate = 1 - prefix_unique / prefix_total if prefix_total > 0 else 0

    print(f"\n[Title Prefix]")
    print(f"  Total prefixes: {prefix_total}")
    print(f"  Unique: {prefix_unique}")
    print(f"  Duplicate rate: {prefix_dup_rate*100:.1f}%")

    # 2. 首句重复率
    all_hooks = []
    for r in results:
        for h in r.opening_hooks[:2]:
            all_hooks.append(h.text[:8])

    hook_unique = len(set(all_hooks))
    hook_total = len(all_hooks)
    hook_dup_rate = 1 - hook_unique / hook_total if hook_total > 0 else 0

    print(f"\n[Opening Hook]")
    print(f"  Total: {hook_total}")
    print(f"  Unique: {hook_unique}")
    print(f"  Duplicate rate: {hook_dup_rate*100:.1f}%")

    # 3. 内容类型对应结构命中率
    match_count = 0
    for r in results:
        # 检查是否匹配
        ct = r.selected_structure
        if "教程" in ct or "清单" in ct or "对比" in ct or "避坑" in ct:
            match_count += 1

    match_rate = match_count / len(results) if results else 0

    print(f"\n[Structure Match Rate]")
    print(f"  Matched: {match_count}/{len(results)} ({match_rate*100:.1f}%)")

    # 4. 图片模板重复率
    all_templates = []
    for r in results:
        for img in r.image_plan:
            all_templates.append(img.template_type)

    template_unique = len(set(all_templates))
    template_total = len(all_templates)
    template_dup_rate = 1 - template_unique / template_total if template_total > 0 else 0

    print(f"\n[Image Template]")
    print(f"  Total: {template_total}")
    print(f"  Unique: {template_unique}")
    print(f"  Duplicate rate: {template_dup_rate*100:.1f}%")


def analyze_failures():
    """失败案例分析"""
    print("\n" + "=" * 80)
    print("Test 4: Failure Cases")
    print("=" * 80)

    results = []
    for note in TEST_SAMPLES:
        analysis = analyzeNote(note)
        result = generateContent(note, analysis.to_dict())
        results.append(result)

    # 失败案例
    failures = [r for r in results if not r.is_valid or r.risk_warnings]

    print(f"\nTotal failures: {len(failures)}")
    for f in failures:
        print(f"  {f.note_id}: {f.risk_warnings}")


if __name__ == "__main__":
    # 单条测试
    run_single_test()

    # 批量测试
    run_batch_test()

    # 去重复分析
    analyze_duplicates()

    # 失败案例
    analyze_failures()

    print("\n" + "=" * 80)
    print("Tests Complete")
    print("=" * 80)