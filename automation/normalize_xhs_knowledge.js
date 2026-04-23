/**
 * 知识库清洗提炼层 - Normalize Layer
 * 负责把抓下来的原始结果整理成结构化数据
 *
 * 职责：
 * - 字段类型转换和校验
 * - 去重处理
 * - 结构化整理
 * - 生成 frontmatter
 * - 关键词主题分类（topic_category, keyword_group）
 *
 * 去重规则（按优先级）：
 * 1. 优先按 source_url 去重
 * 2. 如果 source_url 为空，则按 title + opening_hook 去重
 * 3. 如果还拿不到，则按 title + collected_at(日期级) 做保底
 */

const fs = require('fs');
const path = require('path');

// 解析命令行参数
const args = process.argv.slice(2);
let keyword = '';
let rawFilePath = '';
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--keyword' || args[i] === '-keyword') {
        keyword = args[i + 1];
    }
    if (args[i] === '--input' || args[i] === '-input') {
        rawFilePath = args[i + 1];
    }
}

// 配置 - 固定输出目录
const CONFIG = {
    rawDir: path.join(__dirname, 'knowledge-output', 'raw'),
    normalizedDir: path.join(__dirname, 'knowledge-output', 'normalized'),
    logsDir: path.join(__dirname, 'knowledge-output', 'logs'),
    knowledgeBaseDir: path.join(__dirname, '..', 'obsidian-sync', 'xhs-knowledge')
};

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
 * @param {Object} data
 * @returns {Object}
 */
function getDataSourceFlags(data = {}) {
    const source = data.data_source || data;
    return {
        real_crawl: Number(source.real_crawl ?? 0),
        reused_raw: Number(source.reused_raw ?? 0),
        is_mock: Number(source.is_mock ?? 1)
    };
}

/**
 * 查找指定关键词的最新阶段文件，按 mtime 排序
 * @param {string} dir
 * @param {string} suffix
 * @param {string} [kw]
 * @returns {string|null}
 */
function findLatestStageFile(dir, suffix, kw = '') {
    const keywordPrefix = kw ? sanitizeFilename(kw) : '';
    const candidates = fs.readdirSync(dir)
        .filter(file => file.endsWith(suffix))
        .filter(file => !keywordPrefix || file.includes(keywordPrefix))
        .map(file => ({
            file,
            fullPath: path.join(dir, file),
            mtimeMs: fs.statSync(path.join(dir, file)).mtimeMs
        }))
        .sort((a, b) => b.mtimeMs - a.mtimeMs);

    return candidates[0]?.fullPath || null;
}

/**
 * 关键词主题分类函数（最小规则版）
 * 根据关键词规则给出分类结果
 *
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
        // 简单处理：取关键词前6个字作为 group
        keywordGroup = kw.slice(0, 6);
        if (kw.length > 6) {
            keywordGroup += '...';
        }
    }

    return { topic_category: topicCategory, keyword_group: keywordGroup };
}

/**
 * 中间 JSON 结构定义（类型必须严格）
 * @typedef {Object} KnowledgeItem
 * @property {string} keyword - 关键词
 * @property {string} topic - 主题
 * @property {string} angle - 角度
 * @property {string} title - 标题
 * @property {string} source_type - 来源类型: benchmark_note | hot_title | pain_point
 * @property {string} source_url - 来源链接
 * @property {string} opening_hook - 开头 Hook
 * @property {string} hook_type - Hook 类型
 * @property {string[]} pain_points - 痛点数组
 * @property {number} image_count - 图片数量
 * @property {string[]} image_roles - 图片角色数组
 * @property {string[]} structure - 正文结构数组
 * @property {string[]} reusable_phrases - 可复用表达数组
 * @property {string} comments_summary - 评论摘要
 * @property {string} collected_at - 收集时间 ISO-8601
 * @property {string} [raw_source_id] - 原始来源ID
 * @property {string} [dedupe_key] - 去重键
 * @property {boolean} [is_mock] - 是否为模拟数据
 * @property {string} [notes] - 备注
 */

