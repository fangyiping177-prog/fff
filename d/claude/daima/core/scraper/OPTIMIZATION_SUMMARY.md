# 小红书抓取模块优化总结

> 优化日期：2026-04-21

---

## 1. 新的抓取流程图

```
┌─────────────────────────────────────────────────────────────────┐
│                        输入：URL                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    1. URL 验证                                    │
│               (检查域名是否为小红书)                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    2. 四层提取器（按优先级）                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │  Network    │→ │ Page State  │→ │    DOM      │→ │  Meta   │ │
│  │  (最高优先) │  │             │  │             │  │(最低优先)│ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────┘ │
│        │                │                │               │          │
│        └────────────────┴────────────────┴───────────────┘          │
│                           │                                       │
│                           ▼                                       │
│              每个提取器返回 PartialResult                          │
│              { source, data, score, missingFields, warnings }      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    3. 统一评分器                                   │
│         按字段完整度打分，选择分数最高的结果                        │
│         不再采用"谁先成功谁返回"的逻辑                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    4. 输出最终结果                                 │
│         ExtractionResult (统一 Schema)                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    5. 保存 Raw 证据                               │
│         outputs/raw/{noteId}/                                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. 关键改动点

### 2.1 统一输出 Schema

| 字段 | 类型 | 说明 |
|------|------|------|
| inputUrl | string | 输入的原始 URL |
| normalizedUrl | string | 归一化后的 URL |
| noteId | string | 笔记 ID |
| xsecToken | string | 访问令牌 |
| title | string | 标题 |
| content | string | 正文 |
| desc | string | 描述 |
| author | string | 作者昵称 |
| stats | object | 统计数据 {likes, comments, collects, shares} |
| tags | array | 标签列表 |
| images | array | 图片列表 |
| video | string | 视频 URL |
| publishTime | string | 发布时间 |
| sourceUsed | string | 数据来源 (network/page_state/dom/meta) |
| qualityScore | float | 质量分数 (0.0-1.0) |
| missingFields | array | 缺失字段列表 |
| rawEvidence | object | 原始证据 {html, page_state_json, network_response} |

### 2.2 四层提取器

| 优先级 | 提取器 | 数据来源 | 超时 |
|--------|--------|----------|------|
| 1 | NetworkExtractor | 网络响应 JSON | 5s |
| 2 | PageStateExtractor | 页面状态 | 5s |
| 3 | DOMExtractor | HTML DOM | 5s |
| 4 | MetaExtractor | Meta 标签 | 5s |

### 2.3 统一评分器

- 每个字段有不同权重
- 最终选择分数最高的提取结果
- 不再采用"谁先成功谁返回"

### 2.4 错误分类

| 错误代码 | 说明 |
|----------|------|
| INVALID_URL | 无效 URL |
| NAVIGATION_TIMEOUT | 导航超时 |
| NOT_NOTE_PAGE | 非笔记页面 |
| NETWORK_PAYLOAD_NOT_FOUND | 网络响应未找到 |
| PAGE_STATE_NOT_FOUND | 页面状态未找到 |
| DOM_EXTRACTION_FAILED | DOM 提取失败 |
| EMPTY_RESULT | 空结果 |
| PARTIAL_RESULT | 部分结果 |
| RATE_LIMITED | 频率限制 |
| UNKNOWN | 未知错误 |
| SUCCESS | 成功 |

### 2.5 重试与退避

- 最多重试 3 次
- 指数退避（基数 2）
- 支持 Retry-After 响应头
- 最大延迟 30 秒

### 2.6 优化等待策略

```
1. 启动网络监听
2. goto URL
3. 等待网络命中 (5s)
4. 等待页面状态 (3s)
5. 等待 DOM 出现 (2s)
6. 超时后进入下一层回退
```

---

## 3. 目录结构

```
modules/scraper/
├── __init__.py           # 模块导出
├── schema.py             # 统一 Schema 定义
├── extractors/           # 提取器
│   ├── base.py          # 基类
│   ├── network.py       # Network 提取器
│   ├── page_state.py    # Page State 提取器
│   ├── dom.py           # DOM 提取器
│   └── meta.py          # Meta 提取器
├── scorer.py            # 统一评分器
├── storage.py           # Raw 证据保存
├── retry.py             # 重试与退避
├── workflow.py          # 抓取工作流
└── tests.py             # 回归测试 (10条)
```

---

## 4. 后续还需优化的点

1. **与 MCP 服务集成**
   - 需要 MCP 服务端源码才能实现真正的 4 层提取
   - 当前本地模块只能处理已有数据

2. **评分逻辑调优**
   - 根据实际抓取效果调整字段权重
   - 添加更多测试样本

3. **浏览器控制**
   - 需要 Puppeteer/Playwright 支持
   - 实现网络监听、页面状态监听

4. **错误处理完善**
   - 添加更多具体错误码
   - 完善重试策略

5. **性能优化**
   - 并行提取
   - 缓存优化

---

## 5. 使用示例

```python
from scraper import CrawlWorkflow, CrawlConfig, CrawlContext

# 配置
config = CrawlConfig(max_retries=2, save_raw=True)
workflow = CrawlWorkflow(config)

# 上下文（由浏览器/Puppeteer 提供）
context = CrawlContext(
    url="https://www.xiaohongshu.com/explore/xxx",
    html="...",
    page_state="...",
    network_response="..."
)

# 执行抓取
result = workflow.crawl("https://...", context)

print(f"Title: {result.title}")
print(f"Score: {result.quality_score}")
print(f"Source: {result.source_used}")
print(f"Missing: {result.missing_fields}")
```

---

> 本优化基于需求文档实现，部分功能需要 MCP 服务端配合才能完全生效。
