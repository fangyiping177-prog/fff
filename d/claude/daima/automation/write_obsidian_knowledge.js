/**
 * 知识库写入层 - Write Layer
 * 负责把整理好的结果写入 Obsidian 知识库
 *
 * 职责：
 * - 写入 04-热点素材库
 * - 写入 03-爆文拆解
 * - 写入 05-图片策略库
 * - 06-图片反向拆解（本次 MVP 不写入，只保留接口）
 *
 * 目录映射：
 * - 04-热点素材库/热门标题 -> hot_titles
 * - 04-热点素材库/对标素材 -> benchmark_posts
 * - 04-热点素材库/评论痛点 -> pain_points
 * - 03-爆文拆解/对标笔记结构 -> benchmark_posts (结构化)
 * - 03-爆文拆解/开头Hook -> hot_titles (hook_type)
 * - 05-图片策略库/配图结构 -> image_count distribution
 * - 06-图片反向拆解 -> 本次不写入
 */

const fs = require('fs');
const path = require('path');

// 解析命令行参数
const args = process.argv.slice(2);
let keyword = '';
let normalizedFilePath = '';
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--keyword' || args[i] === '-keyword') {
        keyword = args[i + 1];
    }
    if (args[i] === '--input' || args[i] === '-input') {
        normalizedFilePath = args[i + 1];
    }
}

// 知识库根目录
const KNOWLEDGE_BASE_DIR = path.join(__dirname, '..', 'obsidian-sync', 'xhs-knowledge');

/**
 * 工具函数：获取规范化的时间戳
 */
function getTimestamp() {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

/**
 * 工具函数：sanitize 文件名
 */
function sanitizeFilename(name) {
    return name.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, '_');
}

/**
 * 提取统一的数据来源字段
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
 * 生成 frontmatter
 * @param {Object} data - 数据对象
 * @returns {string} frontmatter 字符串
 */
function generateFrontmatter(data) {
    const dataSource = getDataSourceFlags(data);
    const fm = {
        keyword: data.keyword || keyword,
        topic_category: data.topic_category || '',
        keyword_group: data.keyword_group || '',
        source_type: data.source_type || '',
        source_url: data.source_url || '',
        collected_at: data.collected_at || new Date().toISOString(),
        hook_type: data.hook_type || '',
        image_count: data.image_count ?? 0,
        real_crawl: dataSource.real_crawl,
        reused_raw: dataSource.reused_raw,
        is_mock: dataSource.is_mock,
        tags: ['xhs', 'knowledge']
    };

    // 根据 source_type 添加额外标签
    if (data.source_type === 'benchmark_note') fm.tags.push('benchmark');
    else if (data.source_type === 'hot_title') fm.tags.push('title');
    else if (data.source_type === 'pain_point') fm.tags.push('pain_point');

    // 根据 topic_category 添加主题标签
    if (data.topic_category && data.topic_category !== '其他') {
        fm.tags.push(data.topic_category);
    }

    // 根据 keyword_group 添加归组标签
    if (data.keyword_group && data.keyword_group !== data.keyword) {
        fm.tags.push(data.keyword_group);
    }

    if (dataSource.is_mock === 1) {
        fm.tags.push('mock');
    }

    fm.tags = Array.from(new Set(fm.tags));

    return `---\n${Object.entries(fm).map(([k, v]) => {
        if (Array.isArray(v)) return `${k}:\n  - ${v.join('\n  - ')}`;
        return `${k}: ${v}`;
    }).join('\n')}\n---\n\n`;
}

function buildFileFrontmatter(keyword, topicCategory, keywordGroup, sourceType, metadata = {}) {
    return generateFrontmatter({
        keyword,
        topic_category: topicCategory,
        keyword_group: keywordGroup,
        source_type: sourceType,
        source_url: metadata.source_url || '',
        collected_at: metadata.collected_at,
        hook_type: metadata.hook_type || '',
        image_count: metadata.image_count,
        data_source: metadata.data_source,
        real_crawl: metadata.real_crawl,
        reused_raw: metadata.reused_raw,
        is_mock: metadata.is_mock
    });
}

/**
 * 知识库目录映射规则
 */
