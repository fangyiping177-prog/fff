# Cleaner 模块实现总结

## 1. 清洗规则清单

### 1.1 字段映射统一 (normalizeFields)
| 源字段 | 目标字段 |
|--------|----------|
| noteId, note_id, feed_id, id | note_id |
| url, link, normalized_url | url |
| title, Title, note_title | title |
| content, desc, description, Content, text | content |
| author, nickname, user_nickname, Author | author |
| user_id, userId, author_id | user_id |
| likes, likedCount, like_count | likes |
| comments, commentCount, comment_count | comments |
| collects, collectCount, collect_count | collects |
| shares, shareCount, share_count | shares |
| tags, tag_list, note_tags | tags |
| images, image_list, imageInfo | images |
| publish_time, publishTime, time, created_at | publish_time |

### 1.2 文本清洗 (cleanText)
- 零宽字符: \u200b-\u200f, \u2028-\u202f, \ufeff
- 展开全文标记: "全文", "点击展开全文"
- 编辑于: "编辑于 xxx"
- IP属地: "IP属地: xxx"
- 品牌词: "小红书", "xhs://", "@小红书"
- 打开看看: "打开看看"
- HTML标签: <xxx>
- 连续空格: 多余空格合并为一个
- 连续换行: 最多保留2个
- 空段落过滤

### 1.3 数字字段 (parseNumber)
| 输入格式 | 输出 |
|--------|------|
| 1.2万, 1.2w | 12000 |
| 3.4W | 34000 |
| 345 | 345 |
| -- | None |
| "", None | None |
| 5,678 | 5678 |

### 1.4 标签清洗 (cleanTags)
- 去重
- 去空
- 去掉开头 #

### 1.5 图片清洗 (cleanImages)
- 统一转为对象结构: {url, width, height, is_cover}
- 去重 URL
- 过滤空链接
- 过滤无效 URL
- 第一张默认为封面

### 1.6 时间标准化 (normalizePublishTime)
支持格式:
- ISO 格式: 2024-01-20T10:30:00+08:00
- 日期格式: 2024-01-20, 2024/01/20
- 相对时间: "1小时前", "昨天" (简化处理返回当前时间)

### 1.7 可分析性判断 (validateNote)
- 必填字段检查 (note_id)
- 内容长度检查 (<10字符警告)
- 段落数检查 (无段落警告)
- 统计数据检查

---

## 2. 当前覆盖到的噪音类型

| 噪音类型 | 示例 | 状态 |
|----------|------|------|
| 展开全文 | "全文\n\ncontent" | 已覆盖 |
| 编辑于 | "编辑于 2024-05-20" | 已覆盖 |
| IP属地 | "IP属地: 广东" | 已覆盖 |
| 小红书品牌词 | "小红书#标签" | 部分覆盖 |
| 打开看看 | "打开看看" | 已覆盖 |
| 零宽字符 | content\u200bcontent | 已覆盖 |
| HTML标签 | <div></div> | 已覆盖 |
| 连续空格 | "content   spaces" | 已覆盖 |
| 连续换行 | "p1\n\n\n\np2" | 已覆盖 |
| 重复emoji | "🎈🎈🎈🎈" | 部分覆盖 |
| 空段落 | "" | 已覆盖 |
| 重复图片 | same_url | 已覆盖 |
| 无效图片URL | "", "not-url" | 已覆盖 |

---

## 3. 仍需补充的边界情况

### 3.1 需要增强的功能
1. **相对时间精确计算**: "1小时前"、"昨天" 等应计算具体时间差
2. **重复emoji更智能过滤**: 只过滤连续重复，保留有意义的emoji
3. **电话号码清洗**: 检测到电话应标记或脱敏
4. **链接处理**: 保留链接还是移除应有选项

### 3.2 边界情况
1. **非常规数字格式**: "1.2 万" (有空格)、"12k"
2. **混合编码**: emoji+中文+英文混合
3. **超长内容**: 万字长文性能优化
4. **特殊符号**: 数学符号、化学式等

### 3.3 数据验证增强
1. **URL有效性检查**: 验证图片URL是否可访问
2. **作者信息完整性**: 头像、简介等
3. **评论数据**: 评论列表清洗

---

## 4. 测试结果

| 测试用例 | 结果 | 说明 |
|---------|------|------|
| 正常笔记 | ✓ 可用 | 完整数据 |
| 万级数字 | ✓ 12000 | 1.2万正确转换 |
| 空数据 | ✓ 不可用 | 正确标记 |
| 重复图片 | ✓ 去重 | 保留1张 |
| 零宽字符 | ✓ 去除 | 正常清除 |
| 纯标题 | ✓ 不可用 | 内容过短 |
| 长内容 | ✓ 可用 | 14段落正常 |
| 链接@提及 | ✓ 保留 | 特征检测 |
| emoji | ✓ 检测 | 符号统计 |
| 无效图片 | ✓ 过滤 | 只保留有效 |

---

## 5. 使用方法

```python
from modules.cleaner import cleanNote

# 清洗单条笔记
raw_note = {...}
cleaned = cleanNote(raw_note)

# 访问清洗结果
print(cleaned.note_id)
print(cleaned.title_clean)
print(cleaned.content_clean)
print(cleaned.paragraphs)
print(cleaned.stats.likes)
print(cleaned.tags)
print(cleaned.is_usable_for_analysis)
print(cleaned.clean_result.issues)
print(cleaned.clean_result.warnings)
```

模块路径: `D:\claude\xhs-auto\modules\cleaner\`