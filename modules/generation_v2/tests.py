# Generation v2.1 测试 (增强版)

import sys
import os
sys.path.insert(0, "D:/claude/xhs-auto/modules")

from cleaner.core import cleanNote
from analysis.core import analyzeNote
from generation_v2 import generateContentV2


# 30条测试样本
TEST_SAMPLES = [
    {"note_id": "v2_001", "title_clean": "油皮必入！夏日持妆教程", "content_raw": "油皮姐妹看过来！持妆技巧！", "paragraphs": ["油皮姐妹！", "持妆技巧！"], "tags": ["#油皮", "#持妆"]},
    {"note_id": "v2_002", "title_clean": "5款粉底液红黑榜测评", "content_raw": "测评5款粉底液！", "paragraphs": ["测评！"], "tags": ["#测评"]},
    {"note_id": "v2_003", "title_clean": "无限回购平价好物", "content_raw": "平价好物分享！", "paragraphs": ["分享！"], "tags": ["#平价"]},
    {"note_id": "v2_004", "title_clean": "网红产品千万别买", "content_raw": "踩雷分享！", "paragraphs": ["踩雷！"], "tags": ["#避坑"]},
    {"note_id": "v2_005", "title_clean": "A醇 vs B醇 哪款值得入", "content_raw": "A醇B醇对比！", "paragraphs": ["对比！"], "tags": ["#对比"]},
] * 6


def main():
    print("=" * 80)
    print("Generation v2.1 Enhanced Test - 30 Samples")
    print("=" * 80)

    results = []
    for note in TEST_SAMPLES[:30]:
        analysis = analyzeNote(note)
        result = generateContentV2(note, analysis.to_dict())
        results.append(result)

    valid = sum(1 for r in results if r.is_valid)
    print(f"\nTotal: {len(results)}, Valid: {valid}")

    # 1. 标题前缀重复率
    all_titles = []
    for r in results:
        all_titles.extend(r.final_titles[:5])

    prefixes = [t[:4] for t in all_titles]
    prefix_unique = len(set(prefixes))
    prefix_dup = 1 - prefix_unique / len(prefixes) if prefixes else 0
    print(f"\n[Title Prefix Duplicate Rate]: {prefix_dup*100:.1f}%")

    prefixes6 = [t[:6] for t in all_titles]
    prefix6_unique = len(set(prefixes6))
    prefix6_dup = 1 - prefix6_unique / len(prefixes6) if prefixes6 else 0
    print(f"[Title Prefix6 Duplicate Rate]: {prefix6_dup*100:.1f}%")

    # 标题家族分布
    families = {}
    for r in results:
        for t in r.title_candidates:
            f = getattr(t, 'family', 'random')
            families[f] = families.get(f, 0) + 1
    print(f"\n[Title Family Distribution]")
    for f, c in sorted(families.items(), key=lambda x: -x[1]):
        print(f"  {f}: {c}")

    # 2. 首句重复率
    all_hooks = []
    for r in results:
        all_hooks.extend(r.final_hooks[:2])

    hook_prefix = [h[:8] for h in all_hooks]
    hook_unique = len(set(hook_prefix))
    hook_dup = 1 - hook_unique / len(hook_prefix) if hook_prefix else 0
    print(f"\n[Hook Duplicate Rate]: {hook_dup*100:.1f}%")

    hook_types = {}
    for r in results:
        for h in r.hook_candidates:
            ht = getattr(h, 'hook_type', 'unknown')
            hook_types[ht] = hook_types.get(ht, 0) + 1
    print(f"\n[Hook Type Distribution]")
    for ht, c in sorted(hook_types.items(), key=lambda x: -x[1]):
        print(f"  {ht}: {c}")

    # 3. 结构匹配率
    match_count = sum(1 for r in results if "教程" in r.selected_structure or "清单" in r.selected_structure or "对比" in r.selected_structure or "避坑" in r.selected_structure)
    match_rate = match_count / len(results)
    print(f"\n[Structure Match Rate]: {match_rate*100:.1f}%")

    # 4. 图片Pack分布
    image_packs = {}
    for r in results:
        for img in r.image_plan:
            pack = img.get("template_pack") if isinstance(img, dict) else ""
            image_packs[pack] = image_packs.get(pack, 0) + 1

    print(f"\n[Image Pack Distribution]")
    for pack, c in sorted(image_packs.items(), key=lambda x: -x[1]):
        print(f"  {pack}: {c}")

    # 图片模板重复率
    all_imgs = []
    for r in results:
        for img in r.image_plan:
            all_imgs.append(img.get("template_type") if isinstance(img, dict) else "")

    img_unique = len(set(all_imgs))
    img_dup = 1 - img_unique / len(all_imgs) if all_imgs else 0
    print(f"\n[Image Template Duplicate Rate]: {img_dup*100:.1f}%")

    # 5. 平均分
    scores = [r.generation_score for r in results]
    avg = sum(scores) / len(scores)
    print(f"\n[Average Score]: {avg:.2f}")

    # 汇总
    print("\n" + "=" * 80)
    print("SUMMARY - v2.1 Enhanced")
    print("=" * 80)
    print(f"标题前缀重复率: {prefix_dup*100:.1f}% (目标: <8%)")
    print(f"首句重复率: {hook_dup*100:.1f}% (目标: <10%)")
    print(f"结构匹配率: {match_rate*100:.1f}% (目标: >90%)")
    print(f"图片模板重复率: {img_dup*100:.1f}% (目标: <10%)")
    print(f"平均质量分: {avg:.2f}")

    # 达标评估
    print("\n" + "=" * 80)
    print("TARGET CHECK")
    print("=" * 80)
    checks = [
        ("标题前缀重复率 < 8%", prefix_dup * 100 < 8),
        ("首句重复率 < 10%", hook_dup * 100 < 10),
        ("结构匹配率 > 90%", match_rate * 100 > 90),
        ("图片模板重复率 < 10%", img_dup * 100 < 10),
        ("平均分 > 0.85", avg > 0.85),
    ]
    for name, passed in checks:
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"{status} - {name}")


if __name__ == "__main__":
    main()