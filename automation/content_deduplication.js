/**
 * 内容去重检查模块 V2
 * 从多个维度检查撞车，明确指出哪里撞了、建议重写哪里
 */

const fs = require('fs');
const path = require('path');

/**
 * 检查维度
 */
const CHECK_DIMENSIONS = {
    WRITING_DIRECTION: '写作方向',
    TITLE_PREFIX: '标题前缀',
    TITLE_PATTERN: '标题句式',
    HOOK_START: '首句句式',
    BODY_STRUCTURE: '正文结构',
    IMAGE_SCENE: '图片场景',
    CARD_LAYOUT: '信息卡布局'
};

/**
 * 检查两个标题是否撞前缀
 */
function checkTitlePrefix(titleA, titleB) {
    if (!titleA || !titleB) return false;
    if (titleA.substring(0, 4) === titleB.substring(0, 4)) return true;
    return false;
}

/**
 * 检查两个标题句式是否太像
 */
function checkTitlePattern(titleA, titleB) {
    if (!titleA || !titleB) return false;

    // 去掉内容，保留句式结构
    const patternA = titleA.replace(/[^，。？！]/g, '');
    const patternB = titleB.replace(/[^，。？！]/g, '');

    // 句式完全一样
    if (patternA === patternB) return true;

    // 长度差太多，不算撞
    if (Math.abs(titleA.length - titleB.length) > 8) return false;

    // 前10字相同
    if (titleA.substring(0, 10) === titleB.substring(0, 10)) return true;

    return false;
}

/**
 * 检查两个首句是否撞开头
 */
function checkHookStart(hookA, hookB) {
    if (!hookA || !hookB) return false;

    // 开头6字相同
    if (hookA.substring(0, 6) === hookB.substring(0, 6)) return true;

    return false;
}

/**
 * 检查两个首句句式是否太像
 */
function checkHookPattern(hookA, hookB) {
    if (!hookA || !hookB) return false;

    // 去掉内容，保留句式
    const patternA = hookA.replace(/[^，。？！]/g, '').substring(0, 20);
    const patternB = hookB.replace(/[^，。？！]/g, '').substring(0, 20);

    if (patternA === patternB) return true;

    return false;
}

/**
 * 检查两个正文结构是否太像
 */
function checkBodyStructure(bodyA, bodyB) {
    if (!bodyA || !bodyB) return false;

    // 长度差太多不算撞
    if (Math.abs(bodyA.length - bodyB.length) > 100) return false;

    // 开头30字相同
    if (bodyA.substring(0, 30) === bodyB.substring(0, 30)) return true;

    // 句式结构一样
    const linesA = bodyA.split('\n');
    const linesB = bodyB.split('\n');

    // 段落数相同 + 开头格式相同
    if (linesA.length === linesB.length) {
        const startsA = linesA.map(l => l.substring(0, 5));
        const startsB = linesB.map(l => l.substring(0, 5));

        // 超过一半段落开头相同
        let matchCount = 0;
        for (const s of startsA) {
            if (startsB.includes(s)) matchCount++;
        }

        if (matchCount >= linesA.length * 0.6) return true;
    }

    return false;
}

/**
 * 检查两个图片场景是否撞车
 */
function checkImageScene(promptA, promptB) {
    if (!promptA || !promptB) return false;

    // 主场景词相同（第一个逗号前）
    const sceneA = promptA.split(',')[0];
    const sceneB = promptB.split(',')[0];

    if (sceneA === sceneB) return true;

    return false;
}

/**
 * 检查两个信息卡布局是否撞车
 */
function checkCardLayout(layoutA, layoutB) {
    if (!layoutA || !layoutB) return false;
    return layoutA === layoutB;
}

/**
 * 检查一批内容的去重情况
 */