const DIR_MAPPING = {
    // 04-热点素材库
    hot_titles: '04-热点素材库/热门标题',
    benchmark_posts: '04-热点素材库/对标素材',
    pain_points: '04-热点素材库/评论痛点',

    // 03-爆文拆解
    structure: '03-爆文拆解/正文结构',
    opening_hook: '03-爆文拆解/开头Hook',
    benchmark_structure: '03-爆文拆解/对标笔记结构',

    // 05-图片策略库
    image_count_dist: '05-图片策略库/配图结构',
    image_roles: '05-图片策略库/角色拆解',
};

// 固定输出目录
const OUTPUT_DIRS = {
    raw: path.join(__dirname, 'knowledge-output', 'raw'),
    normalized: path.join(__dirname, 'knowledge-output', 'normalized'),
    logs: path.join(__dirname, 'knowledge-output', 'logs')
};

/**
 * 确保目录存在
 */
function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

/**
 * 生成文件名（处理同名冲突）
 * @param {string} dir - 目录
 * @param {string} baseName - 基础名
 * @returns {string} 不冲突的文件名
 */
function generateUniqueFilename(dir, baseName) {
    const timestamp = getTimestamp();
    let filename = `${baseName}.md`;
    let filepath = path.join(dir, filename);

    if (!fs.existsSync(filepath)) {
        return filepath;
    }

    // 同名冲突，追加时间戳
    filename = `${baseName}-${timestamp}.md`;
    filepath = path.join(dir, filename);

    // 再次检查，如果还冲突用随机数
    if (fs.existsSync(filepath)) {
        filename = `${baseName}-${timestamp}-${Math.random().toString(36).slice(2, 6)}.md`;
        filepath = path.join(dir, filename);
    }

    return filepath;
}

/**
 * 写入热门标题 - 04-热点素材库/热门标题
 */
