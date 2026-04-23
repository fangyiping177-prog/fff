# 小红书发布操作说明

## 快速开始

### 1. 修改主题

打开 `content\topic.txt`，将文件内容改为你想写的主题（如：职场通勤防晒、租房好物分享、减脂家常菜等）

### 2. 准备图片

将图片放入 `assets\images\` 目录，记住文件名

### 3. 让 Claude 执行

复制下方的指令模板发给 Claude Code 即可

---

## Claude Code 指令模板

```
请帮我完成以下任务：

1. 读取 D:\claude\xhs-auto\content\topic.txt 获取主题
2. 读取 D:\claude\xhs-auto\prompts\xhs_system.md 获取内容风格要求
3. 根据主题生成小红书图文笔记（包括1个标题、1篇正文、5个标签）
4. 调用 xiaohongshu-mcp 的 publish_content 工具发布
   - images: D:\claude\xhs-auto\assets\images\【你的图片文件名】
   - visibility: 仅自己可见
   - is_original: false
5. 返回发布结果

```

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   └── topic.txt          # 主题文件，修改这里
├── prompts\
│   └── xhs_system.md      # 风格定义，不需要改
├── scripts\
│   └── run_once.md        # 本说明文件
└── assets\
    └── images\            # 图片放这里
```