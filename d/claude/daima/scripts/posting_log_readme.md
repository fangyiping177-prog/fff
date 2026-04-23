# 发帖记录自动化说明

## 以后发帖要复制哪个 prompt

复制 `D:\claude\xhs-auto\scripts\publish_obsidian_with_log_prompt.txt` 里的完整指令发给 Claude Code。

---

## 自动记录会写到哪个文件

`D:\claude\xhs-auto\content\posting_log.txt`

每次发布后会自动追加一条记录。

---

## 如何查看历史发帖记录

打开 `D:\claude\xhs-auto\content\posting_log.txt` 即可查看所有历史发帖记录。

---

## 日志格式

```
====================
日期：2026-04-19
主题：夏天油皮底妆
角度：踩坑分享
标题：油皮夏天脱妆的元凶找到了｜不是粉底的锅
图片：D:\claude\xhs-auto\assets\images\test1.jpg
可见范围：仅自己可见
是否发布成功：成功
链接/备注：已发布
================================
```

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   ├── post_request.txt        # 每次修改这里
│   └── posting_log.txt         # 历史记录在这里
├── scripts\
│   ├── publish_obsidian_enhanced_prompt.txt
│   ├── publish_obsidian_with_log_prompt.txt   # 以后用这个！
│   └── posting_log_readme.md   # 本说明
└── obsidian-sync\
    └── xhs-knowledge\
        ├── 01-风格规则\
        ├── 02-选题池\
        └── 03-爆文拆解\
```