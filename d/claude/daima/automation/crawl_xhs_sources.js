/**
 * 知识库抓取层 - Crawl Layer
 * 负责从各数据源抓取原始数据
 *
 * 职责：
 * - 搜索关键词
 * - 抓取热点标题
 * - 抓评论痛点
 * - 抓对标笔记
 * - 抓图片数量/角色/开头hook/正文结构
 *
 * 数据来源（优先级）：
 * 1. 真实 MCP 抓取 (real_crawl: 1)
 * 2. 复用已有 raw 文件 (reused_raw: 1)
 * 3. Mock 数据 fallback (is_mock: 1)
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

// 解析命令行参数
const args = process.argv.slice(2);
let keyword = '';
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--keyword' || args[i] === '-keyword') {
        keyword = args[i + 1];
    }
}
if (!keyword) {
    keyword = args[0] || '夏天油皮底妆';
}

// MCP 配置
const MCP_CONFIG = {
    url: 'http://localhost:18060/mcp',
    tools: {
        search_feeds: 'search_feeds',
        get_feed_detail: 'get_feed_detail',
        list_feeds: 'list_feeds'
    },
    // 速率控制参数（默认 B 档）
    // A: 4000/6000 (保守), B: 2500/4000 (默认), C: 1500/2500 (快)
    requestIntervalMs: 2500,
    detailIntervalMs: 4000,
    maxRetries: 2,
    maxConcurrency: 1,
    // 样本限制
    searchLimit: 5,
    detailLimit: 3
};

// 配置 - 固定输出目录
const CONFIG = {
    rawDir: path.join(__dirname, 'knowledge-output', 'raw'),
    normalizedDir: path.join(__dirname, 'knowledge-output', 'normalized'),
    logsDir: path.join(__dirname, 'knowledge-output', 'logs'),
    knowledgeBaseDir: path.join(__dirname, '..', 'obsidian-sync', 'xhs-knowledge')
};

// MCP 请求间隔（默认 B 档）
const REQUEST_INTERVAL_MS = 2500;
const DETAIL_INTERVAL_MS = 4000;

// 确保目录存在
[CONFIG.rawDir, CONFIG.normalizedDir, CONFIG.logsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

/**
 * 工具函数：获取规范化的时间戳
 */
function getTimestamp() {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

/**
 * 工具函数：获取日期级时间戳（用于去重）
 */
function getDateTimestamp() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * 工具函数：sanitize 文件名
 */
function sanitizeFilename(name) {
    return name.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, '_');
}

/**
 * 统一数据来源字段，保证 0 值不会被吞掉
 * @param {Object} dataSource
 * @returns {Object}
 */
function normalizeDataSource(dataSource = {}) {
    return {
        real_crawl: Number(dataSource.real_crawl ?? 0),
        reused_raw: Number(dataSource.reused_raw ?? 0),
        is_mock: Number(dataSource.is_mock ?? 1),
        mock_note: dataSource.mock_note || ''
    };
}

/**
 * 关键词主题分类函数（与 normalize 层保持一致）
 * @param {string} kw - 关键词
 * @returns {Object} { topic_category, keyword_group }
 */
