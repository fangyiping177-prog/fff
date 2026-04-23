# Cleaner 测试模块

import json
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from core import (
    cleanNote,
    cleanText,
    cleanStats,
    cleanTags,
    cleanImages,
    normalizePublishTime,
    extractTextFeatures,
    normalizeFields,
    splitParagraphs,
    compareBeforeAfter,
)


# ============================================================
# 样本数据 (10条)
# ============================================================

SAMPLE_NOTES = [
    {
        "note_id": "6812345678901234",
        "title": "[Required] Oily Skin Summer Foundation",
        "content": "Sisters! Summer is here. Today I'll teach you a simple foundation technique!\n\nFull text\n\nSteps:\n1. Use oil-control primer\n2. Use powder puff\n3. Set with loose powder\n\nEdited 2024-05-20 10:30\n\n#oily #foundation #skincare\nIP Location: Guangdong",
        "likes": "1.2万",
        "comments": 345,
        "collects": "5600",
        "shares": 120,
        "tags": ["#oily", "#foundation", "#skincare", "#beauty"],
        "images": [
            {"url": "https://example.com/img1.jpg", "width": 1080, "height": 1440},
            {"url": "https://example.com/img2.jpg", "width": 1080, "height": 1440},
        ],
        "publish_time": "2024-05-20T10:30:00",
    },
    {
        "note_id": "6823456789012345",
        "title": "Office Worker Commute Skincare",
        "content": "Don't want to get up early? 5-minute quick makeup!\n\nFull text\n\nSteps:\n- Toner+Serum (1 min)\n- Sunscreen (1 min)\n- Eyebrows+Lipstick (2 min)\n- Setting spray (1 min)\n\nSave it!",
        "likes": "3.4w",
        "comments": "890",
        "collects": "1.2万",
        "shares": "234",
        "tags": ["#commute", "#skincare", "#office"],
        "images": ["https://example.com/img3.jpg"],
        "publish_time": "2024-05-18",
    },
    {
        "note_id": "6834567890123456",
        "title": "",
        "content": "",
        "likes": "--",
        "comments": "",
        "collects": 0,
        "shares": None,
        "tags": [],
        "images": [],
        "publish_time": "",
    },
    {
        "note_id": "6845678901234567",
        "title": "Budget-friendly items for students",
        "content": "Student sisters look here! These budget items are really great.\n\nItem 1: X brand toner\nPrice: 59 yuan\n\nItem 2: Y brand moisturizer\nPrice: 79 yuan\n\n#student #budget #skincare\nOpen->Open",
        "likes": "2.1w",
        "comments": 567,
        "collects": "9800",
        "shares": 456,
        "tags": ["#student", "#budget"],
        "images": [
            "https://example.com/a.jpg",
            "https://example.com/b.jpg",
            "https://example.com/a.jpg",  # duplicate
        ],
        "publish_time": "2024-05-15 15:20:00",
    },
    {
        "note_id": "6856789012345678",
        "title": "Test zero-width chars",
        "content": "Test content\u200b\u200c\ufeff\n\nNormal content\n\n   Extra spaces   \n\n\n\n\nConsecutive breaks",
        "likes": 100,
        "comments": 10,
        "collects": 20,
        "shares": 5,
        "tags": ["#test"],
        "images": ["https://example.com/test.jpg"],
        "publish_time": "2024-05-10",
    },
    {
        "note_id": "6867890123456789",
        "title": "Title only, no content",
        "content": "",
        "likes": 50,
        "comments": 5,
        "collects": 10,
        "shares": 2,
        "tags": ["#title"],
        "images": [],
        "publish_time": "2024-05-08",
    },
    {
        "note_id": "6878901234567890",
        "title": "Long content test",
        "content": """First paragraph content here.
Second paragraph continues.
Third paragraph more details.
Fourth paragraph analysis.
Fifth paragraph explanation.
Sixth paragraph expand.
Seventh paragraph details.
Eighth paragraph more.
Ninth paragraph content.
Tenth paragraph conclusion.

Edited in Beijing
IP Location: Shanghai
Xiaohongshu""",
        "likes": "5.6万",
        "comments": "1234",
        "collects": "2.3万",
        "shares": 890,
        "tags": ["#long", "#share"],
        "images": [
            {"url": "https://example.com/1.webp", "width": 800, "height": 1200},
            {"url": "https://example.com/2.webp", "width": 800, "height": 1200},
        ],
        "publish_time": "2024-05-01T08:00:00+08:00",
    },
    {
        "note_id": "6889012345678901",
        "title": "Test links and mentions",
        "content": "For more info click: https://example.com\nQuestion? @me\n\nFull text\n\nWeChat: 13812345678",
        "likes": 200,
        "comments": 50,
        "collects": 30,
        "shares": 10,
        "tags": ["#contact"],
        "images": [],
        "publish_time": "1 hour ago",
    },
    {
        "note_id": "6890123456789012",
        "title": "Test emojis",
        "content": "Emoji test: * * *\nThese are emoji marks\n\n#emoji #test",
        "likes": 500,
        "comments": 100,
        "collects": 80,
        "shares": 20,
        "tags": ["#emoji"],
        "images": [
            {"url": "https://example.com/emoji1.jpg"},
            {"url": "https://example.com/emoji2.jpg"},
        ],
        "publish_time": "yesterday",
    },
    {
        "note_id": "6801234567890123",
        "title": "Test invalid images",
        "content": "Normal content",
        "likes": 10,
        "comments": 2,
        "collects": 1,
        "shares": 0,
        "tags": ["#test"],
        "images": [
            "",
            "not-a-url",
            "https://example.com/good.jpg",
            None,
        ],
        "publish_time": "2024-04-20",
    },
]


