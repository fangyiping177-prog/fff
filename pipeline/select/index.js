/**
 * Pipeline Select Module
 * 选题决策 - 从数据库组装素材包
 */

const fs = require('fs');
const path = require('path');
const db = require('../db');

/**
 * 选题策略
 */
const STRATEGIES = {
    'hot_first': { name: '热门优先', orderBy: 'likes' },
    'recent_first': { name: '最新优先', orderBy: 'create_time' },
    'review_first': { name: '待复核优先', orderBy: 'value_tier' }
};

/**
 * 从数据库组装素材包
 */
function assembleMaterialPackage(category, options = {}) {
    const { minValue = 'low', contentTypes = [], maxCount = 3 } = options;

    console.log('===============================================');
    console.log('组装素材包');
    console.log(`赛道: ${category}`);
    console.log('===============================================\n');

    // 1. 获取主素材
    const mainNote = db.getMaterialPackage(category, { minValue, contentTypes, maxCount });

    if (!mainNote) {
        console.log('无可用素材');
        return null;
    }

    console.log(`主素材: ${mainNote.title?.substring(0, 30)}...`);
    console.log(`  价值等级: ${mainNote.value_tier}`);
    console.log(`  内容类型: ${mainNote.content_type}`);
    console.log(`  人群: ${(mainNote.crowd_tags || []).join(', ')}`);

    // 2. 获取同类补充素材
    const allNotes = db.readDB(category).filter(n =>
        n.category_tier === category &&
        n.note_id !== mainNote.note_id &&
        n.value_tier !== 'review'
    ).slice(0, 5);

    // 3. 获取历史记忆
    const history = db.getHistoryMemory();
    const usedTitles = new Set(history.map(h => h.title_prefix));
    const usedHooks = new Set(history.map(h => h.hook?.substring(0, 10)));

    // 4. 归纳评论痛点
    const painPoints = mainNote.comment_pain_points || [];
    console.log(`\n评论痛点: ${painPoints.map(p => p.category).join(', ') || '无'}`);

    // 组装素材包
    const materialPackage = {
        // 当前赛道
        category: category,

        // 主素材
        main_note: mainNote,
        note_id: mainNote.note_id,
        note_title: mainNote.title,
        note_desc: mainNote.desc,
        note_content: mainNote.content,

        // 内容类型
        content_type: mainNote.content_type,

        // 人群
        crowd_tags: mainNote.crowd_tags || [],

        // 高频痛点
        pain_points: painPoints.map(p => p.category),

        // 参考标题方向
        reference_titles: allNotes.slice(0, 3).map(n => ({
            title: n.title,
            type: n.content_type
        })),

        // 参考正文切入点
        reference_notes: allNotes.slice(0, 2).map(n => ({
            desc: n.desc?.substring(0, 50),
            content: n.content?.substring(0, 100)
        })),

        // 不可重复元素（历史）
        avoid_prefixes: [...usedTitles],
        avoid_hooks: [...usedHooks],

        // 评论问题
        comment_questions: extractCommentQuestions(mainNote.comments || []),

        // 元数据
        assemble_time: Date.now()
    };

    console.log('\n素材包组装完成');

    return materialPackage;
}

/**
 * 提取评论问题
 */
function extractCommentQuestions(comments) {
    if (!comments || comments.length === 0) return [];

    const questions = comments.filter(c => {
        const content = c.content || '';
        return content.length > 5 && content.length < 100 &&
               (content.includes('?') || content.includes('？') ||
                content.includes('怎么') || content.includes('请问'));
    }).slice(0, 5);

    return questions.map(c => ({
        user: c.user,
        content: c.content
    }));
}

/**
 * 选题决策
 */
function selectTopic(categories, options = {}) {
    const { strategy = 'hot_first' } = options;

    console.log('===============================================');
    console.log('选题决策');
    console.log(`赛道: ${categories.join(', ')}`);
    console.log(`策略: ${STRATEGIES[strategy]?.name || strategy}`);
    console.log('===============================================\n');

    // 对每个赛道尝试找素材
    for (const category of categories) {
        const pkg = assembleMaterialPackage(category, options);

        if (pkg) {
            console.log(`\n选中赛道: ${category}`);
            return pkg;
        }
    }

    console.log('\n所有赛道无可用素材');
    return null;
}

// 导出
module.exports = {
    STRATEGIES,
    assembleMaterialPackage,
    selectTopic
};

if (require.main === module) {
    console.log('Select Module Ready');
}