/**
 * 清洗标题数据
 * @param {Array} hotTitles - 原始标题数组
 * @returns {Array} 清洗后的标题数组
 */
function normalizeTitles(hotTitles, dataSource) {
    const { is_mock } = getDataSourceFlags(dataSource);
    const titlePatterns = {
        '效果承诺式': ['大法', '完全不', '绝不', '吹爆', '带妆'],
        '数字量化式': ['只用', '步', '攻略', '公式', '超详细'],
        '问题导向式': ['是不是', '怎么办', '到底', '谁懂', '谁能'],
        '身份标签式': ['新手', '学生', '油皮', '混油', '瑕疵皮'],
        '揭秘发现式': ['才是', '元凶', '找到了', '揭秘'],
        '对比反差式': ['前后', 'vs', '踩坑', '正确'],
    };

    return hotTitles.map((item, index) => {
        let hookType = '其他';
        for (const [type, keywords] of Object.entries(titlePatterns)) {
            if (keywords.some(kw => item.title.includes(kw))) {
                hookType = type;
                break;
            }
        }

        // 提取开头hook
        let openingHook = item.title;
        if (item.title.includes('！') || item.title.includes('!')) {
            openingHook = item.title.split(/[！!]/)[0];
        }

        return {
            keyword: keyword,
            topic: '',
            angle: '',
            title: String(item.title),
            source_type: 'hot_title',
            source_url: String(item.source_url || ''),
            opening_hook: String(openingHook),
            hook_type: String(hookType),
            pain_points: [],
            image_count: 0,
            image_roles: [],
            structure: [],
            reusable_phrases: [],
            comments_summary: '',
            collected_at: new Date().toISOString(),
            raw_source_id: `title_${index}`,
            dedupe_key: item.source_url || `${item.title}_${getDateTimestamp()}`,
            is_mock
        };
    });
}

/**
 * 清洗对标笔记数据
 * @param {Array} posts - 原始笔记数组
 * @returns {Array} 清洗后的笔记数组
 */
function normalizeBenchmarkPosts(posts, dataSource) {
    const { is_mock } = getDataSourceFlags(dataSource);
    return posts.map((post, index) => {
        // 推断内容结构
        let structure = 'general';
        const content = post.content_summary || '';
        if (content.includes('步骤') || content.includes('步')) structure = 'step_by_step';
        if (content.includes('问题') || content.includes('怎么办')) structure = 'problem_solution';
        if (content.includes('对比') || content.includes('vs')) structure = 'comparison';
        if (content.includes('测评') || content.includes('对比')) structure = 'review';

        // 推断图片角色
        const imageRoles = [];
        for (let i = 0; i < post.image_count; i++) {
            if (i === 0) imageRoles.push('cover');
            else if (i === 1) imageRoles.push('info_card_1');
            else if (i === 2) imageRoles.push('info_card_2');
            else imageRoles.push('auxiliary');
        }

        // 提取可复用表达
        const phrases = [];
        if (content.includes('不用')) phrases.push('"不用XXX"否定式');
        if (content.includes('喷三遍')) phrases.push('"重复强调"强化式');
        if (content.includes('小tips')) phrases.push('"小tips"补充式');

        return {
            keyword: keyword,
            topic: '美妆-底妆',
            angle: '',
            title: String(post.title),
            source_type: 'benchmark_note',
            source_url: String(post.source_url || ''),
            opening_hook: String(post.opening_hook || ''),
            hook_type: '',
            pain_points: [],
            image_count: Number(post.image_count) || 0,
            image_roles: imageRoles,
            structure: [structure],
            reusable_phrases: phrases,
            comments_summary: '',
            collected_at: new Date().toISOString(),
            raw_source_id: String(post.raw_source_id || post.post_id || `post_${index}`),
            dedupe_key: post.source_url || `${post.title}_${post.opening_hook || ''}_${getDateTimestamp()}`,
            is_mock
        };
    });
}

