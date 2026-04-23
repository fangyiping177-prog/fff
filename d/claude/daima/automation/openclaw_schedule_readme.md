# OpenClaw 定时发帖设置说明

## OpenClaw 需要执行什么

复制 `D:\claude\xhs-auto\automation\openclaw_daily_prompt.txt` 里的完整指令，发给 OpenClaw 执行。

---

## 如何设置每天上午 10 点自动跑

在 OpenClaw 的定时任务或调度器中设置：

1. **触发时间**：每天 10:00
2. **执行内容**：运行 `automation/openclaw_daily_prompt.txt` 中的指令
3. **工作目录**：`D:\claude\xhs-auto`

---

## 如何修改可见范围

修改 `D:\claude\xhs-auto\content\post_request.txt`：

```
可见范围：仅自己可见   # 改为"公开可见"就是公开
```

---

## 日常操作

| 操作 | 修改文件 |
|------|----------|
| 换主题 | `content\post_request.txt` 的"主题"字段 |
| 换图片 | `content\post_request.txt` 的"图片路径"字段 |
| 换可见范围 | `content\post_request.txt` 的"可见范围"字段 |

---

## 文件结构

```
D:\claude\xhs-auto\
├── automation\
│   ├── openclaw_daily_workflow.md      # 工作流说明
│   ├── openclaw_daily_prompt.txt       # OpenClaw 执行指令
│   ├── start_mcp.ps1                   # 启动 MCP
│   ├── write_daily_log.ps1             # 写日志
│   └── openclaw_schedule_readme.md     # 本说明
├── content\
│   └── post_request.txt                # 发布需求配置
├── scripts\
│   └── publish_obsidian_enhanced_prompt.txt
└── logs\
    └── openclaw_daily.log              # 执行日志
```