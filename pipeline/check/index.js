/**
 * Pipeline Check Module
 * 标题检查 - 首句检查 - 正文质量 - 图片提示词检查 - 总质量闸门 - 定向重写
 * 输出详细质检分数
 */

const fs = require('fs');
const path = require('path');

/**
 * 检查标题是否和历史太像 - 返回详细分数
 */
function checkTitle(title, history = []) {
    const result = {
        pass: true,
        reason: '',
        prefixScore: 1.0,      // 标题前缀重复分
        structureScore: 1.0,   // 标题句式重复分
        duplicate: null
    };

    if (!title || history.length === 0) {
        return result;
    }

    const prefix = title.substring(0, 4);

    // 检查前缀重复
    const prefixMatch = history.filter(h => h.title_prefix === prefix);
    if (prefixMatch.length > 0) {
        result.pass = false;
        result.prefixScore = 0.2;
        result.reason = '标题前缀重复';
        result.duplicate = prefixMatch[0].title;
    }

    // 检查完全相同
    const exactMatch = history.filter(h => h.title === title);
    if (exactMatch.length > 0) {
        result.pass = false;
        result.prefixScore = 0;
        result.reason = '标题完全重复';
        result.duplicate = exactMatch[0].title;
    }

    // 检查句式骨架重复（通过关键词模式）
    const titlePatterns = ['是不是', '教你', '分享', '必看', '推荐'];
    let patternCount = 0;
    for (const p of titlePatterns) {
        if (title.includes(p)) patternCount++;
    }
    result.structureScore = patternCount > 1 ? 0.5 : 1.0;

    return result;
}

/**
 * 检查首句是否和历史太像 - 返回详细分数
 */
function checkHook(hook, history = []) {
    const result = {
        pass: true,
        reason: '',
        hookScore: 1.0,        // 首句重复分
        duplicate: null
    };

    if (!hook || history.length === 0) {
        return result;
    }

    const start = hook.substring(0, 6);

    const startMatch = history.filter(h => h.hook?.startsWith(start));
    if (startMatch.length > 0) {
        result.pass = false;
        result.hookScore = 0.3;
        result.reason = '首句开头重复';
        result.duplicate = startMatch[0].hook;
    }

    return result;
}

/**
 * 检查正文质量 - 返回详细分数
 */
function checkBody(body) {
    const result = {
        pass: true,
        reason: '',
        bodyStartScore: 1.0,   // 正文开头重复分
        bodySkeletonScore: 1.0 // 正文骨架重复分
    };

    if (!body) {
        return { pass: false, reason: '正文为空', bodyStartScore: 0, bodySkeletonScore: 0 };
    }

    const length = body.length;

    // 1. 长度检查
    if (length < 80) {
        return { pass: false, reason: '正文太短', length, bodyStartScore: 0, bodySkeletonScore: 0 };
    }

    if (length > 500) {
        return { pass: false, reason: '正文太长', length, bodyStartScore: 0, bodySkeletonScore: 0 };
    }

    // 2. 结构检查（太模板化）
    const lines = body.split('\n');
    const uniqueStarts = new Set(lines.map(l => l.substring(0, 10)));
    const uniqueRatio = uniqueStarts.size / lines.length;

    if (uniqueRatio < 0.5) {
        result.pass = false;
        result.bodySkeletonScore = 0.3;
        result.reason = `正文结构撞，独特开头率仅${Math.round(uniqueRatio * 100)}%`;
    } else {
        result.bodySkeletonScore = uniqueRatio;
    }

    // 3. 检查正文开头是否雷同
    const firstLine = lines[0] || '';
    const commonStarts = ['先说问题', '夏天底妆', '我之前', '早上赶时间', '一直以为是', '3步搞定', '是不是经常', '只需要3步'];
    let startMatchCount = 0;
    for (const s of commonStarts) {
        if (firstLine.includes(s)) startMatchCount++;
    }
    result.bodyStartScore = startMatchCount > 2 ? 0.4 : 1.0 - (startMatchCount * 0.2);

    // 4. 内容检查（太空）
    const keywords = ['很好', '超级', '绝对', '完美', '最棒'];
    const marketingCount = keywords.filter(k => body.includes(k)).length;
    if (marketingCount > 2) {
        result.warning = '可能有营销感';
    }

    return result;
}

/**
 * 检查图片提示词是否太像 - 返回详细分数
 */
