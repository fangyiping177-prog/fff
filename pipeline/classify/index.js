/**
 * Pipeline Classify Module
 * 赛道分类 - 内容类型分类 - 价值等级分类 - 评论痛点归纳
 */

const fs = require('fs');
const path = require('path');

/**
 * 赛道分类
 */
const CATEGORY_TIERS = {
    'beauty': '美妆护肤',
    'fashion': '穿搭饰品',
    'home': '家居日用',
    'digital': '数码家电',
    'food': '食品零食',
    'life': '生活方式'
};

/**
 * 内容类型分类（基于标题/内容关键词）
 */
const CONTENT_TYPES = {
    'recommend': { name: '推荐', keywords: ['推荐', '好物', '必备', '必入'] },
    'avoid': { name: '避坑', keywords: ['避坑', '别买', '后悔', '踩雷'] },
    'compare': { name: '对比', keywords: ['对比', '测评', '评测 vs ', '哪个好'] },
    'list': { name: '清单', keywords: ['清单', '必看', '必备', '合集'] },
    'experience': { name: '经验', keywords: ['经验', '心得', '分享', '踩坑'] },
    'scene': { name: '场景代入', keywords: ['早上', '晚上', '通勤', '出门'] },
    'qa': { name: '评论答疑', keywords: ['请问', '求问', '疑问'] },
    'decision': { name: '决策帮助', keywords: ['选哪个', '哪个好', '怎么选'] },
    'counter': { name: '反常识', keywords: ['原来', '竟然', '真相', '其实'] }
};

/**
 * 价值等级分类
 */
const VALUE_TIERS = {
    'high': { score: 3, minLikes: 1000 },
    'medium': { score: 2, minLikes: 100 },
    'low': { score: 1, minLikes: 10 },
    'review': { score: 0, minLikes: 0 }
};

/**
 * 人群标签
 */
const CROWD_TAGS = [
    '学生党', '上班族', '新手', '油皮', '干皮', '敏感肌',
    '小额算', '小户型', '通勤人群', '租房党', '独居',
    '妈妈', '孕妈', '护肤小白', '成分党'
];

/**
 * 判断赛道
 */
function inferCategory(note) {
    const title = (note.title || '').toLowerCase();
    const desc = (note.desc || '').toLowerCase();
    const keyword = (note.source_keyword || '').toLowerCase();

    // 优先用已有分类
    if (note.category && CATEGORY_TIERS[note.category]) {
        return note.category;
    }

    // 根据关键词推断
    const categoryKeywords = {
        'beauty': ['护肤', '彩妆', '粉底', '口红', '面霜', '妆容', '美甲'],
        'fashion': ['穿搭', '衣服', '裙子', '裤子', '衬衫', '配饰'],
        'home': ['家居', '收纳', '餐具', '四件套', '床品', '装饰'],
        'digital': ['手机', '电脑', '耳机', '平板', '键盘', '数码'],
        'food': ['零食', '速食', '早餐', '美食', '做法', '食谱'],
        'life': ['生活', '日常', '租房', '独居', '收纳']
    };

    for (const [cat, kws] of Object.entries(categoryKeywords)) {
        for (const kw of kws) {
            if (title.includes(kw) || desc.includes(kw) || keyword.includes(kw)) {
                return cat;
            }
        }
    }

    return 'life'; // 默认
}

/**
 * 判断内容类型
 */
function inferContentType(note) {
    const title = (note.title || '').toLowerCase();
    const desc = (note.desc || '').toLowerCase();
    const content = (note.content || '').toLowerCase();
    const text = title + ' ' + desc + ' ' + content;

    let maxScore = 0;
    let matchedType = 'experience';

    for (const [type, config] of Object.entries(CONTENT_TYPES)) {
        let score = 0;
        for (const kw of config.keywords) {
            if (text.includes(kw.toLowerCase())) score++;
        }
        if (score > maxScore) {
            maxScore = score;
            matchedType = type;
        }
    }

    return matchedType;
}

