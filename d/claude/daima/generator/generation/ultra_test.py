# Generation v2.2 Ultra测试

import sys, os
sys.path.insert(0, "D:/claude/xhs-auto/modules")

from generation_v2 import generateContentV2


# 测试30条
TEST_SAMPLES = [{"note_id": f"v{i:03d}", "title_clean": f"标题{i}", "content_raw": f"内容{i}", "paragraphs": [f"段{i}"], "tags": ["#tag"]} for i in range(30)]


def main():
    print("=" * 60)
    print("Ultra v2.2 Test - 30 Samples")
    print("=" * 60)

    results = [generateContentV2(s, {"content_type": "教程", "angles": [], "pain_points": [], "selling_points": []}) for s in TEST_SAMPLES]

    # 标题
    titles = []
    for r in results:
        titles.extend(r.final_titles[:5])

    p4 = [t[:4] for t in titles]
    p4_rate = 1 - len(set(p4))/len(p4)
    print(f"\nTitle Prefix4: {p4_rate*100:.1f}%")

    p2 = [t[:2] for t in titles]
    p2_rate = 1 - len(set(p2))/len(p2)
    print(f"Title Prefix2: {p2_rate*100:.1f}%")

    # 首句
    hooks = []
    for r in results:
        hooks.extend(r.final_hooks[:2])

    h6 = [h[:6] for h in hooks]
    h_rate = 1 - len(set(h6))/len(h6)
    print(f"\nHook: {h_rate*100:.1f}%")

    # 结构
    struct_match = sum(1 for r in results if any(x in r.selected_structure for x in ["教程", "清单", "对比", "避坑"]))
    print(f"\nStructure: {struct_match/len(results)*100:.1f}%")

    # 图片
    packs = []
    for r in results:
        for img in r.image_plan:
            packs.append(img.get("template_pack", "") if isinstance(img, dict) else "")
    pack_rate = 1 - len(set(packs))/len(packs)
    print(f"Image Pack: {pack_rate*100:.1f}%")

    # 分数
    avg = sum(r.generation_score for r in results)/len(results)
    print(f"\nScore: {avg:.2f}")

    print("\n" + "=" * 60)
    print("Target Check")
    print("=" * 60)
    checks = [
        ("Title P4 < 8%", p4_rate < 0.08),
        ("Hook < 10%", h_rate < 0.1),
        ("Structure > 90%", struct_match/len(results) > 0.9),
        ("Image < 10%", pack_rate < 0.1),
    ]
    for name, ok in checks:
        print(f"{'OK' if ok else 'FAIL'} - {name}")


if __name__ == "__main__":
    main()