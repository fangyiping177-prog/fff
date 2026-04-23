# 小红书内容生成 Skill 研究报告

> 研究时间：2026-04-20
> 任务范围：只读研究，不改代码
> 安全限制：无第三方 skill 安装，无登录，无脚本下载

---

## 执行摘要

由于网络限制（SSRF 防护），外部搜索（Claude 官方文档、GitHub 等）均无法访问。本报告基于项目内部已有资源进行分析。

**核心发现：**
- 项目内部已有大量高质量资源（覆盖标题、Hook、正文风格、封面）
- 2 个 Skill 原型已可参考
- 建议直接整合现有资源，不依赖外部

---

## A. 值得参考的资源清单

### 内部资源（已验证可用）

| # | 名称 | 类型 | 链接 | 主要内容 | 可信度 | 安全风险 | 值得参考 |
|---|------|------|------|----------|--------|----------|----------|
| 1 | xhs_system.md | prompt | prompts/xhs_system.md | 小红书内容风格定义（真实/实用/少AI味） | 高 | 无 | YES |
| 2 | real_cover_prompt_template.txt | 模板 | prompts/real_cover_prompt_template.txt | 封面7维度构建法（主体/动作/场景/光线/镜头/真实感/风格约束） | 高 | 无 | YES |
| 3 | real_cover_prompt_variants.txt | 模板 | prompts/real_cover_prompt_variants.txt | 3种封面 prompt 变体 | 高 | 无 | YES |
| 4 | xhs_nonrepeat_system.md | prompt | prompts/xhs_nonrepeat_system.md | 防重复检测风格定义 | 高 | 无 | YES |
| 5 | xhs-title-skeleton.json | Skill原型 | automation/skills/xhs-title-skeleton.json | 14条标题骨架 | 中 | 无 | YES |
| 6 | xhs-hook-generator.json | Skill原型 | automation/skills/xhs-hook-generator.json | 12种 Hook | 中 | 无 | YES |
| 7 | final_real_cover_prompt_v1.txt | prompt | prompts/final_real_cover_prompt_v1.txt | 最终版封面 prompt | 高 | 无 | YES |
| 8 | 热门标题.md | 标题库 | obsidian-sync/ | 10+条爆款标题公式 | 高 | 无 | YES |
| 9 | 开头Hook.md | Hook库 | obsidian-sync/ | 6种 Hook 类型 | 高 | 无 | YES |

### 外部资源（无法访问）

| # | 名称 | 类型 | 链接 | 状态 | 值得参考 |
|---|------|------|------|------|----------|
| 1 | Claude Code 官方文档 | 官方 | docs.anthropic.com | ❌ 被墙 | 待确认 |
| 2 | GitHub xhs 相关仓库 | 仓库 | github.com | ❌ 被墙 | 待确认 |
| 3 | 小红书官方创作指南 | 文章 | xiaohongshu.com | ❌ 被墙 | 待确认 |

---

## B. 对当前项目最有用的前 5 个

### 1. xhs_system.md - 解决"AI味"问题

**适合解决**：正文 AI 味太重、被识别

**为什么更好**：
- 明确定义"真实/实用/像个人分享"标准
- 包含反 AI 检查清单（少套话、不过度格式化）

**可落地程度**：⭐⭐⭐⭐⭐（直接可用）

---

### 2. real_cover_prompt_template.txt - 解决封面不真实

**适合解决**：封面像 AI 生成、容易被识别

**为什么更好**：
- 7 维度结构化定义（主体/动作/场景/光线/镜头/真实感/风格约束）
- 包含"反 AI"关键词清单（not overly polished, not commercial 等）
- 经过验证的模板

**可落地程度**：⭐⭐⭐⭐⭐（直接可用）

---

### 3. xhs-title-skeleton.json - 解决标题单一

**适合解决**：标题前几个字总是一样的

**为什么更好**：
- 14 条不同标题骨架
- 可直接调用生成变体

**可落地程度**：⭐⭐⭐⭐（需整合成 Skill）

---

### 4. xhs-hook-generator.json - 解决首句单调

**适合解决**：首句 Hook 总是那么几句

**为什么更好**：
- 12 种不同 Hook 类型
- 覆盖"提问/挑战/共鸣/反转"等模式

**可落地程度**：⭐⭐⭐⭐（需整合成 Skill）

---

### 5. 热门标题.md + 开头Hook.md - 解决缺参考

**适合解决**���没有爆款参考、不知道什么是好的

**为什么更好**：
- 来自小红书热门内容整理
- 10+ 爆款标题公式

**可落地程度**：⭐⭐⭐⭐⭐（直接可用）

---

## C. 建议自建的私有 Skill

###  skill 1: xhs-title-generator

**输入**：
- 主题/关键词
- 可选：标题类型偏好

**输出**：
- 10 条不同风格标题
- 每条带 emoji

**规则来源**：xhs-title-skeleton.json + 热门标题.md

**接入主线位置**：生成环节 Step 1（标题生成）

---

### skill 2: xhs-hook-generator

**输入**：
- 主题/内容摘要

**输出**：
- 5 种不同风格首句

**规则来源**：xhs-hook-generator.json + 开头Hook.md

**接入主线位置**：生成环节 Step 2（Hook 生成）

---

### skill 3: xhs-cover-prompt-builder

**输入**：
- 主体描述（产品/人物/场景）

**输出**：
- 3 条不同风格封面 prompt

**规则来源**：real_cover_prompt_template.txt

**接入主线位置**：生成环节 Step 4（封面生成）

---

### skill 4: xhs-content-anti-ai-linter

**输入**：
- 已生成的正文草稿

**输出**：
- AI 味检测报告
- 改进建议

**规则来源**：xhs_system.md（反 AI 清单）

**接入主线位置**：生成环节 Step 5（质检）

---

## D. 下一步建议

### 立即可做（不依赖外部）

**先做 Skill 文档整理**

理由：
1. 现有资源已足够支撑至少 3 个私有 Skill
2. 外部搜索被墙，无法依赖外部
3. 整合后再做原型效率更高

### 执行顺序

1. **Day 1**：整合 xhs-title-skeleton → 私有 Skill 文档
2. **Day 2**：整合 xhs-hook-generator → 私有 Skill 文档
3. **Day 3**：编写 xhs-content-anti-ai-linter 规则
4. **Day 4-5**：最小原型测试

### 优先级排序

| Skill | 优先级 | 原因 |
|-------|--------|------|
| xhs-content-anti-ai-linter | P0 | 解决核心痛点（AI 味） |
| xhs-title-generator | P1 | 已有骨架，整理即可 |
| xhs-hook-generator | P1 | 已有 Hook，整理即可 |
| xhs-cover-prompt-builder | P2 | 模板已有，较完善 |

---

## 附录：现有资源地图

```
D:\claude\xhs-auto\
├── prompts/
│   ├── xhs_system.md                 # 核心风格定义
│   ├── xhs_nonrepeat_system.md       # 防重复风格
│   ├── real_cover_prompt_template.txt # 封面模板
│   └── real_cover_prompt_variants.txt # 封面变体
├── automation/skills/
│   ├── xhs-title-skeleton.json      # 标题骨架
│   └── xhs-hook-generator.json      # Hook 生成器
├── research/skill-hunt/
│   └── skill_candidates.md          # 历史研究
└── notes/
    └── (待写入)
```

---

*报告生成时间：2026-04-20 21:30*
*基于项目内部资源整理，无外部搜索*