/**
 * 判断价值等级
 */
function inferValueTier(note) {
    const total = (note.likes || 0) + (note.collects || 0) + (note.comments || 0);

    if (total >= 1000) return 'high';
    if (total >= 100) return 'medium';
    if (total >= 10) return 'low';
    return 'review';
}

/**
 * 提取人群标签
 */
function extractCrowdTags(note) {
    const text = (note.title || '') + ' ' + (note.desc || '') + ' ' + (note.content || '');
    const tags = [];

    for (const tag of CROWD_TAGS) {
        if (text.includes(tag)) {
            tags.push(tag);
        }
    }

    return [...new Set(tags)];
}

/**
 * 归纳评论痛点
 */
function aggregatePainPoints(comments) {
    if (!comments || comments.length === 0) return [];

    // 提取问题类型的评论
    const questions = comments.filter(c => {
        const content = c.content || '';
        return content.includes('?') || content.includes('？') ||
               content.includes('怎么') || content.includes('哪个') ||
               content.includes('是不是') || content.includes('请问');
    });

    // 简单分词（按关键词）
    const painPointCategories = {
        '产品选择': ['哪个', '哪个好', '推荐', '选'],
        '使用方法': ['怎么', '用法', '步骤', '顺序'],
        '效果': ['有用吗', '效果', '怎么样', '好吗'],
        '价格': ['价格', '多少钱', '贵吗', '性价比'],
        '搭配': ['搭配', '一起', '可以和'],
        '肤质': ['油皮', '干皮', '敏感肌', '适合']
    };

    const categoryCounts = {};

    for (const comment of questions) {
        const content = comment.content || '';
        for (const [cat, keywords] of Object.entries(painPointCategories)) {
            for (const kw of keywords) {
                if (content.includes(kw)) {
                    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
                    break;
                }
            }
        }
    }

    // 排序返回
    const sorted = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([cat, count]) => ({ category: cat, count, questions: count }));

    return sorted;
}

/**
 * 分类单条数据
 */
function classifyNote(note) {
    return {
        ...note,
        category_tier: inferCategory(note),
        content_type: inferContentType(note),
        value_tier: inferValueTier(note),
        crowd_tags: extractCrowdTags(note),
        comment_pain_points: aggregatePainPoints(note.comments || []),
        classify_time: Date.now()
    };
}

/**
 * 批量分类
 */
function classifyBatch(notes) {
    console.log('===============================================');
    console.log('开始分类');
    console.log(`待分类: ${notes.length} 篇`);
    console.log('===============================================\n');

    const classified = notes.map(classifyNote);

    // 统计
    const categoryStats = {};
    const typeStats = {};
    const valueStats = {};

    for (const note of classified) {
        categoryStats[note.category_tier] = (categoryStats[note.category_tier] || 0) + 1;
        typeStats[note.content_type] = (typeStats[note.content_type] || 0) + 1;
        valueStats[note.value_tier] = (valueStats[note.value_tier] || 0) + 1;
    }

    console.log('赛道分布:');
    for (const [cat, count] of Object.entries(categoryStats)) {
        console.log(`  ${CATEGORY_TIERS[cat] || cat}: ${count}`);
    }

    console.log('\n内容类型:');
    for (const [type, count] of Object.entries(typeStats)) {
        console.log(`  ${CONTENT_TYPES[type]?.name || type}: ${count}`);
    }

    console.log('\n价值等级:');
    for (const [tier, count] of Object.entries(valueStats)) {
        console.log(`  ${tier}: ${count}`);
    }

    console.log(`\n分类完成: ${classified.length} 篇`);

    return classified;
}

// 导出
module.exports = {
    CATEGORY_TIERS,
    CONTENT_TYPES,
    CROWD_TAGS,
    inferCategory,
    inferContentType,
    inferValueTier,
    extractCrowdTags,
    aggregatePainPoints,
    classifyNote,
    classifyBatch
};

if (require.main === module) {
    console.log('Classify Module Ready');
}