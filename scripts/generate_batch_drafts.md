# 批量生成小红书草稿

## 快速开始

### 1. 修改主题列表

打开 `content\topics.txt`，每行写一个主题（支持任意数量）

### 2. 让 Claude 生成草稿

复制下方指令发给 Claude Code：

---

## Claude Code 指令模板

```
请帮我完成以下任务：

1. 读取 D:\claude\xhs-auto\content\topics.txt 获取所有主题（每行一个）
2. 读取 D:\claude\xhs-auto\prompts\xhs_system.md 获取内容风格要求
3. 逐行为每个主题生成 1 篇小红书草稿（包括标题、正文、5个标签）
4. 每篇草稿保存为单独的 markdown 文件到 D:\claude\xhs-auto\drafts\ 目录
5. 文件名格式：YYYYMMDD_序号_主题.md（例如：20260419_01_职场通勤防晒.md）
6. 不要发布，只生成草稿文件
7. 完成后列出生成的所有草稿文件

```

---

## 草稿文件格式

每个草稿文件内容如下：

```markdown
---
title: 标题内容
tags: 标签1, 标签2, 标签3, 标签4, 标签5
---

# 正文内容

```

---

## 输出目录

```
D:\claude\xhs-auto\
├── content\
│   ├── topic.txt          # 单个主题
│   └── topics.txt         # 主题列表，修改这里
├── prompts\
│   └── xhs_system.md      # 风格定义
├── drafts\                # 草稿输出目录
│   └── 20260419_01_xxx.md
│   └── 20260419_02_xxx.md
│   └── 20260419_03_xxx.md
├── scripts\
│   ├── generate_batch_drafts.md
│   └── publish_from_draft.md
└── assets\
    └── images\
```