/**
 * 清洗评论痛点数据
 * @param {Array} comments - 原始评论数组
 * @returns {Array} 清洗后的痛点数组
 */
function normalizePainPoints(comments, dataSource) {
    const { is_mock } = getDataSourceFlags(dataSource);
    const categories = {
        '妆前保湿类': ['妆前', '保湿', '喷雾', '湿敷'],
        '卡粉浮粉类': ['卡粉', '浮粉', '斑驳'],
        '产品选择类': ['粉底', '推荐', '哪个', '气垫'],
        '持妆时间类': ['多久', '坚持', '小时', '出油'],
        '手法技巧类': ['粉扑', '定妆', '散粉', '手法'],
        '肤质差异类': ['混油', '油痘', '瑕疵', '干皮'],
        '产品平替类': ['平价', '替代', '国货', '贵']
    };

    return comments.map((item, index) => {
        let category = '其他';
        for (const [cat, keywords] of Object.entries(categories)) {
            if (keywords.some(kw => item.question.includes(kw))) {
                category = cat;
                break;
            }
        }

        return {
            keyword: keyword,
            topic: '',
            angle: '',
            title: String(item.question),
            source_type: 'pain_point',
            source_url: String(item.source_url || ''),
            opening_hook: '',
            hook_type: '',
            pain_points: [String(item.question)],
            image_count: 0,
            image_roles: [],
            structure: [],
            reusable_phrases: [],
            comments_summary: `评论数: ${item.count}`,
            collected_at: new Date().toISOString(),
            raw_source_id: `pain_${index}`,
            dedupe_key: item.source_url || `${item.question}_${getDateTimestamp()}`,
            is_mock
        };
    });
}

/**
 * 去重函数
 * @param {Array} items - 待去重的数组
 * @param {string} type - 类型标题
 * @returns {Object} { uniqueItems, duplicates, dedupeLog }
 */
function deduplicate(items, type) {
    const seen = new Map();
    const uniqueItems = [];
    const duplicates = [];
    let dedupeLog = `[Dedupe] ${type} 去重开始，总数: ${items.length}\n`;

    items.forEach((item, index) => {
        const dedupeKey = item.dedupe_key || item.source_url || `${item.title}_${item.opening_hook || ''}`;

        if (!dedupeKey) {
            // 保底：按 title + 日期
            const fallbackKey = `${item.title}_${getDateTimestamp()}`;
            if (seen.has(fallbackKey)) {
                duplicates.push({ index, item, reason: 'fallback_key_duplicate', key: fallbackKey });
                return;
            }
            seen.set(fallbackKey, index);
        } else {
            if (seen.has(dedupeKey)) {
                duplicates.push({ index, item, reason: 'primary_key_duplicate', key: dedupeKey });
                return;
            }
            seen.set(dedupeKey, index);
        }

        uniqueItems.push(item);
    });

    dedupeLog += `[Dedupe] ${type} 去重完成，去重前: ${items.length}, 去重后: ${uniqueItems.length}, 去除: ${duplicates.length}\n`;
    if (duplicates.length > 0) {
        dedupeLog += `[Dedupe] 去除的重复项:\n`;
        duplicates.forEach(d => {
            dedupeLog += `  - ${d.reason}: ${d.key}\n`;
        });
    }

    return { uniqueItems, duplicates, dedupeLog };
}

/**
 * 主清洗函数
 */
