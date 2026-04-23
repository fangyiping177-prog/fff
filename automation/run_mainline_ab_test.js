/**
 * A/B 样稿测试脚本
 * 连续生成 5 篇样稿，用于内部验收
 */

const fs = require('fs');
const path = require('path');

// 引入模块
const { rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');
const { generateNaturalTitle } = require('./angle_driven_title');
const { generateNaturalHook } = require('./angle_driven_hook');
const { generateSceneBasedBody } = require('./angle_driven_body');
const { checkTitle, checkHook, checkBody, checkAll } = require('./content_naturalness_check');

/**
 * 生成一批（带重试）
 */
function generateBatchItem(painPoint, topic, retryCount = 0) {
    if (retryCount > 5) return null;

    // 1. 语义改写
    const humanAngle = rewriteToHumanAngle(painPoint);

    // 2. 生成标题
    const title = generateNaturalTitle(humanAngle, painPoint);

    // 3. 生成首句
    const hook = generateNaturalHook(humanAngle, painPoint);

    // 4. 生成正文
    const body = generateSceneBasedBody(humanAngle, topic);

    // 5. 检查
    const check = checkAll(title, hook, body, painPoint);

    // 如果 FAIL，递归重试
    if (!check.overall.includes('PASS') && retryCount < 5) {
        return generateBatchItem(painPoint, topic, retryCount + 1);
    }

    return {
        raw_pain_point: painPoint,
        rewritten_angle_statement: humanAngle.rewritten_angle_statement,
        title,
        title_check: check.title.suggestion,
        hook,
        hook_check: check.hook.suggestion,
        body,
        body_check: check.body.suggestion,
        overall_check: check.overall,
        retry_count: retryCount
    };
}

/**
 * 批次级去重检查
 */
function batchDeduplicate(items) {
    const results = [];
    const titlePrefixes = {};
    const hookPrefixes = {};

    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const titlePrefix = item.title.substring(0, 8);
        const hookPrefix = item.hook.substring(0, 10);

        // 检查标题重复
        if (titlePrefixes[titlePrefix]) {
            console.log(`[去重] 标题重复: ${titlePrefix}`);
            // 标记需要重生
            item.title_duplicate = true;
        } else {
            titlePrefixes[titlePrefix] = i + 1;
        }

        // 检查首句重复
        if (hookPrefixes[hookPrefix]) {
            console.log(`[去重] 首句重复: ${hookPrefix}`);
            item.hook_duplicate = true;
        } else {
            hookPrefixes[hookPrefix] = i + 1;
        }

        results.push(item);
    }

    return {
        items: results,
        titleDuplicates: Object.keys(titlePrefixes).length < items.length,
        hookDuplicates: Object.keys(hookPrefixes).length < items.length,
        titleDupCount: items.length - Object.keys(titlePrefixes).length,
        hookDupCount: items.length - Object.keys(hookPrefixes).length
    };
}

/**
 * 主函数
 */
function main() {
    // 准备 5 个不同的 pain points
    const painPoints = [
        '油皮用什么粉底液',
        '妆前保湿喷雾好还是湿敷好',
        '步骤太多太麻烦',
        '以为换粉底就能解决出油',
        '下午脸发黄怎么办'
    ];

    const topic = '夏天油皮底妆';

    console.log('='.repeat(60));
    console.log('A/B 样稿测试 - 连续生成 5 篇');
    console.log('='.repeat(60));
    console.log('');

    // 生成 5 篇
    const items = [];
    for (let i = 0; i < painPoints.length; i++) {
        const item = generateBatchItem(painPoints[i], topic);
        if (item) {
            items.push(item);
        }
    }

    // 批次去重
    const batchResult = batchDeduplicate(items);

    // 输出结果
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const dupMark = item.title_duplicate || item.hook_duplicate ? ' [需重生]' : '';

        console.log(`========== 第 ${i + 1} 篇 ==========`);
        console.log(`* 标题: ${item.title}`);
        console.log(`  检查: ${item.title_check}`);
        console.log(`* 首句: ${item.hook}`);
        console.log(`  检查: ${item.hook_check}`);
        console.log(`* 正文前2段:`);
        const bodyLines = item.body.split('\n\n').slice(0, 2);
        for (const line of bodyLines) {
            console.log(`  ${line}`);
        }
        console.log(`  正文检查: ${item.body_check}`);
        console.log(`* 自然度: ${item.overall_check}${dupMark}`);
        console.log('');
    }

    console.log('='.repeat(60));
    console.log('批次去重结果:');
    console.log(`  标题前缀重复: ${batchResult.titleDupCount} 对`);
    console.log(`  首句前缀重复: ${batchResult.hookDupCount} 对`);
    console.log('='.repeat(60));
}

main();