function checkImagePrompt(prompts, history = []) {
    const result = {
        pass: true,
        reason: '',
        imagePromptScore: 1.0  // 图片提示词重复分
    };

    const coverPrompt = prompts?.cover_prompt || '';
    if (!coverPrompt || history.length === 0) {
        return result;
    }

    // 检查主场景词
    const scene = coverPrompt.split(',')[0];

    const sceneMatch = history.filter(h => h.image_prompt?.startsWith(scene));
    if (sceneMatch.length > 0) {
        result.pass = false;
        result.imagePromptScore = 0.3;
        result.reason = '图片场景重复';
    }

    return result;
}

/**
 * 检查同一批内容是否像一个模板 - 返回详细分数
 */
function checkBatchSimilarity(posts) {
    const result = {
        pass: true,
        reason: '',
        titlePrefixScore: 1.0,    // 批量标题前缀重复分
        hookStartScore: 1.0,      // 批量首句开头重复分
        bodyIntroScore: 1.0,      // 批量正文开头重复分
        skeletonScore: 1.0        // 批量正文骨架重复分
    };

    if (!posts || posts.length < 2) {
        return result;
    }

    // 1. 检查标题前缀多样性
    const titlePrefixes = posts.map(p => p.title?.substring(0, 4)).filter(Boolean);
    const uniqueTitlePrefixes = new Set(titlePrefixes);
    result.titlePrefixScore = uniqueTitlePrefixes.size / posts.length;

    if (result.titlePrefixScore < 0.6) {
        result.pass = false;
        result.reason += '标题前缀重复; ';
    }

    // 2. 检查首句开头多样性
    const hookStarts = posts.map(p => p.hook?.substring(0, 6)).filter(Boolean);
    const uniqueHookStarts = new Set(hookStarts);
    result.hookStartScore = uniqueHookStarts.size / posts.length;

    if (result.hookStartScore < 0.6) {
        result.pass = false;
        result.reason += '首句开头重复; ';
    }

    // 3. 检查正文开头多样性
    const bodyIntros = posts.map(p => {
        const firstLine = p.body?.split('\n')[0] || '';
        return firstLine.substring(0, 8);
    }).filter(Boolean);
    const uniqueBodyIntros = new Set(bodyIntros);
    result.bodyIntroScore = uniqueBodyIntros.size / posts.length;

    if (result.bodyIntroScore < 0.6) {
        result.pass = false;
        result.reason += '正文开头重复; ';
    }

    // 4. 检查正文骨架多样性
    const skeletons = posts.map(p => p.body_skeleton).filter(Boolean);
    const uniqueSkeletons = new Set(skeletons);
    result.skeletonScore = uniqueSkeletons.size / posts.length;

    if (result.skeletonScore < 0.6) {
        result.pass = false;
        result.reason += '正文骨架重复; ';
    }

    result.reason = result.reason.trim().replace(/; $/, '');

    return result;
}

/**
 * 质量闸门 - 返回详细分数
 */
function qualityGate(post, history = []) {
    const imagePrompts = {
        cover_prompt: post.cover_prompt,
        card1_prompt: post.card1_prompt,
        card2_prompt: post.card2_prompt
    };

    const checks = {
        title: checkTitle(post.title, history),
        hook: checkHook(post.hook, history),
        body: checkBody(post.body),
        image: checkImagePrompt(imagePrompts, history)
    };

    let allPass = true;
    const failed = [];

    for (const [key, result] of Object.entries(checks)) {
        if (!result.pass) {
            allPass = false;
            failed.push({ check: key, reason: result.reason, ...result });
        }
    }

    // 计算各项详细分数
    const scores = {
        titlePrefixScore: checks.title.prefixScore,           // 标题前缀重复分
        titleStructureScore: checks.title.structureScore,     // 标题句式重复分
        hookScore: checks.hook.hookScore,                     // 首句重复分
        bodyStartScore: checks.body.bodyStartScore,           // 正文开头重复分
        bodySkeletonScore: checks.body.bodySkeletonScore,     // 正文骨架重复分
        imagePromptScore: checks.image.imagePromptScore       // 图片提示词重复分
    };

    return {
        pass: allPass,
        checks,
        failed,
        canRetry: failed.length > 0 && failed.length <= 2,
        scores  // 详细分数
    };
}

/**
 * 批量质检 - 返回详细分数
 */
