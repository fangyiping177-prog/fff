# 从草稿发布笔记

## 快速开始

### 1. 指定要发布的草稿

确定要发布的草稿文件名，例如：`20260419_01_职场通勤防晒.md`

### 2. 准备图片

图片放入 `assets\images\` 目录

### 3. 让 Claude 发布

复制下方指令发给 Claude Code（将方括号内容替换为实际值）：

---

## Claude Code 指令模板

```
请帮我完成以下任务：

1. 读取草稿文件 D:\claude\xhs-auto\drafts\[草稿文件名]
   - 提取标题（title）
   - 提取正文内容
   - 提取标签（tags）
2. 调用 xiaohongshu-mcp 的 publish_content 工具发布
   - title: [从草稿提取的标题]
   - content: [从草稿提取的正文]
   - tags: [从草稿提取的5个标签，格式为数组]
   - images: ["D:\\claude\\xhs-auto\\assets\\images\\[你的图片文件名]"]
   - visibility: 仅自己可见
   - is_original: false
3. 返回发布结果

```

---

## 示例

假设要发布 `20260419_01_职场通勤防晒.md`，图片是 `test1.jpg.png`：

```
请帮我完成以下任务：

1. 读取草稿文件 D:\claude\xhs-auto\drafts\20260419_01_职场通勤防晒.md
2. 提取标题、正文、标签
3. 调用 xiaohongshu-mcp 的 publish_content 工具发布
   - images: ["D:\\claude\\xhs-auto\\assets\\images\\test1.jpg.png"]
   - visibility: 仅自己可见
   - is_original: false
4. 返回发布结果
```

---

## 草稿文件格式参考

```markdown
---
title: 打工人的防晒真实记录｜春夏通勤防晒心得
tags: 职场通勤, 防晒分享, 每天涂防晒, 打工人防晒, 平价防晒
---

姐妹们！作为一个每天挤地铁的通勤党，终于把防晒这件事搞明白了...

（正文内容...）
```