function classifyKeyword(kw) {
    const topicRules = {
        '底妆': ['底妆', '妆前', '妆效', '妆面', '粉底', '粉底液', '气垫', 'BB霜', 'CC霜', '隔离', '妆前乳'],
        '遮瑕': ['遮瑕', '遮痘', '遮斑', '遮黑眼圈', '遮瑕膏', '遮瑕液'],
        '持妆': ['持妆', '持久', '不脱妆', '不脱妆', '防水', '防汗', '全天'],
        '油皮': ['油皮', '大油皮', '油肌肤', '油性皮肤'],
        '混油皮': ['混油', '混油皮', '混合皮', '混合肌肤'],
        '干皮': ['干皮', '干肌肤', '干性皮肤', '沙漠皮'],
        '瑕疵皮': ['瑕疵', '瑕疵皮', '痘痘肌', '痘肌', '毛孔', '粗毛孔'],
        '油痘肌': ['油痘', '油痘肌', '痘痘肌', '痘肌', '青春痘'],
        '敏感肌': ['敏感', '敏感肌', '过敏', '红血丝'],
        '定妆': ['定妆', '散粉', '蜜粉', '粉饼', '定妆喷雾', '烘焙'],
        '高光': ['高光', '提亮', '立体'],
        '腮红': ['腮红', '晒红', '元气的'],
        '修容': ['修容', '阴影', '立体'],
        '眉妆': ['眉', '眉毛', '眉笔', '眉粉', '眉膏', '植眉'],
        '眼妆': ['眼', '眼影', '眼线', '睫毛', '眼妆'],
        '唇妆': ['唇', '口红', '唇釉', '唇膏', '唇彩', '口红'],
    };

    const groupRules = {
        '油皮粉底液': ['油皮粉底', '粉底液推荐', '粉底液测评', '油皮粉底液'],
        '夏天持妆': ['夏天', '夏季', '高温', '出汗', '暴汗', '持妆'],
        '油痘肌遮瑕': ['油痘', '油痘肌', '痘痘肌', '痘肌遮瑕'],
        '混油皮底妆': ['混油', '混油皮', '混合皮'],
        '新手底妆': ['新手', '第一次', '入门', '小白'],
        '平价底妆': ['平价', '性价比', '学生', '贫民', '便宜'],
        '大牌底妆': ['大牌', '奢侈品', 'YSL', 'Armani', 'Dior', 'CHANEL'],
    };

    let topicCategory = '其他';
    let keywordGroup = kw;

    // 1. 先匹配 topic_category
    for (const [topic, keywords] of Object.entries(topicRules)) {
        if (keywords.some(keyword => kw.includes(keyword))) {
            topicCategory = topic;
            break;
        }
    }

    // 2. 再匹配 keyword_group
    for (const [group, keywords] of Object.entries(groupRules)) {
        if (keywords.some(keyword => kw.includes(keyword))) {
            keywordGroup = group;
            break;
        }
    }

    // 如果没有匹配到 group，使用前两个有意义的词作为 group
    if (keywordGroup === kw) {
        keywordGroup = kw.slice(0, 6);
        if (kw.length > 6) {
            keywordGroup += '...';
        }
    }

    return { topic_category: topicCategory, keyword_group: keywordGroup };
}

/**
 * 尝试通过 MCP HTTP API 调用真实抓取
 * @param {string} kw - 关键词
 * @returns {Object} 抓取结果或 null
 */
