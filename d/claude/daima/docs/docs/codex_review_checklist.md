# Codex Review Checklist

## 本次主线并入改动了哪些文件

### 新增文件
| 文件 | 作用 |
|------|------|
| `automation/run_mainline_production_v1.ps1` | 正式主线入口 |
| `automation/run_mainline_ab_test.js` | A/B 样稿测试脚本 |
| `automation/rewrite_angle_to_human_phrase.js` | 语义改写层 |
| `automation/angle_driven_title.js` | 标题生成器 v4 |
| `automation/angle_driven_hook.js` | 首句生成器 v3 |
| `automation/angle_driven_body.js` | 正文生成器 v3 |
| `automation/content_naturalness_check.js` | 自然度检查 |
| `AGENTS.md` | 项目上下文 |

### 修改文件
| 文件 | 修改内容 |
|------|----------|
| `automation/skills/xhs-title-skeleton.json` | 标题骨架配置 |
| `automation/skills/xhs-hook-generator.json` | Hook 配置 |

## 新增模块清单

1. **语义改写层** (`rewrite_angle_to_human_phrase.js`)
   - 输入: raw pain point
   - 输出: 5 个中间字段

2. **标题生成器** (`angle_driven_title.js`)
   - 基于 human angle 生成自然标题
   - 模板: 13 条自然叙述式

3. **首句生成器** (`angle_driven_hook.js`)
   - 基于 human angle 生成自然首句
   - 模板: 15 条人话开场

4. **正文生成器** (`angle_driven_body.js`)
   - 4 段场景讲述式正文
   - 避免模板句式

5. **自然度检查** (`content_naturalness_check.js`)
   - 业务化 lint: 模板句式、固定口头禅等

## 需要重点检查的风险点

### 1. 安全风险
- [ ] MCP 发布是否真的不会公开发布
- [ ] visibility 参数是否正确设置

### 2. 回退风险
- [ ] 旧入口是否保留
- [ ] 旧入口是否仍可运行

### 3. 文案质量风险
- [ ] 标题是否通过自然度检查
- [ ] 首句是否通过自然度检查
- [ ] 正文是否通过自然度检查
- [ ] 批次内是否有重复

### 4. 图片输出风险
- [ ] 3 张 PNG 是否正确生成
- [ ] 图片路径是否正确记录

### 5. 去重风险
- [ ] 批次内标题去重是否生效
- [ ] 批次内首句去重是否生效

## 如何运行最小验证

### 1. 生成 1 篇待发布样稿
```bash
cd automation
node test_angle_driven_content.js
```

### 2. 生成 5 篇 A/B 样稿
```bash
cd automation
node run_mainline_ab_test.js
```

### 3. 检查 images 数组
检查输出的 JSON 文件中 `images` 字段是否为 3 个路径

### 4. 检查标题/首句批次去重
运行 `run_mainline_ab_test.js`，查看批次去重结果

## 哪些输出算通过

| 检查项 | 标准 |
|--------|------|
| 标题检查 | PASS |
| 首句检查 | PASS |
| 正文检查 | PASS |
| 批次标题重复 | 0 对 |
| 批次首句重复 | 0 对 |
| images 数组 | 3 张 PNG |

## 哪些情况算回归

- [ ] 标题生成器返回 FAIL
- [ ] 首句生成器返回 FAIL
- [ ] 正文生成器返回 FAIL
- [ ] 批次内出现标题重复
- [ ] 批次内出现首句重复
- [ ] images 数组不足 3 张