# Three Images Test - Quick Guide

## What are the 3 images?

1. **test_cover.png** - AI生成的封面图
   - 用 APIMart 生成
   - 真实感、生活感风格

2. **test_card_01.md** - 痛点信息卡
   - 为什么会脱妆/浮粉
   - 4个痛点要点

3. **test_card_02.md** - 方法信息卡
   - 4个解决步骤
   - 实用技巧

---

## Output Directory

所有文件保存在：
```
D:\claude\xhs-auto\assets\final-post-images\
```

---

## Run Command

```powershell
cd D:\claude\xhs-auto\automation
.\generate_three_images_test.ps1
```

---

## Note

- 目前 cover 是 AI 图，card 01 和 card 02 是 markdown 文案
- 后续可以把 markdown 转成图片