async function tryMCPCrawl(kw) {
    const MCP_URL = 'http://localhost:18060/mcp';

    // 状态标记
    const dataSourceStatus = {
        real_crawl: 0,
        reused_raw: 0,
        is_mock: 0,
        mock_note: ""
    };

    let sessionId = null;

    try {
        // 步骤 1: 发送 initialize 请求建立 session
        const initRequest = {
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: {
                    name: 'xhs-crawler',
                    version: '1.0.0'
                }
            }
        };

        const initResponse = await fetch(MCP_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json, text/event-stream'
            },
            body: JSON.stringify(initRequest)
        });

        if (!initResponse.ok) {
            throw new Error(`Initialize failed: ${initResponse.status}`);
        }

        // 从响应头获取 session ID
        sessionId = initResponse.headers.get('mcp-session-id');
        console.log(`[MCP] Session ID: ${sessionId ? '已获取' : '无'}`);

        // 读取响应体
        const initData = await initResponse.json();
        console.log('[MCP] Initialize 成功');
        console.log('[MCP] Server capabilities:', JSON.stringify(initData.result?.capabilities || {}).slice(0, 500));

        // 步骤 2: 获取工具列表
        const listToolsRequest = {
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list'
        };

        const toolsHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream'
        };
        if (sessionId) {
            toolsHeaders['mcp-session-id'] = sessionId;
        }

        const toolsResponse = await fetch(MCP_URL, {
            method: 'POST',
            headers: toolsHeaders,
            body: JSON.stringify(listToolsRequest)
        });

        const toolsData = await toolsResponse.json();
        console.log('[MCP] 可用工具:', JSON.stringify(toolsData).slice(0, 1500));

        // 步骤 3: 先检查登录状态
        const loginCheckRequest = {
            jsonrpc: '2.0',
            id: 3,
            method: 'tools/call',
            params: {
                name: 'check_login_status',
                arguments: {}
            }
        };

        let loginHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream'
        };
        if (sessionId) {
            loginHeaders['mcp-session-id'] = sessionId;
        }

        const loginCheckResponse = await fetch(MCP_URL, {
            method: 'POST',
            headers: loginHeaders,
            body: JSON.stringify(loginCheckRequest)
        });

        const loginCheckData = await loginCheckResponse.json();
        console.log('[MCP] 登录状态:', JSON.stringify(loginCheckData).slice(0, 500));

        // 检查是否未登录
        const loginText = loginCheckData?.result?.content?.[0]?.text || '';
        const isLoggedIn = loginText.includes('✅') || loginText.includes('已登录');

        if (!isLoggedIn) {
            console.log('[MCP] ⚠️ MCP 未登录，跳过真实抓取');
            console.log('[MCP] 请通过 Claude Code MCP 插件扫码登录后再试');
            console.log('[MCP] 当前回退到复用 raw 文件或 mock');
            return null; // 返回 null 让主流程处理 fallback
        }

        // 步骤 5: 发送 tools/call 请求调用 search_feeds
        const toolRequest = {
            jsonrpc: '2.0',
            id: 4,
            method: 'tools/call',
            params: {
                name: 'search_feeds',
                arguments: {
                    keyword: kw
                }
            }
        };

        const toolHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream'
        };
        if (sessionId) {
            toolHeaders['mcp-session-id'] = sessionId;
        }

        const toolResponse = await fetch(MCP_URL, {
            method: 'POST',
            headers: toolHeaders,
            body: JSON.stringify(toolRequest)
        });

        if (!toolResponse.ok) {
            throw new Error(`Tool call failed: ${toolResponse.status}`);
        }

        const toolData = await toolResponse.json();
        console.log('[MCP] search_feeds 返回');
        console.log('[MCP] 原始返回:', JSON.stringify(toolData).slice(0, 500));

        // 解析返回结果
        let feeds = [];
        if (toolData.result && toolData.result.content) {
            const textContent = toolData.result.content.find(c => c.type === 'text');
            if (textContent) {
                try {
                    const parsed = JSON.parse(textContent.text);
                    // MCP 返回格式: { feeds: [...] }
                    feeds = parsed.feeds || parsed;
                } catch (e) {
                    console.log('[MCP] 解析返回数据失败:', e.message);
                    feeds = [];
                }
            }
        }

        if (!feeds || feeds.length === 0) {
            throw new Error('No feeds returned');
        }

        console.log(`[MCP] 获取到 ${feeds.length} 条数据`);

        // 转换为我们的数据格式
        // MCP 返回格式: { xsecToken, id, noteCard: { displayTitle, user: { nickname }, ... }, ... }
        const hot_titles = feeds.slice(0, 8).map(f => ({
            title: f.noteCard?.displayTitle || f.title || f.nickname || '未知标题',
            likes: f.noteCard?.interactInfo?.likedCount || f.likes || 0,
            collects: f.noteCard?.interactInfo?.collectedCount || f.collects || 0,
            source_url: `https://www.xiaohongshu.com/explore/${f.id}`
        }));

        const benchmark_posts = feeds.slice(0, 2).map(f => ({
            post_id: f.id,
            author: f.noteCard?.user?.nickname || f.nickname || '未知',
            title: f.noteCard?.displayTitle || f.title || '未知标题',
            likes: f.noteCard?.interactInfo?.likedCount || 0,
            collects: f.noteCard?.interactInfo?.collectedCount || 0,
            comments: f.noteCard?.interactInfo?.commentCount || 0,
            image_count: f.noteCard?.imageCount || f.image_count || 0,
            content_summary: f.noteCard?.desc || '',
            source_url: `https://www.xiaohongshu.com/explore/${f.id}`
        }));

        // ============ 获取评论详情（最小版）============
        // 只取前 detailLimit 条笔记获取评论
        const detailFeeds = feeds.slice(0, MCP_CONFIG.detailLimit);
        const comment_pain_points = [];
        let totalCommentsExtracted = 0;

        for (let i = 0; i < detailFeeds.length; i++) {
            const feed = detailFeeds[i];
            const feedId = feed.id;
            const xsecToken = feed.xsecToken || '';

            if (!feedId || !xsecToken) {
                console.log(`[MCP] 篇${i + 1} 缺少 feed_id 或 xsec_token，跳过`);
                continue;
            }

            try {
                // 延迟请求，避免触发频率限制
                await new Promise(resolve => setTimeout(resolve, DETAIL_INTERVAL_MS));

                const detailRequest = {
                    jsonrpc: '2.0',
                    id: 10 + i,
                    method: 'tools/call',
                    params: {
                        name: 'get_feed_detail',
                        arguments: {
                            feed_id: feedId,
                            xsec_token: xsecToken,
                            load_all_comments: false,
                            limit: 5
                        }
                    }
                };

                const detailResponse = await fetch(MCP_URL, {
                    method: 'POST',
                    headers: toolHeaders,
                    body: JSON.stringify(detailRequest)
                });

                const detailData = await detailResponse.json();
                console.log(`[MCP] 篇${i + 1} 评论详情返回`);

                // 解析评论
                if (detailData.result && detailData.result.content) {
                    const textContent = detailData.result.content.find(c => c.type === 'text');
                    if (textContent) {
                        try {
                            const parsed = JSON.parse(textContent.text);

                            // 检查是否返回错误
                            if (parsed.isError || parsed.error) {
                                console.log(`[MCP] 篇${i + 1} 获取失败: ${parsed.error || parsed.message || 'unknown error'}`);
                                continue;
                            }

                            // 尝试从多个可能的位置获取评论
                            // 兼容: comments, commentList, data.comments, note.comments
                            let comments = parsed.comments || parsed.commentList || [];
                            if (!Array.isArray(comments) && parsed.data?.note?.comments) {
                                comments = parsed.data.note.comments;
                            }
                            if (!Array.isArray(comments) && parsed.data?.comments) {
                                comments = parsed.data.comments;
                            }

                            // 如果还是没有，尝试从 note 对象获取
                            if (!Array.isArray(comments) && parsed.data?.note) {
                                comments = parsed.data.note.comments || parsed.data.note.commentList || [];
                            }

                            totalCommentsExtracted += comments.length;

                            // 提取前几条可用评论作为 pain_points
                            comments.slice(0, 5).forEach(c => {
                                if (c.content) {
                                    comment_pain_points.push({
                                        question: c.content.slice(0, 100), // 限制长度
                                        count: c.likedCount || 0,
                                        user: c.user?.nickname || '匿名',
                                        source_url: `https://www.xiaohongshu.com/explore/${feedId}`
                                    });
                                }
                            });
                        } catch (e) {
                            console.log(`[MCP] 篇${i + 1} 解析评论失败:`, e.message);
                        }
                    }
                }
            } catch (detailErr) {
                console.log(`[MCP] 篇${i + 1} 获取评论失败: ${detailErr.message}`);
            }
        }

        console.log(`[MCP] 共提取 ${comment_pain_points.length} 条评论痛点`);

        // 返回真实抓取结果
        dataSourceStatus.real_crawl = 1;
        return {
            hot_titles,
            benchmark_posts,
            comment_pain_points,
            total_comments_extracted: totalCommentsExtracted,
            data_source: dataSourceStatus
        };

    } catch (err) {
        console.log(`[MCP] 调用失败: ${err.message}`);
        // 详细记录失败原因
        if (err.message.includes('network') || err.message.includes('NETWORK')) {
            dataSourceStatus.mock_note = 'network error';
        } else if (err.message.includes('timeout') || err.message.includes('Timeout')) {
            dataSourceStatus.mock_note = 'timeout';
        } else if (err.message.includes('session')) {
            dataSourceStatus.mock_note = 'session error';
        } else {
            dataSourceStatus.mock_note = `MCP unavailable: ${err.message.slice(0, 50)}`;
        }
        return null;
    }
}