function writeHotTitles(keyword, data, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.hot_titles);
    ensureDir(dir);

    // 文件名: {关键词}-热门标题-{yyyymmdd-HHmmss}.md
    const baseName = `${sanitizeFilename(keyword)}-热门标题`;
    const filepath = generateUniqueFilename(dir, baseName);

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'hot_title', metadata);
    content += `# ${keyword} - 热门标题\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 热门标题\n`;
    content += `\n---\n\n`;

    content += `## 可复用标题规律（${data.length}条以上）\n\n`;

    // 按hook类型分组
    const byType = {};
    data.forEach(item => {
        if (!byType[item.hook_type]) byType[item.hook_type] = [];
        byType[item.hook_type].push(item);
    });

    for (const [type, items] of Object.entries(byType)) {
        content += `### ${type}\n`;
        items.forEach(item => {
            content += `- ${item.title}\n`;
        });
        content += '\n';
    }

    // 添加标题公式总结
    content += `---\n\n## 爆款标题公式总结\n\n`;
    const formulas = [
        '**"XXX大法"** - 持妆大法、变美大法',
        '**"完全不/从不XXX"** - 完全不脱妆、从不卡粉',
        '**"只用X步"** - 3步、5步',
        '**"是不是只能XXX"** - 引发争议讨论',
        '**"抄作业"** - 新手友好',
        '**"live/实测"** - 真实感',
        '**"谁懂"** - 引起共鸣',
    ];
    formulas.forEach(f => content += `- ${f}\n`);

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 热门标题已写入: ${filepath}`);
    return filepath;
}

/**
 * 写入对标笔记 - 04-热点素材库/对标素材
 */
function writeBenchmarkPosts(keyword, data, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.benchmark_posts);
    ensureDir(dir);

    const baseName = `${sanitizeFilename(keyword)}-对标笔记`;
    const filepath = generateUniqueFilename(dir, baseName);

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'benchmark_note', metadata);
    content += `# ${keyword} - 对标笔记\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 对标笔记\n`;
    content += `\n---\n\n`;

    data.forEach((post, index) => {
        content += `## 篇${index + 1}：${post.title}\n\n`;
        content += `- **作者**：${post.author || '未知'}\n`;
        content += `- **笔记ID**：${post.raw_source_id || post.post_id || '未知'}\n`;
        content += `- **来源链接**：${post.source_url || '无'}\n`;
        content += `- **数据**：点赞${post.likes || 0}，收藏${post.collects || 0}，评论${post.comments || 0}\n`;
        content += `- **图片数量**：${post.image_count}张\n`;
        content += `- **内容结构**：${post.structure?.[0] || 'general'}\n`;
        content += `- **核心内容**：\n  ${post.content_summary || '无'}\n`;
        content += `\n---\n\n`;
    });

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 对标笔记已写入: ${filepath}`);
    return filepath;
}

/**
 * 写入评论痛点 - 04-热点素材库/评论痛点
 */
function writePainPoints(keyword, data, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.pain_points);
    ensureDir(dir);

    const baseName = `${sanitizeFilename(keyword)}-评论痛点`;
    const filepath = generateUniqueFilename(dir, baseName);

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'pain_point', metadata);
    content += `# ${keyword} - 评论痛点\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 评论痛点\n`;
    content += `\n---\n\n`;

    content += `## 评论区高频问题整理（${data.length}条以上）\n\n`;

    // 按类别分组
    const byCategory = {};
    data.forEach(item => {
        const category = item.comments_summary?.includes('评论数') ? '其他' : '产品选择类'; // 简化分类
        if (!byCategory[category]) byCategory[category] = [];
        byCategory[category].push(item);
    });

    for (const [category, items] of Object.entries(byCategory)) {
        content += `### ${category}\n`;
        items.forEach(item => {
            content += `- "${item.title}"\n`;
        });
        content += '\n';
    }

    // 添加痛点总结
    content += `---\n\n## 真实用户痛点总结\n\n`;
    const uniqueCategories = Object.keys(byCategory);
    uniqueCategories.forEach(cat => {
        content += `* **${cat}**\n`;
    });

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 评论痛点已写入: ${filepath}`);
    return filepath;
}

/**
 * 写入爆文拆解 - 03-爆文拆解/对标笔记结构
 */
function writeBenchmarkStructure(keyword, benchmarkPosts, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.benchmark_structure);
    ensureDir(dir);

    const baseName = `${sanitizeFilename(keyword)}-爆文结构`;
    const filepath = generateUniqueFilename(dir, baseName);

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'benchmark_note', metadata);

    content += `# ${keyword} - 爆文结构拆解\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 爆文结构\n`;
    content += `\n---\n\n`;

    benchmarkPosts.forEach((post, index) => {
        content += `## 篇${index + 1}：${post.title}\n\n`;
        content += `### 内容结构\n`;
        content += `- 结构类型：${post.structure?.[0] || 'general'}\n`;
        content += `- 图片数量：${post.image_count}\n`;
        content += `- 图片角色：${post.image_roles?.join(', ') || '无'}\n\n`;

        content += `### 开头 Hook\n`;
        content += `- ${post.opening_hook || '无'}\n\n`;

        if (post.reusable_phrases?.length > 0) {
            content += `### 可复用表达\n`;
            post.reusable_phrases.forEach(phrase => {
                content += `- ${phrase}\n`;
            });
        }

        content += `\n---\n\n`;
    });

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 爆文结构已写入: ${filepath}`);
    return filepath;
}

/**
 * 写入图片策略 - 05-图片策略库/配图结构
 */
function writeImageStrategy(keyword, summary, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.image_count_dist);
    ensureDir(dir);

    const baseName = `${sanitizeFilename(keyword)}-配图结构`;
    const filepath = generateUniqueFilename(dir, baseName);

    // 统计图片数量分布
    const imageCountDist = summary.image_count_distribution || {};
    const popularCount = summary.popular_image_count || 3;

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'image_strategy', {
        ...metadata,
        image_count: popularCount
    });

    content += `# ${keyword} - 配图结构\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 图片策略\n`;
    content += `\n---\n\n`;

    content += `## 图片数量统计\n\n`;
    content += `- 最常见图片数：${popularCount}张\n`;
    content += `- 分布：${JSON.stringify(imageCountDist)}\n\n`;
    content += `## 建议配图结构\n\n`;
    content += `| 位置 | 角色 | 内容 |\n`;
    content += `| --- | --- | --- |\n`;

    for (let i = 0; i < popularCount; i++) {
        const role = i === 0 ? 'cover' : (i === 1 ? 'info_card_1' : (i === 2 ? 'info_card_2' : 'auxiliary'));
        const desc = i === 0 ? '封面图-真实感生活照' : (i === 1 ? '信息卡-痛点展示' : (i === 2 ? '信息卡-方法步骤' : '辅助图'));
        content += `| ${i + 1} | ${role} | ${desc} |\n`;
    }

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 图片策略已写入: ${filepath}`);
    return filepath;
}

/**
 * 写入开头 Hook - 03-爆文拆解/开头Hook
 */
function writeOpeningHooks(keyword, hotTitles, topicCategory = '', keywordGroup = '', metadata = {}) {
    const dir = path.join(KNOWLEDGE_BASE_DIR, DIR_MAPPING.opening_hook);
    ensureDir(dir);

    const baseName = `${sanitizeFilename(keyword)}-开头Hook`;
    const filepath = generateUniqueFilename(dir, baseName);

    // 按 hook_type 分组
    const byType = {};
    hotTitles.forEach(item => {
        if (!byType[item.hook_type]) byType[item.hook_type] = [];
        byType[item.hook_type].push(item);
    });

    let content = buildFileFrontmatter(keyword, topicCategory, keywordGroup, 'hot_title', metadata);

    content += `# ${keyword} - 开头Hook\n\n`;

    // 基本信息
    content += `## 基本信息\n`;
    content += `- **关键词**: ${keyword}\n`;
    content += `- **主题分类**: ${topicCategory || '其他'}\n`;
    content += `- **归组**: ${keywordGroup || keyword}\n`;
    content += `- **类型**: 开头Hook\n`;
    content += `\n---\n\n`;

    for (const [type, items] of Object.entries(byType)) {
        content += `## ${type}\n\n`;
        items.forEach(item => {
            content += `- ${item.opening_hook}\n`;
        });
        content += '\n';
    }

    fs.writeFileSync(filepath, content, 'utf8');
    console.log(`[Write] 开头Hook已写入: ${filepath}`);
    return filepath;
}

