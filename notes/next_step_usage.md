# Next Step Usage Guide

## 1. Where to Put Reference Images

Put your reference images (from Xiaohongshu) here:
```
D:\claude\xhs-auto\assets\reference-covers\
```

Recommended: 3 images minimum, with filenames like:
- `ref_01.jpg`
- `ref_02.jpg`
- `ref_03.jpg`

---

## 2. How to Manually Analyze 3 Reference Images

Using template file: `notes\reference_image_breakdown_template.md`

Steps:
1. Open reference image
2. Fill in each section of the template (Subject, Action, Scene, etc.)
3. Extract 3-5 "Realistic Factors" 
4. List 5-8 "Anti-AI Keywords"

Do this for each of your 3 reference images.

---

## 3. How to Extract Realistic Factors from Breakdown

From each breakdown, extract:
- What makes it look real? (specific details)
- What keywords would recreate that in AI?

Example:
- Real factor: "slight shadow on wall from window"
- Prompt keyword: "natural window light, soft shadows"

---

## 4. How to Choose A/B/C Prompt for Testing

File: `prompts\real_cover_prompt_variants.txt`

- **Version A**: If you want safe, incremental improvement
- **Version B**: If you want maximum phone camera authenticity
- **Version C**: If you want strongest lifestyle/relatable feel

Start with Version B for most realistic results.

---

## 5. How to Continue Using generate_one_image_test.ps1

**DO NOT modify the script file directly.**

Instead:

### Option 1: Quick Test (Temporary Replace)
1. Open `generate_one_image_test.ps1`
2. Find line 55: `$prompt = "..."`
3. Replace the text inside quotes with any A/B/C prompt
4. Run: `.\generate_one_image_test.ps1`
5. Check result in `assets\generated-images\test_cover.png`
6. Repeat with different prompts until satisfied

### Option 2: Save Successful Prompts
1. Create new file: `prompts\my_successful_prompts.txt`
2. Save any prompt that produces good results
3. Reuse them later

---

## Summary

| Step | Action | Location |
|------|--------|----------|
| 1 | Put 3 ref images | `assets\reference-costs\*` |
| 2 | Analyze each | Use `notes\reference_image_breakdown_template.md` |
| 3 | Extract keywords | Note "Realistic Factors" section |
| 4 | Pick prompt | See `prompts\real_cover_prompt_variants.txt` |
| 5 | Test | Replace $prompt in `generate_one_image_test.ps1` |
| 6 | Check result | `assets\generated-images\test_cover.png` |

---

## Quick Test Flow

1. Choose a prompt from A/B/C
2. Open `generate_one_image_test.ps1`
3. Replace line 55's $prompt value
4. Run: `.\generate_one_image_test.ps1`
5. Check output image
6. Try another version if needed