/**
 * 尝试复用已有 raw 文件
 * @param {string} kw - 关键词
 * @returns {Object} 复用数据或 null
 */
function tryReuseRaw(kw) {
    try {
        const rawFiles = fs.readdirSync(CONFIG.rawDir)
            .filter(f => f.endsWith('.raw.json') && f.includes(sanitizeFilename(kw)))
            .sort()
            .reverse();

        if (rawFiles.length > 0) {
            const latestFile = path.join(CONFIG.rawDir, rawFiles[0]);
            console.log(`[Crawl] 复用已有 raw 文件: ${latestFile}`);
            const data = JSON.parse(fs.readFileSync(latestFile, 'utf8'));

            const sourceStatus = normalizeDataSource(data.data_source || data);
            if (sourceStatus.is_mock === 1) {
                console.log(`[Crawl] 跳过复用 mock raw 文件: ${latestFile}`);
                return null;
            }

            const reusedStatus = normalizeDataSource({
                real_crawl: 0,
                reused_raw: 1,
                is_mock: 0
            });

            data.data_source = reusedStatus;
            data.real_crawl = reusedStatus.real_crawl;
            data.reused_raw = reusedStatus.reused_raw;
            data.is_mock = reusedStatus.is_mock;
            return data;
        }
    } catch (err) {
        console.log(`[Crawl] 复用 raw 失败: ${err.message}`);
    }
    return null;
}