function normalize(rawData) {
    console.log('[Normalize] 开始清洗数据...');

    const timestamp = getTimestamp();
    const dataSource = getDataSourceFlags(rawData);

    // 1. 清洗各类数据
    let hotTitles = normalizeTitles(rawData.hot_titles || [], dataSource);
    let benchmarkPosts = normalizeBenchmarkPosts(rawData.benchmark_posts || [], dataSource);
    let painPoints = normalizePainPoints(rawData.comment_pain_points || [], dataSource);

    // 2. 去重
    const dedupeTitles = deduplicate(hotTitles, '热门标题');
    hotTitles = dedupeTitles.uniqueItems;

    const dedupePosts = deduplicate(benchmarkPosts, '对标笔记');
    benchmarkPosts = dedupePosts.uniqueItems;

    const dedupePainPoints = deduplicate(painPoints, '评论痛点');
    painPoints = dedupePainPoints.uniqueItems;

    // 3. 汇总去重日志
    let totalDedupeLog = dedupeTitles.dedupeLog + dedupePosts.dedupeLog + dedupePainPoints.dedupeLog;

    // 4. 计算统计信息
    const imageCountDist = {};
    benchmarkPosts.forEach(post => {
        const count = post.image_count;
        imageCountDist[count] = (imageCountDist[count] || 0) + 1;
    });

    let popularImageCount = 3;
    let maxFreq = 0;
    for (const [count, freq] of Object.entries(imageCountDist)) {
        if (freq > maxFreq) {
            maxFreq = freq;
            popularImageCount = parseInt(count);
        }
    }

    const normalized = {
        // 元数据
        keyword: rawData.keyword,
        normalized_at: new Date().toISOString(),
        crawled_at: rawData.collected_at,
        data_source: dataSource,
        real_crawl: dataSource.real_crawl,
        reused_raw: dataSource.reused_raw,
        is_mock: dataSource.is_mock,

        // 关键词主题分类
        topic_category: '',
        keyword_group: '',

        // 清洗后的结构化数据
        hot_titles: hotTitles,
        benchmark_posts: benchmarkPosts,
        pain_points: painPoints,

        // 统计信息
        summary: {
            total_titles: hotTitles.length,
            total_posts: benchmarkPosts.length,
            total_pain_points: painPoints.length,
            top_hook_type: hotTitles.length > 0 ? hotTitles[0].hook_type : '',
            avg_image_count: benchmarkPosts.length > 0 ?
                Math.round(benchmarkPosts.reduce((sum, p) => sum + p.image_count, 0) / benchmarkPosts.length) : 0,
            popular_image_count: popularImageCount,
            image_count_distribution: imageCountDist
        },

        // 去重日志
        dedupe_log: totalDedupeLog
    };

    // 关键词分类
    const classification = classifyKeyword(rawData.keyword);
    normalized.topic_category = rawData.topic_category || classification.topic_category;
    normalized.keyword_group = rawData.keyword_group || classification.keyword_group;

    console.log(`[Normalize] 关键词分类: topic_category=${normalized.topic_category}, keyword_group=${normalized.keyword_group}`);

    console.log('[Normalize] 清洗完成');
    return normalized;
}

/**
 * 从原始文件加载并清洗
 */
async function normalizeFromFile(rawFilePath, kw) {
    const rawData = JSON.parse(fs.readFileSync(rawFilePath, 'utf8'));
    const normalized = normalize(rawData);

    // 保存清洗后数据
    const timestamp = getTimestamp();
    const normalizedFile = path.join(CONFIG.normalizedDir, `${sanitizeFilename(kw)}-${timestamp}.normalized.json`);
    fs.writeFileSync(normalizedFile, JSON.stringify(normalized, null, 2), 'utf8');

    // 保存去重日志
    const logFile = path.join(CONFIG.logsDir, `${sanitizeFilename(kw)}-${timestamp}-normalize.log.txt`);
    fs.writeFileSync(logFile, normalized.dedupe_log, 'utf8');

    console.log(`[Normalize] 清洗后数据已保存: ${normalizedFile}`);
    console.log(`[Normalize] 去重日志已保存: ${logFile}`);

    return {
        success: true,
        keyword: kw,
        normalized_file: normalizedFile,
        log_file: logFile,
        data: normalized
    };
}

/**
 * 主函数
 */
