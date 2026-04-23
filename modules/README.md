# 小红书自动发布系统 - 模块索引

## 模块结构

```
modules/
├── 01_request/        # 1. 需求解析
├── 02_scraper/       # 2. 抓取模块
├── 03_knowledge/    # 3. 知识库管理
├── 04_mcp/          # 4. MCP 服务
├── 05_generator/    # 5. 文案生成
├── 06_image/        # 6. 图片生成
├── 07_publisher/    # 7. 发布与日志
├── config/           # 配置
└── main.py          # 主入口
```

## 执行顺序

| 序号 | 模块 | 功能 |
|------|------|------|
| 01 | 01_request | 解析 post_request.txt，提取关键词 |
| 02 | 02_scraper | 搜索小红书热门内容 |
| 03 | 03_knowledge | 加载/保存知识库 |
| 04 | 04_mcp | 检查 MCP 服务状态 |
| 05 | 05_generator | 生成标题、正文、标签 |
| 06 | 06_image | 生成封面图、配图 |
| 07 | 07_publisher | 调用 MCP 发布、记录日志 |

## 快速开始

```bash
# 运行完整工作流
python modules/main.py run

# 仅抓取内容
python modules/main.py scrape 油皮底妆

# 仅生成文案
python modules/main.py generate

# 仅发布
python modules/main.py publish
```

## 模块详情

### 01_request - 需求解析
- `parse.py` - 解析 post_request.txt
- `get_keywords.py` - 提取关键词

### 02_scraper - 抓取模块
- `search.py` - 搜索关键词
- `extract_titles.py` - 提取热门标题
- `extract_pain_points.py` - 提取评论痛点
- `extract_benchmark.py` - 提取对标笔记

### 03_knowledge - 知识库管理
- `knowledge.py` - 知识库加载/保存

### 04_mcp - MCP 服务
- `service.py` - MCP 服务管理

### 05_generator - 文案生成
- `generate.py` - 文案生成器

### 06_image - 图片生成
- `image.py` - 图片生成器

### 07_publisher - 发布与日志
- `logger.py` - 日志记录
- `publish.py` - 发布功能

---

> 由 Claude Code 自动生成 - 2026-04-20