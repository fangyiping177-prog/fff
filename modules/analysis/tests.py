# Analysis Module Test

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import sys
sys.path.insert(0, "D:/claude/xhs-auto/modules")

from analysis.core import analyzeNote


# ============================================================
# 20 Test Samples
# ============================================================

TEST_SAMPLES = [
    {
        "note_id": "note001",
        "title": "Oil Skin Must-Entry! Summer Makeup Tutorial",
        "title_clean": "Oil Skin Must-Entry! Summer Makeup Tutorial",
        "content_raw": "Oil skin sisters look here! Today I'll teach you a simple makeup setting technique! Step 1: Use oil-control primer. Step 2: Foundation少量多次. Step 3: Setting spray + powder. Really doesn't remove makeup! Infinite repurchase!",
        "content_clean": "Oil skin sisters look here! Today I'll teach you a simple makeup setting technique! Step 1: Use oil-control primer. Step 2: Foundation少量多次. Step 3: Setting spray + powder. Really doesn't remove makeup! Infinite repurchase!",
        "paragraphs": ["Oil skin sisters look here!", "Today I'll teach you a simple makeup setting technique!", "Step 1: Use oil-control primer.", "Step 2: Foundation少量多次.", "Step 3: Setting spray + powder.", "Really doesn't remove makeup!", "Infinite repurchase!"],
        "plain_text": "Oil skin sisters look here today I will teach you a simple makeup setting technique step 1 use oil control primer step 2 foundation step 3 setting spray powder really does not remove makeup infinite repurchase",
        "tags": ["#oilskin", "#makeup", "#tutorial"],
        "text_features": {"char_count": 80, "paragraph_count": 7, "emoji_count": 0},
    },
    {
        "note_id": "note002",
        "title": "5 Foundation Red-Black Review",
        "title_clean": "5 Foundation Red-Black Review",
        "content_raw": "Reviewed 5 popular foundations! A: Good coverage but dry. B: Long-lasting but heavy. C: Light but removes makeup fast. D: Cost-effective. E: Not recommended.",
        "content_clean": "Reviewed 5 popular foundations! A: Good coverage but dry. B: Long-lasting but heavy. C: Light but removes makeup fast. D: Cost-effective. E: Not recommended.",
        "paragraphs": ["Reviewed 5 popular foundations!", "A: Good coverage but dry.", "B: Long-lasting but heavy.", "C: Light but removes makeup fast.", "D: Cost-effective.", "E: Not recommended."],
        "plain_text": "Reviewed 5 popular foundations A good coverage but dry B long lasting but heavy C light but removes makeup fast D cost effective E not recommended",
        "tags": ["#review", "#foundation"],
        "text_features": {"char_count": 70, "paragraph_count": 6, "emoji_count": 0},
    },
    {
        "note_id": "note003",
        "title": "Infinite Repurchase Budget Items",
        "title_clean": "Infinite Repurchase Budget Items",
        "content_raw": "This is really great! Student budget must-entry! Cheap but super useful! Used for half a year, really love it!",
        "content_clean": "This is really great! Student budget must-entry! Cheap but super useful! Used for half a year, really love it!",
        "paragraphs": ["This is really great!", "Student budget must-entry!", "Cheap but super useful!", "Used for half a year, really love it!"],
        "plain_text": "This is really great student budget must entry cheap but super useful used for half a year really love it",
        "tags": ["#budget", "#gooditems"],
        "text_features": {"char_count": 40, "paragraph_count": 4, "emoji_count": 0},
    },
    {
        "note_id": "note004",
        "title": "These Online Products Should NOT Buy",
        "title_clean": "These Online Products Should NOT Buy",
        "content_raw": "、雷了！These products are really useless! Used and got allergic! Everyone should NOT buy! Waste of money!",
        "content_clean": "雷了！These products are really useless! Used and got allergic! Everyone should NOT buy! Waste of money!",
        "paragraphs": ["雷了！", "These products are really useless!", "Used and got allergic!", "Everyone should NOT buy!", "Waste of money!"],
        "plain_text": "雷了 these products are really useless used and got allergic everyone should not buy waste of money",
        "tags": ["#avoid", "#踩雷"],
        "text_features": {"char_count": 45, "paragraph_count": 5, "emoji_count": 0},
    },
    {
        "note_id": "note005",
        "title": "A醇 vs B醇 Which is Better",
        "title_clean": "A醇 vs B醇 Which is Better",
        "content_raw": "A醇: Gentle but slow effect. B醇: Fast effect but irritating. Which one to choose? Read this!",
        "content_clean": "A醇: Gentle but slow effect. B醇: Fast effect but irritating. Which one to choose? Read this!",
        "paragraphs": ["A醇: Gentle but slow effect.", "B醇: Fast effect but irritating.", "Which one to choose? Read this!"],
        "plain_text": "A醇 gentle but slow effect B醇 fast effect but irritating which one to choose read this",
        "tags": ["#comparison", "#A醇"],
        "text_features": {"char_count": 35, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note006",
        "title": "2024 Year Favorite Items List",
        "title_clean": "2024 Year Favorite Items List",
        "content_raw": "Year favorite Top10: 1. Primer 2. Foundation 3. Powder 4. Eyebrow pencil 5. Lipstick 6. Blush 7. Highlighter 8. Contour 9. Mascara 10. Perfume",
        "content_clean": "Year favorite Top10: 1. Primer 2. Foundation 3. Powder 4. Eyebrow pencil 5. Lipstick 6. Blush 7. Highlighter 8. Contour 9. Mascara 10. Perfume",
        "paragraphs": ["Year favorite Top10:", "1. Primer", "2. Foundation", "3. Powder", "4. Eyebrow pencil", "5. Lipstick"],
        "plain_text": "Year favorite Top10 primer foundation powder eyebrow pencil lipstick blush highlighter contour mascara perfume",
        "tags": ["#list", "#top10"],
        "text_features": {"char_count": 60, "paragraph_count": 6, "emoji_count": 0},
    },
    {
        "note_id": "note007",
        "title": "How to Choose Foundation for Oil Skin?",
        "title_clean": "How to Choose Foundation for Oil Skin?",
        "content_raw": "Someone asked me how to choose foundation for oil skin? I'll answer! Oil skin should choose oil-control type, foundation少量多次, must set powder!",
        "content_clean": "Someone asked me how to choose foundation for oil skin? I'll answer! Oil skin should choose oil-control type, foundation少量多次, must set powder!",
        "paragraphs": ["Someone asked me how to choose foundation for oil skin?", "I'll answer!", "Oil skin should choose oil-control type, foundation少量多次, must set powder!"],
        "plain_text": "Someone asked me how to choose foundation for oil skin I will answer oil skin should choose oil control type foundation must set powder",
        "tags": ["#question", "#oilskin"],
        "text_features": {"char_count": 50, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note008",
        "title": "My 5-Minute Morning Makeup Change",
        "title_clean": "My 5-Minute Morning Makeup Change",
        "content_raw": "Before I needed 1 hour for makeup! Now only 5 minutes! The difference is huge!",
        "content_clean": "Before I needed 1 hour for makeup! Now only 5 minutes! The difference is huge!",
        "paragraphs": ["Before I needed 1 hour for makeup!", "Now only 5 minutes!", "The difference is huge!"],
        "plain_text": "Before I needed 1 hour for makeup now only 5 minutes the difference is huge",
        "tags": ["#story", "#morning"],
        "text_features": {"char_count": 30, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note009",
        "title": "Nice Weather Today",
        "title_clean": "Nice Weather Today",
        "content_raw": "Nice weather today!",
        "content_clean": "Nice weather today!",
        "paragraphs": ["Nice weather today!"],
        "plain_text": "Nice weather today",
        "tags": [],
        "text_features": {"char_count": 10, "paragraph_count": 1, "emoji_count": 0},
    },
    {
        "note_id": "note010",
        "title": "Oil Skin Must-See for Makeup Removal",
        "title_clean": "Oil Skin Must-See for Makeup Removal",
        "content_raw": "Oil skin is really hard! Easily removes makeup, cakes, floats powder, breaks out! Solved with this method!",
        "content_clean": "Oil skin is really hard! Easily removes makeup, cakes, floats powder, breaks out! Solved with this method!",
        "paragraphs": ["Oil skin is really hard!", "Easily removes makeup, cakes, floats powder, breaks out!", "Solved with this method!"],
        "plain_text": "Oil skin is really hard easily removes makeup cakes floats powder breaks out solved with this method",
        "tags": ["#oilskin", "#removemakeup"],
        "text_features": {"char_count": 45, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note011",
        "title": "This Product is Amazing",
        "title_clean": "This Product is Amazing",
        "content_raw": "Long-lasting! Light! Skincare! Cost-effective! Really great!",
        "content_clean": "Long-lasting! Light! Skincare! Cost-effective! Really great!",
        "paragraphs": ["Long-lasting!", "Light!", "Skincare!", "Cost-effective!", "Really great!"],
        "plain_text": "Long lasting light skincare cost effective really great",
        "tags": ["#recommend"],
        "text_features": {"char_count": 30, "paragraph_count": 5, "emoji_count": 0},
    },
    {
        "note_id": "note012",
        "title": "99% People Don't Know This",
        "title_clean": "99% People Don't Know This",
        "content_raw": "99% people don't know this trick! Learn it and become 10 times prettier!",
        "content_clean": "99% people don't know this trick! Learn it and become 10 times prettier!",
        "paragraphs": ["99% people don't know this trick!", "Learn it and become 10 times prettier!"],
        "plain_text": "99 people dont know this trick learn it and become 10 times prettier",
        "tags": ["#trick"],
        "text_features": {"char_count": 30, "paragraph_count": 2, "emoji_count": 0},
    },
    {
        "note_id": "note013",
        "title": "Sensitive Skin Gentle Repair",
        "title_clean": "Sensitive Skin Gentle Repair",
        "content_raw": "Sensitive skin is really troublesome! Easily allergic, broken skin barrier! Finally fixed with this method!",
        "content_clean": "Sensitive skin is really troublesome! Easily allergic, broken skin barrier! Finally fixed with this method!",
        "paragraphs": ["Sensitive skin is really troublesome!", "Easily allergic, broken skin barrier!", "Finally fixed with this method!"],
        "plain_text": "Sensitive skin is really troublesome easily allergic broken skin barrier finally fixed with this method",
        "tags": ["#sensitiveskin", "#repair"],
        "text_features": {"char_count": 50, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note014",
        "title": "Student Budget Must-Have Items",
        "title_clean": "Student Budget Must-Have Items",
        "content_raw": "Student budget look here! These budget items are really great! Cheap and useful!",
        "content_clean": "Student budget look here! These budget items are really great! Cheap and useful!",
        "paragraphs": ["Student budget look here!", "These budget items are really great!", "Cheap and useful!"],
        "plain_text": "Student budget look here these budget items are really great cheap and useful",
        "tags": ["#student", "#budget"],
        "text_features": {"char_count": 30, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note015",
        "title": "Beginner Tutorial",
        "title_clean": "Beginner Tutorial",
        "content_raw": "New beginner look here! First time makeup, don't be afraid! Follow me step by step!",
        "content_clean": "New beginner look here! First time makeup, don't be afraid! Follow me step by step!",
        "paragraphs": ["New beginner look here!", "First time makeup, don't be afraid!", "Follow me step by step!"],
        "plain_text": "New beginner look here first time makeup dont be afraid follow me step by step",
        "tags": ["#beginner", "#tutorial"],
        "text_features": {"char_count": 35, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note016",
        "title": "Pregnancy Skincare Share",
        "title_clean": "Pregnancy Skincare Share",
        "content_raw": "During pregnancy, must pay attention! Can't use irritating products! This ingredient is safest!",
        "content_clean": "During pregnancy, must pay attention! Can't use irritating products! This ingredient is safest!",
        "paragraphs": ["During pregnancy, must pay attention!", "Can't use irritating products!", "This ingredient is safest!"],
        "plain_text": "During pregnancy must pay attention cannot use irritating products this ingredient is safest",
        "tags": ["#pregnancy", "#skincare"],
        "text_features": {"char_count": 30, "paragraph_count": 3, "emoji_count": 0},
    },
    {
        "note_id": "note017",
        "title": "Complete Skincare Steps Share",
        "title_clean": "Complete Skincare Steps Share",
        "content_raw": "Today sharing complete skincare steps! Step 1: Cleanser. Step 2: Toner. Step 3: Serum. Step 4: Eye cream. Step 5: Moisturizer. Step 6: Sunscreen. Every step is important! Can't skip! Persist and skin gets better!",
        "content_clean": "Today sharing complete skincare steps! Step 1: Cleanser. Step 2: Toner. Step 3: Serum. Step 4: Eye cream. Step 5: Moisturizer. Step 6: Sunscreen. Every step is important! Can't skip! Persist and skin gets better!",
        "paragraphs": ["Today sharing complete skincare steps!", "Step 1: Cleanser.", "Step 2: Toner.", "Step 3: Serum.", "Step 4: Eye cream.", "Step 5: Moisturizer.", "Step 6: Sunscreen.", "Every step is important!", "Can't skip!", "Persist and skin gets better!"],
        "plain_text": "Today sharing complete skincare steps step 1 cleanser step 2 toner step 3 serum step 4 eye cream step 5 moisturizer step 6 sunscreen every step is important cant skip persist and skin gets better",
        "tags": ["#skincare", "#tutorial", "#steps"],
        "text_features": {"char_count": 100, "paragraph_count": 10, "emoji_count": 0},
    },
    {
        "note_id": "note018",
        "title": "Random Post",
        "title_clean": "Random Post",
        "content_raw": "Just random, nothing special.",
        "content_clean": "Just random, nothing special.",
        "paragraphs": ["Just random, nothing special."],
        "plain_text": "Just random nothing special",
        "tags": [],
        "text_features": {"char_count": 20, "paragraph_count": 1, "emoji_count": 0},
    },
    {
        "note_id": "note019",
        "title": "Shocking!",
        "title_clean": "Shocking!",
        "content_raw": "Content is very short.",
        "content_clean": "Content is very short.",
        "paragraphs": ["Content is very short."],
        "plain_text": "Content is very short",
        "tags": [],
        "text_features": {"char_count": 8, "paragraph_count": 1, "emoji_count": 0},
    },
    {
        "note_id": "note020",
        "title": "Oil Sensitive Skin Must-Entry Skincare Foundation",
        "title_clean": "Oil Sensitive Skin Must-Entry Skincare Foundation",
        "content_raw": "Oil sensitive skin sisters look here! This foundation is amazing! Skincare ingredients, long-lasting, good coverage, cost-effective! I've repurchased 3rd bottle!",
        "content_clean": "Oil sensitive skin sisters look here! This foundation is amazing! Skincare ingredients, long-lasting, good coverage, cost-effective! I've repurchased 3rd bottle!",
        "paragraphs": ["Oil sensitive skin sisters look here!", "This foundation is amazing!", "Skincare ingredients, long-lasting, good coverage, cost-effective!", "I've repurchased 3rd bottle!"],
        "plain_text": "Oil sensitive skin sisters look here this foundation is amazing skincare ingredients long lasting good coverage cost effective I have repurchased 3rd bottle",
        "tags": ["#oilskin", "#sensitiveskin", "#skincare", "#foundation", "#recommend"],
        "text_features": {"char_count": 60, "paragraph_count": 4, "emoji_count": 0},
    },
]


def run_tests():
    print("=" * 80)
    print("Analysis Module v1 - Integration Test (20 samples)")
    print("=" * 80)

    results = []
    for note in TEST_SAMPLES:
        result = analyzeNote(note)
        results.append(result)

    # Summary Statistics
    print("\n" + "=" * 80)
    print("Summary Statistics")
    print("=" * 80)

    # Content Type Distribution
    content_types = {}
    for r in results:
        ct = r.content_type
        content_types[ct] = content_types.get(ct, 0) + 1

    print("\n[Content Type Distribution]")
    for ct, count in sorted(content_types.items(), key=lambda x: -x[1]):
        print(f"  {ct}: {count}")

    # Angle Distribution
    angle_counts = {}
    for r in results:
        for a in r.angles:
            name = a.name
            angle_counts[name] = angle_counts.get(name, 0) + 1

    print("\n[Angle Distribution]")
    for angle, count in sorted(angle_counts.items(), key=lambda x: -x[1])[:10]:
        print(f"  {angle}: {count}")

    # Structure Types
    print("\n[Structure Types]")
    structure_types = {}
    for r in results:
        st = r.structure.type
        structure_types[st] = structure_types.get(st, 0) + 1

    for st, count in sorted(structure_types.items(), key=lambda x: -x[1]):
        print(f"  {st}: {count}")

    # Success/Fail
    valid_count = sum(1 for r in results if r.is_valid)
    warning_count = sum(1 for r in results if r.warnings)
    unknown_type = sum(1 for r in results if not r.content_type or r.content_type == "Unknown")
    no_angle = sum(1 for r in results if len(r.angles) == 0)

    print(f"\n[Analysis Status]")
    print(f"  Valid: {valid_count}/{len(results)}")
    print(f"  With warnings: {warning_count}")
    print(f"  Unknown type: {unknown_type}")
    print(f"  No angles: {no_angle}")

    # Failed Cases
    print("\n[Failed Cases]")
    for r in results:
        if r.warnings:
            print(f"  {r.note_id}: {r.warnings}")

    # Detailed Results
    print("\n" + "=" * 80)
    print("Detailed Results (first 10)")
    print("=" * 80)

    for r in results[:10]:
        print(f"\n[{r.note_id}]")
        print(f"  content_type: {r.content_type} ({r.content_type_confidence})")
        print(f"  angles: {[(a.name, round(a.confidence, 2)) for a in r.angles]}")
        print(f"  structure: {r.structure.type}")
        print(f"  pain_points: {len(r.pain_points)}")
        print(f"  selling_points: {len(r.selling_points)}")
        print(f"  hook_sentences: {len(r.hook_sentences)}")
        print(f"  recommendations: {len(r.recommendation_sentences)}")
        print(f"  summary: {r.summary[:50]}...")
        if r.warnings:
            print(f"  warnings: {r.warnings}")


if __name__ == "__main__":
    run_tests()