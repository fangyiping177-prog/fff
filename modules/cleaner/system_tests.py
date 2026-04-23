# Cleaner 系统测试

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
from schema import NoteStats


# ============================================================
# 测试1: 自带样本测试 (10条)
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
            "https://example.com/a.jpg",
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
        "content": "Emoji test content here.\n\n#emoji #test",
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
# 测试2: 边界脏样本测试 (15条)
# ============================================================

EDGE_CASE_NOTES = [
    # 1. 全表情正文
    {
        "note_id": "edge_001",
        "title": "All emojis",
        "content": "[EMOJI][EMOJI][EMOJI][EMOJI][EMOJI]",
        "likes": 100,
    },
    # 2. 超多空格/换行
    {
        "note_id": "edge_002",
        "title": "Multi spaces/newlines",
        "content": "a   b\n\n\n\n\nc\n\n\n\n\nd\n\n\n\n\ne",
        "likes": 10,
    },
    # 3. HTML 标签
    {
        "note_id": "edge_003",
        "title": "HTML tags",
        "content": "Hello <b>world</b> and <a href='#'>link</a>\n<div>test</div>",
        "likes": 10,
    },
    # 4. 展开全文
    {
        "note_id": "edge_004",
        "title": "Full text marker",
        "content": "Click to expand: 全文 Click to expand\n\nReal content here.",
        "likes": 10,
    },
    # 5. 编辑于
    {
        "note_id": "edge_005",
        "title": "Edit by",
        "content": "Some content\n\n编辑于 2024年5月20日 15:30",
        "likes": 10,
    },
    # 6. IP属地
    {
        "note_id": "edge_006",
        "title": "IP location",
        "content": "Content here\nIP属地: 北京",
        "likes": 10,
    },
    # 7. 重复段落
    {
        "note_id": "edge_007",
        "title": "Repeated paragraphs",
        "content": "Same content\nSame content\nSame content\nSame content\nSame content",
        "likes": 10,
    },
    # 8. 数字格式 1.2万
    {
        "note_id": "edge_008",
        "title": "Number format 1.2万",
        "content": "Content",
        "likes": "1.2万",
        "comments": "3.4w",
        "collects": "12k",
        "shares": "--",
    },
    # 9. 数字格式 --
    {
        "note_id": "edge_009",
        "title": "Number format --",
        "content": "Content",
        "likes": "--",
        "comments": "null",
        "collects": "",
    },
    # 10. 时间格式 - 昨天
    {
        "note_id": "edge_010",
        "title": "Time - yesterday",
        "content": "Content",
        "publish_time": "昨天",
    },
    # 11. 时间格式 - 3天前
    {
        "note_id": "edge_011",
        "title": "Time - 3 days ago",
        "content": "Content",
        "publish_time": "3天前",
    },
    # 12. 时间格式 - 刚刚
    {
        "note_id": "edge_012",
        "title": "Time - just now",
        "content": "Content",
        "publish_time": "刚刚",
    },
    # 13. 时间格式 - 04-20
    {
        "note_id": "edge_013",
        "title": "Time - 04-20",
        "content": "Content",
        "publish_time": "04-20",
    },
    # 14. 时间格式 - 2026/04/20
    {
        "note_id": "edge_014",
        "title": "Time - 2026/04/20",
        "content": "Content",
        "publish_time": "2026/04/20",
    },
    # 15. 手机号/微信号
    {
        "note_id": "edge_015",
        "title": "Contact info",
        "content": "Call me: 13812345678\nWeChat: abc123def",
        "likes": 10,
    },
    # 16. 重复图片
    {
        "note_id": "edge_016",
        "title": "Duplicate images",
        "content": "Content",
        "images": [
            "https://example.com/1.jpg",
            "https://example.com/2.jpg",
            "https://example.com/1.jpg",
            "https://example.com/1.jpg",
        ],
    },
    # 17. 无效图片
    {
        "note_id": "edge_017",
        "title": "Invalid images",
        "content": "Content",
        "images": [
            "",
            "not-url",
            "http://",
            None,
            "https://valid.com/img.jpg",
        ],
    },
]


def run_sample_tests():
    """运行自带样本测试"""
    print("=" * 100)
    print("Test 1: Built-in Samples (10 tests)")
    print("=" * 100)

    results = []
    for i, raw in enumerate(SAMPLE_NOTES, 1):
        cleaned = cleanNote(raw)
        results.append({
            "index": i,
            "note_id": cleaned.note_id,
            "title_before": raw.get("title", ""),
            "title_after": cleaned.title_clean,
            "len_before": len(raw.get("content", "")),
            "len_after": len(cleaned.content_clean),
            "paragraphs": len(cleaned.paragraphs),
            "issues": cleaned.clean_result.issues,
            "warnings": cleaned.clean_result.warnings,
            "usable": cleaned.is_usable_for_analysis,
        })

    # 输出表格
    header = f"{'ID':<6}{'noteId':<22}{'titleBefore':<20}{'titleAfter':<20}{'lenB':<6}{'lenA':<6}{'para':<6}{'usable'}"
    print(header)
    print("-" * 100)
    for r in results:
        tb = r["title_before"][:18] if r["title_before"] else "-"
        ta = r["title_after"][:18] if r["title_after"] else "-"
        print(f"{r['index']:<6}{r['note_id']:<22}{tb:<20}{ta:<20}{r['len_before']:<6}{r['len_after']:<6}{r['paragraphs']:<6}{r['usable']}")

    # 统计
    usable = sum(1 for r in results if r["usable"])
    print(f"\nTotal: {len(results)}, Usable: {usable}, Not usable: {len(results)-usable}")

    return results


