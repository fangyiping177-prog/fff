# OpenClaw 每日自动发帖工作流

## 每天执行步骤

### 1. 检查 MCP 服务是否运行

检查 `D:\claude\xhs-auto\tools\xiaohongshu-mcp\release` 里的 MCP 服务是否已启动

- 检查端口 18060 是否有监听
- 如果没有运行，执行：
  ```
  cd D:\claude\xhs-auto\tools\xiaohongshu-mcp\release
  .\xiaohongshu-mcp-windows-amd64.exe -headless=false
  ```

### 2. 进入项目目录

```
cd D:\claude\xhs-auto
```

### 3. 读取发布指令

读取 `D:\claude\xhs-auto\scripts\publish_obsidian_enhanced_prompt.txt`

### 4. 执行发布

把读取到的 prompt 发给 Claude Code 执行

### 5. 等待结果

等待发布完成，获取：
- 最终采用的标题
- 采用的角度
- 最终的5个标签

### 6. 记录日志

把执行时间、任务结果、成功/失败状态写入：
```
D:\claude\xhs-auto\logs\openclaw_daily.log
```

---

## 涉及的文件

```
D:\claude\xhs-auto\
├── automation\
│   ├── openclaw_daily_workflow.md     # 本工作流说明
│   ├── openclaw_daily_prompt.txt      # 给 OpenClaw 的指令
│   ├── start_mcp.ps1                  # 启动 MCP 服务
│   └── write_daily_log.ps1            # 写日志脚本
├── scripts\
│   └── publish_obsidian_enhanced_prompt.txt  # 实际发布指令
├── logs\
│   └── openclaw_daily.log             # 执行日志
└── tools\
    └── xiaohongshu-mcp\
        └── release\
            └── xiaohongshu-mcp-windows-amd64.exe
```

---

## 日志格式

```
[2026-04-19 10:00:00] 任务开始
[2026-04-19 10:00:01] MCP 服务检查：已运行
[2026-04-19 10:00:02] 读取 post_request.txt：主题=xxx
[2026-04-19 10:00:05] 生成文案完成
[2026-04-19 10:00:10] 发布成功
[2026-04-19 10:00:10] 最终标题：xxx
[2026-04-19 10:00:10] 最终标签：xxx,xxx,xxx,xxx,xxx
[2026-04-19 10:00:10] 任务完成：成功
```