/**
 * 抓取函数
 * @param {string} kw - 关键词
 * @returns {Object} 抓取结果
 */
async function crawlByKeyword(kw) {
    console.log(`[Crawl] 开始抓取关键词: ${kw}`);
    console.log(`[Crawl] 输出目录: ${CONFIG.rawDir}`);

    const timestamp = getTimestamp();
    const logFile = path.join(CONFIG.logsDir, `${sanitizeFilename(kw)}-${timestamp}.log.txt`);
    let logContent = `[${new Date().toISOString()}] [Crawl] 开始抓取 keyword=${kw}\n`;

    // ============ 数据来源优先级 ============
    // 1. 真实 MCP 抓取
    // 2. 复用已有 raw
    // 3. Mock 数据 fallback

    let rawData = null;
    let dataSourceStatus = null;

    // 尝试 1: MCP 真实抓取
    console.log('[Crawl] 尝试 MCP 真实抓取...');
    const mcpResult = await tryMCPCrawl(kw);

    if (mcpResult) {
        console.log('[Crawl] ✓ MCP 真实抓取成功');
        const dataSource = normalizeDataSource(mcpResult.data_source);
        rawData = {
            keyword: kw,
            topic: "美妆-底妆",
            angle: "油皮夏日持妆技巧",
            topic_category: classifyKeyword(kw).topic_category,
            keyword_group: classifyKeyword(kw).keyword_group,
            real_crawl: dataSource.real_crawl,
            reused_raw: dataSource.reused_raw,
            is_mock: dataSource.is_mock,
            hot_titles: mcpResult.hot_titles,
            benchmark_posts: mcpResult.benchmark_posts,
            comment_pain_points: mcpResult.comment_pain_points,
            total_comments_extracted: mcpResult.total_comments_extracted || 0,
            collected_at: new Date().toISOString(),
            crawl_timestamp: timestamp,
            data_source: dataSource
        };
    } else {
        // 尝试 2: 复用已有 raw
        console.log('[Crawl] 尝试复用已有 raw 文件...');
        const reusedData = tryReuseRaw(kw);

        if (reusedData) {
            console.log('[Crawl] ✓ 复用 raw 文件成功');
            rawData = reusedData;
        } else {
            // 尝试 3: Mock fallback
            console.log('[Crawl] 回退到 Mock 数据');
            const mockReason = dataSourceStatus?.mock_note || "MCP unavailable";
            dataSourceStatus = {
                real_crawl: 0,
                reused_raw: 0,
                is_mock: 1,
                mock_note: mockReason
            };
            const mockDataSource = normalizeDataSource(dataSourceStatus);
            console.log(`[Crawl] Mock 原因: ${mockReason}`);

            rawData = {
                // 统一字段 - 必须包含
                keyword: kw,
                topic: "美妆-底妆",
                angle: "油皮夏日持妆技巧",
                topic_category: classifyKeyword(kw).topic_category,
                keyword_group: classifyKeyword(kw).keyword_group,
                real_crawl: mockDataSource.real_crawl,
                reused_raw: mockDataSource.reused_raw,
                is_mock: mockDataSource.is_mock,
                // 原始抓取结果
                hot_titles: [
                    { title: '油皮混油夏天持妆大法', likes: 1398, collects: 1165, source_url: '' },
                    { title: '一天下来完全不脱妆', likes: 1224, collects: 919, source_url: '' },
                    { title: '我居然只用3步就得到了这样清透发亮的底妆！', likes: 5141, collects: 4672, source_url: '' },
                    { title: '圆脸~混油皮夏日清透底妆教程', likes: 1457, collects: 527, source_url: '' },
                    { title: '是不是大油皮只能选择水光肌妆效', likes: 1784, collects: 327, source_url: '' },
                    { title: '瑕疵皮暴汗两小时的底妆', likes: 800, collects: 600, source_url: '' },
                    { title: '非广自购！6只爆火国货持妆粉底油痘肌测评', likes: 2500, collects: 1800, source_url: '' },
                    { title: '油皮新手抄作业❗️夏日不脱妆化妆品', likes: 1100, collects: 890, source_url: '' },
                ],
                benchmark_posts: [
                    {
                        raw_source_id: '68a33b54000000001c030da1',
                        post_id: '68a33b54000000001c030da1',
                        author: '早点睡觉',
                        title: '油皮混油夏天持妆大法',
                        likes: 1398,
                        collects: 1165,
                        comments: 64,
                        image_count: 3,
                        opening_hook: '一天下来完全不脱妆',
                        content_summary: '妆前：不用洗面奶，用补水喷雾喷三遍，湿化妆棉擦拭\n底妆：持妆粉底液+逆着鼻翼涂+干粉扑拍匀+定妆喷雾+散粉\n彩妆：按习惯上\n最后定妆：定妆喷雾+小风扇吹干\n小tips：粉扑要常洗、出油用吸油纸、按压后再补妆',
                        source_url: 'https://www.xiaohongshu.com/explore/68a33b54000000001c030da1'
                    },
                    {
                        raw_source_id: '69aba01e000000001b01ce62',
                        post_id: '69aba01e000000001b01ce62',
                        author: '不会化妆的星星',
                        title: '我居然只用3步就得到了这样清透发亮的底妆！',
                        likes: 5141,
                        collects: 4672,
                        comments: 94,
                        image_count: 4,
                        opening_hook: '我居然只用3步就得到了这样清透发亮的底妆！',
                        content_summary: '3步获得清透发亮底妆',
                        source_url: 'https://www.xiaohongshu.com/explore/69aba01e000000001b01ce62'
                    },
                ],
                comment_pain_points: [
                    { question: '妆前是保湿喷雾好还是湿敷比较好呀', count: 15, source_url: '' },
                    { question: '为什么我每次妆前就是这样姑姑的但是还是好卡', count: 23, source_url: '' },
                    { question: '油皮用什么粉底液', count: 45, source_url: '' },
                    { question: '能坚持多久', count: 30, source_url: '' },
                    { question: '粉扑怎么选', count: 18, source_url: '' },
                    { question: '混油皮可以吗', count: 22, source_url: '' },
                    { question: 'dw和xxx哪个更适合油皮', count: 28, source_url: '' },
                    { question: '有没有平价替代', count: 35, source_url: '' },
                    { question: '鼻翼卡粉怎么办', count: 40, source_url: '' },
                    { question: '法令纹卡粉', count: 25, source_url: '' },
                ],
                // 元数据
                collected_at: new Date().toISOString(),
                crawl_timestamp: timestamp,
                data_source: mockDataSource
            };
        }
    }

    // 保存原始抓取数据
    const rawFile = path.join(CONFIG.rawDir, `${sanitizeFilename(kw)}-${timestamp}.raw.json`);
    fs.writeFileSync(rawFile, JSON.stringify(rawData, null, 2), 'utf8');

    const finalDataSource = normalizeDataSource(rawData.data_source || rawData);
    rawData.real_crawl = finalDataSource.real_crawl;
    rawData.reused_raw = finalDataSource.reused_raw;
    rawData.is_mock = finalDataSource.is_mock;

    logContent += `[${new Date().toISOString()}] [Crawl] 原始数据已保存: ${rawFile}\n`;
    logContent += `[${new Date().toISOString()}] [Crawl] 数据来源: real_crawl=${finalDataSource.real_crawl}, reused_raw=${finalDataSource.reused_raw}, is_mock=${finalDataSource.is_mock}\n`;
    fs.writeFileSync(logFile, logContent, 'utf8');

    console.log(`[Crawl] 原始数据已保存: ${rawFile}`);
    console.log(`[Crawl] 日志已保存: ${logFile}`);
    console.log(`[Crawl] 数据来源: real_crawl=${finalDataSource.real_crawl}, reused_raw=${finalDataSource.reused_raw}, is_mock=${finalDataSource.is_mock}`);

    return {
        success: true,
        keyword: kw,
        raw_file: rawFile,
        log_file: logFile,
        data: rawData,
        data_source: finalDataSource
    };
}