# ============================================================
# 运行测试
# ============================================================

def run_tests():
    """运行10条样本测试"""
    print("=" * 80)
    print("Cleaner Module Test - 10 Samples")
    print("=" * 80)

    results = []

    for i, raw_note in enumerate(SAMPLE_NOTES, 1):
        # 清洗
        cleaned = cleanNote(raw_note)
        comparison = compareBeforeAfter(raw_note, cleaned)

        # 输出简洁信息
        print(f"\n[{i}] note_id={cleaned.note_id}")
        print(f"  title: {cleaned.title_clean[:30] if cleaned.title_clean else '(empty)'}...")
        print(f"  content chars: {cleaned.text_features.char_count}, paragraphs: {cleaned.text_features.paragraph_count}")
        print(f"  stats likes: {cleaned.stats.likes}, tags: {len(cleaned.tags)}, images: {len(cleaned.images)}")
        print(f"  usable: {cleaned.is_usable_for_analysis}")

        if comparison['issues']:
            issues_str = str(comparison['issues'])[:40]
            print(f"  issues: {issues_str}")
        if comparison['warnings']:
            warn_str = str(comparison['warnings'])[:40]
            print(f"  warnings: {warn_str}")

        results.append({
            "index": i,
            "note_id": cleaned.note_id,
            "is_usable": cleaned.is_usable_for_analysis,
            "issues": comparison['issues'],
            "warnings": comparison['warnings'],
        })

    # 汇总
    print("\n" + "=" * 80)
    print("Test Summary")
    print("=" * 80)

    total = len(results)
    usable = sum(1 for r in results if r["is_usable"])
    not_usable = total - usable

    print(f"\nTotal: {total}, Usable: {usable}, Not usable: {not_usable}")

    return results


def analyze_noise_removed():
    """分析被去除的噪音"""
    print("\n" + "=" * 80)
    print("Noise Removal Analysis")
    print("=" * 80)

    noise_cases = [
        ("Full text", "Full text\n\ncontent", "content"),
        ("Edit by", "Edited 2024-05-20", ""),
        ("IP location", "IP Location", ""),
        ("Brand word", "XiaohongShu #tag", "#tag"),
        ("Open link", "Open", ""),
        ("Zero-width", "content[ZW]content", "contentcontent"),
        ("Multi spaces", "content   spaces   ", "content  spaces  "),
        ("Multi newlines", "p1\n\n\n\np2", "p1\n\np2"),
    ]

    print(f"\n{'Type':<16}{'Before':<20}{'After':<20}")
    print("-" * 60)
    for noise_type, before, after in noise_cases:
        cleaned = cleanText(before.replace("[ZW]", "\u200b"))
        after_result = cleaned if cleaned else "(empty)"
        before_short = before.replace("[ZW]", "")[:18]
        after_short = after_result[:18] if len(after_result) <= 18 else after_result[:15] + "..."
        print(f"{noise_type:<16}{before_short:<20}{after_short:<20}")


def analyze_fields_standardized():
    """字段标准化分析"""
    print("\n" + "=" * 80)
    print("Field Standardization Analysis")
    print("=" * 80)

    test_cases = [
        ("1.2万", 12000),
        ("3.4w", 34000),
        ("345", 345),
        ("--", None),
        ("", None),
        (None, None),
        ("5,678", 5678),
    ]

    print(f"\n{'Input':<12}{'Output':<10}{'Expected':<10}")
    print("-" * 35)
    from core import parseNumber
    for input_val, expected in test_cases:
        output = parseNumber(input_val)
        status = "OK" if output == expected else "FAIL"
        print(f"{str(input_val):<12}{str(output):<10}{str(expected):<10} {status}")


def main():
    results = run_tests()
    analyze_noise_removed()
    analyze_fields_standardized()
    print("\n" + "=" * 80)
    print("Test Complete")
    print("=" * 80)


if __name__ == "__main__":
    main()