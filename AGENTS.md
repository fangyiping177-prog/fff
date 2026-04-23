# AGENTS.md - 项目上下文

## 项目目标

自动化生成小红书内容并发布，包括：
1. 抓取热门内容数据
2. 生成吸引人的标题/首句/正文
3. 生成 3 张图片（封面 + 2 张信息卡）
4. 自动发布到小红书

## 当前主线入口

### 正式主线（V1）
- `automation/run_mainline_production_v1.ps1` - 正式量产入口

### 旧入口（保留回退）
- `automation/generate_three_images_mainline_v2.ps1` - 旧版主线

### 测试入口
- `automation/run_mainline_ab_test.js` - A/B 样稿测试
- `automation/test_angle_driven_content.js` - 文案生成验证

## 成功基线（不能乱动）

| 文件 | 作用 |
|------|------|
| `automation/parse_benchmark_post.ps1` | 解析基准帖子 |
| `automation/content_deduplication.ps1` | 内容去重 |
| `automation/render_cards_to_png.js` | 渲染信息卡为 PNG |
| `automation/skills/xhs-title-skeleton.json` | 标题骨架配置 |
| `automation/skills/xhs-hook-generator.json` | 首句 Hook 配置 |

## 禁止再修的旧脚本

- `automation/publish_3_posts.ps1` - 已废弃
- `automation/mcp_publish.js` - 已废弃
- `automation/mcp_direct_publish.js` - 已废弃
- `automation/test_skill_generation.js` - 已废弃

## 当前文案链规则

### 1. angle 提炼
- 模块: `extract_content_angle.js`
- 输入: 抓取结果 normalized json
- 输出: 3-5 个可写角度

### 2. 语义改写层
- 模块: `rewrite_angle_to_human_phrase.js`
- 输入: raw pain point
- 输出: rewritten_angle_statement, human_experience_line, scene_line, soft_conclusion

### 3. 标题生成器
- 模块: `angle_driven_title.js` (v4)
- 输入: human angle
- 输出: 自然中文标题
- 规则: 禁止 "+", "=", "亲测有效", "真的不是...是..."

### 4. 首句生成器
- 模块: `angle_driven_hook.js` (v3)
- 输入: human angle
- 输出: 自然中文首句
- 规则: 禁止 "说多了都是泪", "真的受够了" 等固定口头禅

### 5. 正文生成器
- 模块: `angle_driven_body.js` (v3)
- 输入: human angle
- 输出: 4 段场景讲述式正文

### 6. 自然度检查
- 模块: `content_naturalness_check.js` (v3)
- 检查: 模板句式、拼接感、固定口头禅、长度等

## 当前图片链规则

1. 封面图: 调用 IMAGE_API 生成真人风格图片
2. 信息卡 1: 痛点描述（PNG）
3. 信息卡 2: 解决方法步骤（PNG）
4. 输出: 3 张 PNG 到 `assets/final-post-images/{timestamp}/`

## 已知风险

1. **标题仍可能重复**: 同一批次 5 篇可能撞前缀
2. **正文偏空**: 当前正文生成偏简单，缺乏细节
3. **图片场景固定**: 封面图 prompt 仍偏固定场景
4. **去重规则不完善**: posting_log 去重仅基于标题/首句

## Codex Review 重点检查

1. **安全性**: MCP 发布是否安全（不公开发布）
2. **可回退性**: 旧入口是否保留
3. **文案质量**: 标题/首句/正文自然度
4. **图片输出**: 3 张 PNG 是否正确生成
5. **去重逻辑**: 批次内去重是否生效