function checkBatchDuplication(contents) {
    const results = {
        dimensions: {},
        duplicates: [],
        scores: {},
        suggestions: []
    };

    if (!contents || contents.length < 2) {
        results.scores.overall = 100;
        return results;
    }

    const n = contents.length;

    // 初始化各维度计数
    for (const dim of Object.values(CHECK_DIMENSIONS)) {
        results.dimensions[dim] = [];
    }

    // 两两比较
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const a = contents[i];
            const b = contents[j];

            const pair = `${i + 1} vs ${j + 1}`;

            let duplicated = false;

            // 1. 标题前缀
            if (checkTitlePrefix(a.title, b.title)) {
                results.dimensions[CHECK_DIMENSIONS.TITLE_PREFIX].push(pair);
                duplicated = true;
            }

            // 2. 标题句式
            if (checkTitlePattern(a.title, b.title)) {
                results.dimensions[CHECK_DIMENSIONS.TITLE_PATTERN].push(pair);
                duplicated = true;
            }

            // 3. 首句开头
            if (checkHookStart(a.hook, b.hook)) {
                results.dimensions[CHECK_DIMENSIONS.HOOK_START].push(pair);
                duplicated = true;
            }

            // 4. 首句句式
            if (checkHookPattern(a.hook, b.hook)) {
                results.dimensions[CHECK_DIMENSIONS.HOOK_START].push(pair);
                duplicated = true;
            }

            // 5. 正文结构
            if (checkBodyStructure(a.body, b.body)) {
                results.dimensions[CHECK_DIMENSIONS.BODY_STRUCTURE].push(pair);
                duplicated = true;
            }

            // 6. 图片场景
            if (a.cover_prompt && b.cover_prompt && checkImageScene(a.cover_prompt, b.cover_prompt)) {
                results.dimensions[CHECK_DIMENSIONS.IMAGE_SCENE].push(pair);
                duplicated = true;
            }

            // 7. 信息卡布局
            if (a.card_layout && b.card_layout && checkCardLayout(a.card_layout, b.card_layout)) {
                results.dimensions[CHECK_DIMENSIONS.CARD_LAYOUT].push(pair);
                duplicated = true;
            }

            if (duplicated) {
                results.duplicates.push({
                    pair,
                    title_a: a.title?.substring(0, 20),
                    title_b: b.title?.substring(0, 20),
                    hook_a: a.hook?.substring(0, 15),
                    hook_b: b.hook?.substring(0, 15)
                });
            }
        }
    }

    // 计算各维度分数
    let totalDups = 0;
    for (const [dim, pairs] of Object.entries(results.dimensions)) {
        const uniquePairs = [...new Set(pairs)];
        results.scores[dim] = 100 - (uniquePairs.length * 15);
        totalDups += uniquePairs.length;
    }

    // 整体分数
    results.scores.overall = Math.max(0, 100 - (totalDups * 10));

    // 生成建议
    for (const dup of results.duplicates) {
        const parts = dup.pair.split(' vs ');
        const idxA = parseInt(parts[0]) - 1;
        const idxB = parseInt(parts[1]) - 1;

        let suggestion = {
            pair: dup.pair,
            rewrite_targets: []
        };

        // 检查哪些维度撞了
        const titlePrefix = results.dimensions[CHECK_DIMENSIONS.TITLE_PREFIX].includes(dup.pair);
        const titlePattern = results.dimensions[CHECK_DIMENSIONS.TITLE_PATTERN].includes(dup.pair);
        const hookStart = results.dimensions[CHECK_DIMENSIONS.HOOK_START].includes(dup.pair);
        const bodyStruct = results.dimensions[CHECK_DIMENSIONS.BODY_STRUCTURE].includes(dup.pair);
        const imageScene = results.dimensions[CHECK_DIMENSIONS.IMAGE_SCENE].includes(dup.pair);

        if (titlePrefix || titlePattern) {
            suggestion.rewrite_targets.push({
                index: idxA,
                target: 'title',
                reason: '标题撞了'
            });
            suggestion.rewrite_targets.push({
                index: idxB,
                target: 'title',
                reason: '标题撞了'
            });
        }

        if (hookStart) {
            suggestion.rewrite_targets.push({
                index: idxA,
                target: 'hook',
                reason: '首句撞了'
            });
            suggestion.rewrite_targets.push({
                index: idxB,
                target: 'hook',
                reason: '首句撞了'
            });
        }

        if (bodyStruct) {
            suggestion.rewrite_targets.push({
                index: idxA,
                target: 'body',
                reason: '正文结构撞了'
            });
            suggestion.rewrite_targets.push({
                index: idxB,
                target: 'body',
                reason: '正文结构撞了'
            });
        }

        if (imageScene) {
            suggestion.rewrite_targets.push({
                index: idxA,
                target: 'image_prompt',
                reason: '图片场景撞了'
            });
            suggestion.rewrite_targets.push({
                index: idxB,
                target: 'image_prompt',
                reason: '图片场景撞了'
            });
        }

        if (suggestion.rewrite_targets.length > 0) {
            results.suggestions.push(suggestion);
        }
    }

    return results;
}