function qualityGateBatch(posts, history = []) {
    const results = [];

    for (const post of posts) {
        results.push(qualityGate(post, history));
    }

    // 批量相似性检查
    const batchCheck = checkBatchSimilarity(posts);

    // 汇总分数
    const summary = {
        totalPosts: posts.length,
        passedPosts: results.filter(r => r.pass).length,
        failedPosts: results.filter(r => !r.pass).length,

        // 详细分数
        titlePrefixScore: batchCheck.titlePrefixScore,
        titleStructureScore: results.reduce((sum, r) => sum + (r.scores?.titleStructureScore || 0), 0) / posts.length,
        hookScore: batchCheck.hookStartScore,
        bodyStartScore: batchCheck.bodyIntroScore,
        bodySkeletonScore: batchCheck.skeletonScore,
        imagePromptScore: results.reduce((sum, r) => sum + (r.scores?.imagePromptScore || 0), 0) / posts.length,

        // 历史重复分（基于history_memory）
        historyScore: history.length > 0 ? Math.min(history.length / 100, 1.0) : 1.0,

        // 批次检查结果
        batchCheck
    };

    return {
        individual: results,
        summary,
        batchCheck
    };
}

/**
 * 定向重写：哪块有问题只重写哪块
 */
function regeneratePart(post, failedChecks, material, history = {}) {
    const regenerate = {
        title: () => {
            const generate = require('../generate');
            const result = generate.generateTitle(material, {
                avoidPrefixes: history.map(h => h.title_prefix)
            });
            return { ...post, title: result.title, title_strategy: result.strategy };
        },
        hook: () => {
            const generate = require('../generate');
            const result = generate.generateHook(material, {
                avoidStarts: history.map(h => h.hook?.substring(0, 6))
            });
            return { ...post, hook: result.hook, hook_strategy: result.strategy };
        },
        body: () => {
            const generate = require('../generate');
            const result = generate.generateBody(material);
            return {
                ...post,
                body: result.body,
                body_skeleton: result.skeleton,
                intro_pattern: result.intro_pattern
            };
        },
        image: () => {
            const generate = require('../generate');
            const result = generate.generateImagePrompts(material);
            return {
                ...post,
                cover_prompt: result.cover_prompt,
                cover_style: result.cover_style,
                cover_angle: result.cover_angle,
                cover_keywords: result.cover_keywords,
                card1_prompt: result.card1_prompt,
                card1_style: result.card1_style,
                card1_keywords: result.card1_keywords,
                card2_prompt: result.card2_prompt,
                card2_style: result.card2_style,
                card2_keywords: result.card2_keywords
            };
        }
    };

    if (failedChecks.length === 1 && failedChecks[0].check === 'title') {
        return regenerate.title();
    }

    // 多个问题，逐步重写
    let newPost = { ...post };
    for (const failed of failedChecks) {
        if (regenerate[failed.check]) {
            newPost = regenerate[failed.check]();
        }
    }

    return newPost;
}

/**
 * 质量检查循环
 */
function qualityCheckLoop(post, material, history = {}) {
    let attempt = 0;
    const maxAttempts = 3;
    let currentPost = { ...post };

    while (attempt < maxAttempts) {
        attempt++;
        console.log(`\n质检尝试 ${attempt}/${maxAttempts}`);

        const result = qualityGate(currentPost, history);

        if (result.pass) {
            console.log('质检通过!');
            // 打印详细分数
            console.log('详细质检分数:');
            console.log(`  标题前缀重复分: ${result.scores?.titlePrefixScore || 'N/A'}`);
            console.log(`  标题句式重复分: ${result.scores?.titleStructureScore || 'N/A'}`);
            console.log(`  首句重复分: ${result.scores?.hookScore || 'N/A'}`);
            console.log(`  正文开头重复分: ${result.scores?.bodyStartScore || 'N/A'}`);
            console.log(`  正文骨架重复分: ${result.scores?.bodySkeletonScore || 'N/A'}`);
            console.log(`  图片提示词重复分: ${result.scores?.imagePromptScore || 'N/A'}`);

            return { post: currentPost, pass: true, attempts: attempt, scores: result.scores };
        }

        console.log(`质检失败: ${result.failed.map(f => f.reason).join(', ')}`);

        if (!result.canRetry || attempt >= maxAttempts) {
            console.log('无法重试，质检失败');
            return { post: currentPost, pass: false, attempts: attempt, failed: result.failed, scores: result.scores };
        }

        console.log('定向重写中...');
        currentPost = regeneratePart(
            currentPost,
            result.failed.map(f => f.check),
            material,
            history
        );
    }

    return { post: currentPost, pass: false, attempts: attempt, failed: [], scores: {} };
}

// 导出
module.exports = {
    checkTitle,
    checkHook,
    checkBody,
    checkImagePrompt,
    checkBatchSimilarity,
    qualityGate,
    qualityGateBatch,  // 新增批量质检
    regeneratePart,
    qualityCheckLoop
};

if (require.main === module) {
    console.log('Check Module Ready');
}