/**
 * 主函数
 */
async function main() {
    console.log('='.repeat(50));
    console.log('[知识库抓取层 - Crawl Layer]');
    console.log('='.repeat(50));

    const result = await crawlByKeyword(keyword);

    console.log('\n[抓取结果]');
    console.log(`- 关键词: ${result.keyword}`);
    console.log(`- 热门标题: ${result.data.hot_titles.length} 条`);
    console.log(`- 对标笔记: ${result.data.benchmark_posts.length} 篇`);
    console.log(`- 评论痛点: ${result.data.comment_pain_points.length} 条`);
    console.log(`- 原始文件: ${result.raw_file}`);
    console.log(`- 日志文件: ${result.log_file}`);
    console.log(`- 数据来源: real_crawl=${result.data_source.real_crawl}, reused_raw=${result.data_source.reused_raw}, is_mock=${result.data_source.is_mock}`);

    return result;
}

// 导出模块
module.exports = { crawlByKeyword, CONFIG, getTimestamp, getDateTimestamp, sanitizeFilename };

// 直接运行时执行
if (require.main === module) {
    main().then(result => {
        console.log('\n[Crawl] 抓取完成');
        process.exit(0);
    }).catch(err => {
        console.error('[Crawl] 抓取失败:', err);
        process.exit(1);
    });
}