/**
 * 精准重写单块 - 生成替代内容
 */
function regeneratePart(type, index, existingContents) {
    const existing = existingContents || [];

    // 获取已有的相关字段（用于去重）
    const existingTitles = existing.map(c => c.title);
    const existingHooks = existing.map(c => c.hook);
    const existingBodies = existing.map(c => c.body);
    const existingPrompts = existing.map(c => c.cover_prompt);

    // 根据类型生成新的
    if (type === 'title') {
        // 重新生成标题
        const titles = require('./angle_driven_title').generateTitlesBatch({}, 5, existingTitles);
        return titles[index] || titles[0];
    }

    if (type === 'hook') {
        const hooks = require('./angle_driven_hook').generateHooksBatch({}, 5, existingHooks);
        return hooks[index] || hooks[0];
    }

    if (type === 'body') {
        const bodies = require('./angle_driven_body').generateBodiesBatch({}, 3, existingBodies);
        return bodies[index] || bodies[0];
    }

    if (type === 'image_prompt') {
        const prompts = require('./image_prompt_generator').generateCoverPromptsBatch({}, 5, existingPrompts);
        return prompts[index] || prompts[0];
    }

    return null;
}

// 导出
module.exports = {
    checkBatchDuplication,
    regeneratePart,
    checkTitlePrefix,
    checkTitlePattern,
    checkHookStart,
    checkHookPattern,
    checkBodyStructure,
    checkImageScene,
    checkCardLayout,
    CHECK_DIMENSIONS
};

// 测试
if (require.main === module) {
    console.log('=== 去重检查 V2 测试 ===\n');

    // 模拟一批内容
    const mockContents = [
        {
            title: '我以前一直换粉底，后来发现',
            hook: '我之前一直以为是产品的问题',
            body: '我以前一直以为是产品的问题。\n后来发现是方法的问题。\n调整了顺序后好多了。\n现在一直在用这个方法。',
            cover_prompt: 'Casual iPhone snapshot in home, natural light'
        },
        {
            title: '我以前一直换粉底，其实不对',
            hook: '我之前也这么认为',
            body: '先说问题：在空调房待一天。\n原因：顺序没做对。\n选择方法：调整顺序。\n最后建议：方法比产品重要。',
            cover_prompt: 'Casual iPhone snapshot in home, natural light'
        },
        {
            title: '真的不是粉底不行，是方法错',
            hook: '我以前一直以为产品的问题',
            body: '个人情况：我是油皮。\n尝试经历：换过很多产品。\n最终选择：最后发现方法才对。\n适合谁：油皮姐妹。',
            cover_prompt: 'woman in office, checking makeup'
        },
        {
            title: '3步搞定!比之前省时间',
            hook: '后来改对了就轻松了',
            body: '结论：3步够用了。\n理由：简化流程。\n不适合谁：干皮。\n总结：简单有效。',
            cover_prompt: 'on vanity table, natural light'
        },
        {
            title: '下午才发现底妆的问题',
            hook: '下午照镜子的时候才意识到',
            body: '场景：下午补妆。\n问题：脸上已经斑驳。\n解决办法：调整前面的步骤。\n使用感受：好多了。',
            cover_prompt: 'in bathroom mirror, afternoon light'
        }
    ];

    console.log('--- 批量去重检查 ---');
    const result = checkBatchDuplication(mockContents);

    console.log(`\n整体分数: ${result.scores.overall}`);

    console.log('\n各维度分数:');
    for (const [dim, score] of Object.entries(result.scores)) {
        if (dim !== 'overall') {
            console.log(`  ${dim}: ${score}`);
        }
    }

    console.log(`\n撞车对数: ${result.duplicates.length}`);

    if (result.suggestions.length > 0) {
        console.log('\n重写建议:');
        for (const sg of result.suggestions) {
            console.log(`  ${sg.pair}:`);
            for (const t of sg.rewrite_targets) {
                console.log(`    - 索引${t.index}: 重写${t.target} (${t.reason})`);
            }
        }
    }
}