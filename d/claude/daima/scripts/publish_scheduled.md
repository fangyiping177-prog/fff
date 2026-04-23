# 定时自动发布操作说明

## 快速开始

### 1. 修改发布需求

打开 `content\post_request.txt`，修改以下内容：

```
主题：夏天油皮底妆
角度：踩坑分享
目标人群：油皮上班族女生
场景：早高峰通勤 + 办公室空调房 + 下午脱妆
图片路径：D:\claude\xhs-auto\assets\images\test1.jpg
可见范围：仅自己可见
发布时间：明天上午10点
```

### 2. 让 Claude 执行

复制下方指令发给 Claude Code：

---

## Claude Code 指令模板

```
请帮我完成以下任务：

1. 读取 D:\claude\xhs-auto\content\post_request.txt 获取本次发布需求
   - 提取：主题、角度、目标人群、场景、图片路径、可见范围、发布时间
2. 读取 D:\claude\xhs-auto\drafts\ 目录下已有草稿，了解历史内容
3. 读取 D:\claude\xhs-auto\prompts\xhs_nonrepeat_system.md 获取防重复规则
4. 按防重复规则生成小红书文案：
   - 输出3个不同标题
   - 输出2个不同大纲
   - 最终采用1篇正文
   - 生成5个标签（至少3个全新）
5. 将"发布时间"转换为 ISO8601 格式：
   - 例如："明天上午10点" → "2026-04-20T10:00:00+08:00"
   - 今天是 2026-04-19，请正确计算日期
6. 调用 xiaohongshu-mcp 的 publish_content 工具发布
   - 使用转换后的 ISO8601 格式时间作为 schedule_at 参数
   - 图片路径：从 post_request.txt 读取
   - visibility：从 post_request.txt 读取
   - is_original: false
7. 发布完成后，告诉我：
   - 最终采用的标题
   - 最终的5个标签
   - 定时发布时间（转换后的 ISO8601 格式）
```

---

## 时间转换参考

| 输入 | 输出 |
|------|------|
| 明天上午10点 | 2026-04-20T10:00:00+08:00 |
| 今天下午3点 | 2026-04-19T15:00:00+08:00 |
| 后天晚上8点 | 2026-04-21T20:00:00+08:00 |
| 下周一上午9点 | 2026-04-20T09:00:00+08:00 |

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   ├── post_request.txt          # 修改主题、时间等
├── prompts\
│   └── xhs_nonrepeat_system.md   # 防重复规则
├── drafts\                       # 历史草稿
├── scripts\
│   ├── publish_scheduled.md      # 本说明文件
│   └── publish_scheduled_prompt.txt  # 直接复制的指令
└── assets\
    └── images\
```