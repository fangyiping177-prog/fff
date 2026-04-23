# 防重复发帖操作说明

## 快速开始

### 1. 修改发布需求

打开 `content\post_request.txt`，修改以下内容：

```
主题：职场通勤防晒
角度：踩坑分享
目标人群：油皮上班族女生
场景：早高峰通勤 + 办公室久坐 + 下午补涂
图片路径：D:\claude\xhs-auto\assets\images\test1.jpg
可见范围：仅自己可见
```

### 2. 让 Claude 执行

复制下方指令发给 Claude Code：

---

## Claude Code 指令模板

```
请帮我完成以下任务：

1. 读取 D:\claude\xhs-auto\drafts\ 目录下已有草稿，了解历史内容
2. 读取 D:\claude\xhs-auto\content\post_request.txt 获取本次发布需求
3. 读取 D:\claude\xhs-auto\prompts\xhs_nonrepeat_system.md 获取防重复规则
4. 按防重复规则生成小红书文案：
   - 输出3个不同标题
   - 输出2个不同大纲
   - 最终采用1篇正文
   - 生成5个标签（至少3个全新）
5. 调用 xiaohongshu-mcp 的 publish_content 工具发布
   - 图片路径：从 post_request.txt 读取
   - visibility：从 post_request.txt 读取
   - is_original: false
6. 发布完成后，告诉我：
   - 最终采用的标题
   - 采用的角度
   - 最终的5个标签
```

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   ├── topic.txt
│   ├── topics.txt
│   └── post_request.txt          # 修改这里换主题
├── prompts\
│   ├── xhs_system.md
│   └── xhs_nonrepeat_system.md   # 防重复规则
├── drafts\                       # 历史草稿
├── scripts\
│   ├── run_once.md
│   ├── generate_batch_drafts.md
│   ├── publish_from_draft.md
│   ├── publish_nonrepeat.md
│   └── publish_nonrepeat_prompt.txt  # 直接复制这段指令
└── assets\
    └── images\
```