async function main() {
    console.log('='.repeat(50));
    console.log('[知识库清洗层 - Normalize Layer]');
    console.log('='.repeat(50));

    let rawData;

    if (rawFilePath && fs.existsSync(rawFilePath)) {
        // 从指定文件加载
        console.log(`[Normalize] 从文件加载: ${rawFilePath}`);
        rawData = JSON.parse(fs.readFileSync(rawFilePath, 'utf8'));
        keyword = rawData.keyword || keyword;
    } else {
        // 尝试查找最新的 raw 文件
        const latestRawFile = findLatestStageFile(CONFIG.rawDir, '.raw.json', keyword);

        if (latestRawFile) {
            console.log(`[Normalize] 使用最新 raw 文件: ${latestRawFile}`);
            rawData = JSON.parse(fs.readFileSync(latestRawFile, 'utf8'));
            keyword = rawData.keyword || keyword;
        } else {
            // 模拟数据测试
            console.log('[Normalize] 无 raw 文件，使用模拟数据测试');
            rawData = {
                keyword: keyword,
                collected_at: new Date().toISOString(),
                hot_titles: [
                    { title: '油皮混油夏天持妆大法', likes: 1398, collects: 1165, source_url: '' },
                    { title: '一天下来完全不脱妆', likes: 1224, collects: 919, source_url: '' },
                    { title: '我居然只用3步就得到了这样清透发亮的底妆！', likes: 5141, collects: 4672, source_url: '' },
                ],
                benchmark_posts: [
                    {
                        post_id: '68a33b54000000001c030da1',
                        author: '早点睡觉',
                        title: '油皮混油夏天持妆大法',
                        likes: 1398,
                        collects: 1165,
                        comments: 64,
                        image_count: 3,
                        opening_hook: '一天下来完全不脱妆',
                        content_summary: '妆前：不用洗面奶，用补水喷雾喷三遍',
                        source_url: 'https://www.xiaohongshu.com/explore/68a33b54000000001c030da1'
                    }
                ],
                comment_pain_points: [
                    { question: '妆前是保湿喷雾好还是湿敷比较好呀', count: 15, source_url: '' },
                    { question: '油皮用什么粉底液', count: 45, source_url: '' },
                ],
                data_source: { is_mock: 1 }
            };
        }
    }

    const result = normalize(rawData);

    // 保存
    const timestamp = getTimestamp();
    const outputFile = path.join(CONFIG.normalizedDir, `${sanitizeFilename(keyword)}-${timestamp}.normalized.json`);
    fs.writeFileSync(outputFile, JSON.stringify(result, null, 2), 'utf8');

    // 保存去重日志
    const logFile = path.join(CONFIG.logsDir, `${sanitizeFilename(keyword)}-${timestamp}-normalize.log.txt`);
    fs.writeFileSync(logFile, result.dedupe_log || '无去重日志', 'utf8');

    console.log('\n[清洗结果]');
    console.log(`- 关键词: ${result.keyword}`);
    console.log(`- 热门标题: ${result.summary.total_titles} 条`);
    console.log(`- 对标笔记: ${result.summary.total_posts} 篇`);
    console.log(`- 评论痛点: ${result.summary.total_pain_points} 条`);
    console.log(`- 主流hook类型: ${result.summary.top_hook_type}`);
    console.log(`- 平均图片数: ${result.summary.avg_image_count}`);
    console.log(`- 最常见图片数: ${result.summary.popular_image_count}`);
    console.log(`\n[输出] ${outputFile}`);
    console.log(`[日志] ${logFile}`);

    return result;
}

// 导出模块
module.exports = { normalize, normalizeFromFile, CONFIG, getTimestamp, getDateTimestamp, sanitizeFilename };

// 直接运行
if (require.main === module) {
    main().then(result => {
        console.log('\n[Normalize] 清洗完成');
        process.exit(0);
    }).catch(err => {
        console.error('[Normalize] 清洗失败:', err);
        process.exit(1);
    });
}