/**
 * 主写入函数
 */
function writeToObsidian(normalizedData) {
    console.log('[Write] 开始写入Obsidian知识库...');
    console.log(`[Write] 知识库目录: ${KNOWLEDGE_BASE_DIR}`);

    const kw = normalizedData.keyword || keyword;
    const topicCategory = normalizedData.topic_category || '';
    const keywordGroup = normalizedData.keyword_group || '';
    const writtenFiles = [];
    const sourceMetadata = {
        data_source: normalizedData.data_source,
        real_crawl: normalizedData.real_crawl,
        reused_raw: normalizedData.reused_raw,
        is_mock: normalizedData.is_mock,
        collected_at: normalizedData.crawled_at || normalizedData.normalized_at
    };

    console.log(`[Write] 关键词分类: topic_category=${topicCategory}, keyword_group=${keywordGroup}`);

    // 1. 写入热门标题 -> 04-热点素材库/热门标题
    if (normalizedData.hot_titles && normalizedData.hot_titles.length > 0) {
        const file = writeHotTitles(kw, normalizedData.hot_titles, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'hot_titles', file, dir: '04-热点素材库/热门标题' });
    }

    // 2. 写入对标笔记 -> 04-热点素材库/对标素材
    if (normalizedData.benchmark_posts && normalizedData.benchmark_posts.length > 0) {
        const file = writeBenchmarkPosts(kw, normalizedData.benchmark_posts, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'benchmark_posts', file, dir: '04-热点素材库/对标素材' });

        // 2.1 同时写入 03-爆文拆解/对标笔记结构
        const structureFile = writeBenchmarkStructure(kw, normalizedData.benchmark_posts, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'benchmark_structure', file: structureFile, dir: '03-爆文拆解/对标笔记结构' });
    }

    // 3. 写入评论痛点 -> 04-热点素材库/评论痛点
    if (normalizedData.pain_points && normalizedData.pain_points.length > 0) {
        const file = writePainPoints(kw, normalizedData.pain_points, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'pain_points', file, dir: '04-热点素材库/评论痛点' });
    }

    // 4. 写入图片策略 -> 05-图片策略库/配图结构
    if (normalizedData.summary) {
        const imageFile = writeImageStrategy(kw, normalizedData.summary, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'image_strategy', file: imageFile, dir: '05-图片策略库/配图结构' });
    }

    // 5. 写入开头Hook -> 03-爆文拆解/开头Hook
    if (normalizedData.hot_titles && normalizedData.hot_titles.length > 0) {
        const hookFile = writeOpeningHooks(kw, normalizedData.hot_titles, topicCategory, keywordGroup, sourceMetadata);
        writtenFiles.push({ type: 'opening_hooks', file: hookFile, dir: '03-爆文拆解/开头Hook' });
    }

    // 06-图片反向拆解：本次 MVP 不写入，只保留接口
    console.log('[Write] 06-图片反向拆解: 本次 MVP 不写入（等待真实图片拆解信号）');

    console.log(`[Write] 共写入 ${writtenFiles.length} 个文件`);
    return writtenFiles;
}

