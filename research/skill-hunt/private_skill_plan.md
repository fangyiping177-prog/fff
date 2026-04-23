# Private Skill Plan - 私有 Skill 计划

## 概述

基于项目内已有资源分析和外部候选筛选，建议自建 4 个私有 Skill。

---

## Skill 1: xhs-title-skeleton

### 输入
- 主题关键词（如"油皮脱妆"）
- 可选：情绪偏好（轻微/中等/强烈）

### 输出
- 随机生成的标题（1条）

### 规则来源
1. xiaohongshu_guide.md（标题的小红书风格部分）
2. 热门标题.md（10+公式）
3. xhs-title-skeleton.json（现有14条骨架）

### 禁用词（黑名单）
```
元凶居然不是, 真凶居然是, 90%人都, 一定要, 
姐妹们, 家人们, 居然是, 99%人不知道, 
必看, 干货, 不看后悔
```

### 接入主线
- Step 2：内容去重后生成标题时

---

## Skill 2: xhs-hook-generator

### 输入
- 标题
- 核心痛点/关键词

### 输出
- 随机生成的首句 hook（1条）

### 规则来源
1. xiaohongshu_guide.md（开场技巧部分）
2. 开头Hook.md（6种类型）
3. xhs-hook-generator.json（现有12条）

### 禁用词（黑名单）
```
90%的人都, 居然才知道, 后悔没早看, 必收藏, 
一定要知道, 姐妹们快来, 家人们谁懂, 震惊, 
没想到, 99%人不知道, 史上最全, 干货分享
```

### 接入主线
- Step 2：标题生成后、首句生成时

---

## Skill 3: xhs-body-rewriter

### 输入
- 标题
- Hook
- 关键点列表（3-5条）

### 输出
- 重写后的正文（3-5段落）

### 规则来源
1. xiaohongshu_guide.md（反AI中文检查清单）
2. xiaohongshu_guide.md（中文特有的节奏与停顿）
3. xiaohongshu_guide.md（中文的"微幽默"技巧）

### 核心规则
- 避免"首先...其次...最后"机械枚举
- 避免"对于...来说"翻译腔
- 每段最多1-2个四字格
- 用"我"的经历叙述，不用"问题-原因-方法"模板
- 适度使用emoji（全文5-8个）

### 接入主线
- Step 2：生成正文时

---

## Skill 4: xhs-cover-scene-randomizer

### 输入
- 季节/天气（可选）
- 场景偏好（可选）

### 输出
- 随机场景描述 + 对应 prompt 片段

### 规则来源
1. real_cover_prompt_template.txt（7维度）
2. real_cover_prompt_variants.txt（A/B/C变体）
3. reference_image_breakdown_template.md（11维度拆解）

### 场景库（内置）
```
卧室, 浴室, 阳台, 窗边, 沙发, 厨房, 
书桌, 镜子前, 衣柜, 梳妆台
```

### 每场景配置
- 3种不同角度
- 3种不同动作
- 3种不同道具组合
- 反AI关键词（5-8个）

### 接入主线
- Step 3：生成封面图 prompt 时

---

## 下一步建议

1. **先做 Skill 3（正文重写）** - 解决AI味重问题最直接
2. **同时完善 Skill 1 & 2** - 在已有骨架基础上融合热门标题库规则
3. **最后做 Skill 4** - 封面场景随机化需要更多变体配置

---

## 文件位置建议

```
automation/skills/
├── xhs-title-skeleton.json    # 完善版
├── xhs-hook-generator.json  # 完善版
├── xhs-body-rewriter.json   # 新增
└── xhs-cover-scene.json     # 新增
```