# 图片方案生成操作说明

## 固定流程

### 1. 先读取知识库（5个文件）

- `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\01-风格规则\风格规则.md`
- `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\03-爆文拆解\爆文拆解.md`
- `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\05-图片策略库\封面风格\*.md`（取最新的一个）
- `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\05-图片策略库\配图结构\*.md`（取最新的一个）
- `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\05-图片策略库\视觉元素\*.md`（取最新的一个）

### 2. 再读取需求文件

- `D:\claude\xhs-auto\content\post_request.txt`（主题、人群、场景）
- `D:\claude\xhs-auto\content\image_request.txt`（图片数量、风格要求）

### 3. 读取 GPT-Image-2 提示词模板库（风格参考）

- `D:\claude\xhs-auto\prompts\image_templates\人像风格.md`
- `D:\claude\xhs-auto\prompts\image_templates\海报插画.md`
- `D:\claude\xhs-auto\prompts\image_templates\UI截图.md`

### 4. 输出图片方案

根据文案内容，输出一篇笔记对应的 5 张图方案，每张图包含：

| 字段 | 说明 |
|------|------|
| 第几张 | 1-5 |
| 用途 | 封面/过程/结果/细节等 |
| 画面内容 | 具体描述画面 |
| 主要元素 | 人、产品、场景等 |
| 是否有文字 | 是/否 |
| 适合风格 | AI生成/信息卡/模板图 |
| 为什么这样安排 | 设计理由 |

### 5. 额外输出

- 整体图片策略
- 封面图重点
- 哪几张适合 AI 生成
- 哪几张更适合做信息卡/模板图

---

## 输出文件

生成的方案保存到：`D:\claude\xhs-auto\assets\image-plans\{主题}-图片方案.md`

例如：`D:\claude\xhs-auto\assets\image-plans\夏天油皮底妆-图片方案.md`

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   ├── post_request.txt          # 主题需求
│   └── image_request.txt         # 图片需求
├── assets\
│   └── image-plans\              # 图片方案输出目录
│       └── 夏天油皮底妆-图片方案.md
├── obsidian-sync\
│   └── xhs-knowledge\
│       ├── 01-风格规则\
│       ├── 03-爆文拆解\
│       └── 05-图片策略库\
└── scripts\
    ├── generate_image_plan.md
    └── generate_image_plan_prompt.txt
```