def run_edge_tests():
    """运行边界脏样本测试"""
    print("\n" + "=" * 100)
    print("Test 2: Edge Cases (17 tests)")
    print("=" * 100)

    results = []
    for i, raw in enumerate(EDGE_CASE_NOTES, 1):
        cleaned = cleanNote(raw)
        results.append({
            "index": i,
            "note_id": cleaned.note_id,
            "len_before": len(raw.get("content", "")),
            "len_after": len(cleaned.content_clean),
            "paragraphs": len(cleaned.paragraphs),
            "likes": cleaned.stats.likes,
            "issues": cleaned.clean_result.issues,
            "warnings": cleaned.clean_result.warnings,
            "usable": cleaned.is_usable_for_analysis,
        })

    # 输出表格
    header = f"{'ID':<6}{'noteId':<22}{'lenB':<6}{'lenA':<6}{'para':<6}{'likes':<8}{'usable'}"
    print(header)
    print("-" * 100)
    for r in results:
        print(f"{r['index']:<6}{r['note_id']:<22}{r['len_before']:<6}{r['len_after']:<6}{r['paragraphs']:<6}{r['likes']!s:<8}{r['usable']}")

    # 统计
    usable = sum(1 for r in results if r["usable"])
    print(f"\nTotal: {len(results)}, Usable: {usable}, Not usable: {len(results)-usable}")

    return results


def analyze_field_conversion():
    """分析字段转换"""
    print("\n" + "=" * 100)
    print("Test 3: Field Conversion Analysis")
    print("=" * 100)

    test_cases = [
        # 数字格式
        ("likes", "1.2万", 12000),
        ("likes", "3.4w", 34000),
        ("likes", "12k", None),  # 未支持
        ("likes", "1,234", 1234),
        ("likes", "--", None),
        ("likes", "", None),
        ("likes", None, None),
        ("likes", 0, 0),
    ]

    from core import parseNumber

    print(f"\n{'Field':<10}{'Input':<15}{'Output':<10}{'Expected':<10}{'Match'}")
    print("-" * 60)
    for field, input_val, expected in test_cases:
        output = parseNumber(input_val)
        match = "OK" if output == expected else "FAIL"
        print(f"{field:<10}{str(input_val):<15}{str(output):<10}{str(expected):<10}{match}")


def analyze_time_conversion():
    """分析时间转换"""
    print("\n" + "=" * 100)
    print("Test 4: Time Conversion Analysis")
    print("=" * 100)

    test_cases = [
        "2024-05-20T10:30:00",
        "2024-05-20 10:30:00",
        "2024-05-20",
        "2024/05/20",
        "05-20",
        "昨天",
        "1小时前",
        "3天前",
        "刚刚",
        "2026/04/20",
    ]

    from core import normalizePublishTime

    print(f"\n{'Input':<25}{'Output':<30}")
    print("-" * 60)
    for tc in test_cases:
        result = normalizePublishTime(tc)
        output_str = str(result)[:28] if result else "None"
        print(f"{tc:<25}{output_str}")


def analyze_text_cleaning():
    """分析文本清洗"""
    print("\n" + "=" * 100)
    print("Test 5: Text Cleaning Analysis")
    print("=" * 100)

    test_cases = [
        ("Zero-width", "a\u200bb"),
        ("Multi space", "a   b"),
        ("Multi newline", "a\n\n\n\nb"),
        ("HTML tag", "a<b>c</b>d"),
        ("Full text", "全文\ncontent"),
        ("Edit by", "编辑于 2024-05-20"),
        ("IP", "IP属地: 北京"),
    ]

    print(f"\n{'Type':<15}{'Before':<20}{'After':<20}")
    print("-" * 60)
    for tc_type, text in test_cases:
        cleaned = cleanText(text)
        before = text[:18] if len(text) <= 18 else text[:15] + "..."
        after = cleaned[:18] if len(cleaned) <= 18 else cleaned[:15] + "..."
        print(f"{tc_type:<15}{before:<20}{after:<20}")


def analyze_tags():
    """��析��签清洗"""
    print("\n" + "=" * 100)
    print("Test 6: Tags Cleaning Analysis")
    print("=" * 100)

    test_cases = [
        ["#tag1", "#tag2", "#tag1"],
        ["#", ""],
        ["tag", None],
        ["abc", "#abc"],
    ]

    print(f"\n{'Input':<40}{'Output'}")
    print("-" * 60)
    for tags in test_cases:
        cleaned = cleanTags(tags)
        print(f"{str(tags):<40}{cleaned}")


def main():
    """主入口"""
    # 运行所有测试
    sample_results = run_sample_tests()
    edge_results = run_edge_tests()

    # 字段分析
    analyze_field_conversion()
    analyze_time_conversion()
    analyze_text_cleaning()
    analyze_tags()

    # 汇总
    print("\n" + "=" * 100)
    print("SUMMARY")
    print("=" * 100)

    total = len(sample_results) + len(edge_results)
    all_results = sample_results + edge_results
    usable = sum(1 for r in all_results if r["usable"])

    all_issues = []
    all_warnings = []
    for r in all_results:
        all_issues.extend(r["issues"])
        all_warnings.extend(r["warnings"])

    print(f"\nTotal samples: {total}")
    print(f"Total usable: {usable} ({usable/total*100:.1f}%)")
    print(f"Total not usable: {total-usable} ({(total-usable)/total*100:.1f}%)")
    print(f"Unique issues: {len(all_issues)}")
    print(f"Unique warnings: {len(all_warnings)}")


if __name__ == "__main__":
    main()