/**
 * 从清洗后的数据文件写入
 */
async function writeFromNormalizedFile(normalizedFilePath) {
    const normalizedData = JSON.parse(fs.readFileSync(normalizedFilePath, 'utf8'));
    return writeToObsidian(normalizedData);
}

/**
 * 主函数
 */
async function main() {
    console.log('='.repeat(50));
    console.log('[知识库写入层 - Write Layer]');
    console.log('='.repeat(50));

    let normalizedData;

    if (normalizedFilePath && fs.existsSync(normalizedFilePath)) {
        normalizedData = JSON.parse(fs.readFileSync(normalizedFilePath, 'utf8'));
        console.log(`[Write] 从文件加载: ${normalizedFilePath}`);
        keyword = normalizedData.keyword || keyword;
    } else {
        // 尝试查找最新的 normalized 文件
        const latestFile = findLatestStageFile(OUTPUT_DIRS.normalized, '.normalized.json', keyword);

        if (latestFile) {
            console.log(`[Write] 使用最新 normalized 文件: ${latestFile}`);
            normalizedData = JSON.parse(fs.readFileSync(latestFile, 'utf8'));
            keyword = normalizedData.keyword || keyword;
        } else {
            // 模拟数据测试
            console.log('[Write] 使用模拟数据测试');
            normalizedData = {
                keyword: keyword || '测试关键词',
                hot_titles: [
                    { title: '测试标题1', hook_type: '效果承诺式', opening_hook: '测试开头1', source_url: '' },
                    { title: '测试标题2', hook_type: '数字量化式', opening_hook: '测试开头2', source_url: '' },
                ],
                benchmark_posts: [
                    {
                        raw_source_id: 'test001',
                        title: '测试笔记',
                        likes: 100,
                        collects: 50,
                        comments: 10,
                        image_count: 3,
                        opening_hook: '测试开头',
                        structure: ['step_by_step'],
                        image_roles: ['cover', 'info_card_1', 'info_card_2'],
                        source_url: ''
                    }
                ],
                pain_points: [
                    { title: '测试问题1', comments_summary: '评论数: 10' },
                    { title: '测试问题2', comments_summary: '评论数: 20' },
                ],
                summary: {
                    popular_image_count: 3,
                    image_count_distribution: { 3: 1 }
                }
            };
        }
    }

    const result = writeToObsidian(normalizedData);

    console.log('\n[写入结果]');
    result.forEach(item => {
        console.log(`- ${item.type}: ${item.file}`);
    });

    return result;
}

// 导出模块
module.exports = {
    writeToObsidian,
    writeFromNormalizedFile,
    KNOWLEDGE_BASE_DIR,
    DIR_MAPPING,
    generateFrontmatter,
    getTimestamp,
    sanitizeFilename
};

// 直接运行
if (require.main === module) {
    main().then(result => {
        console.log('\n[Write] 写入完成');
        process.exit(0);
    }).catch(err => {
        console.error('[Write] 写入失败:', err);
        process.exit(1);
    });
}
