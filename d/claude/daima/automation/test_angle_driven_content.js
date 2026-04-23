/**
 * 角度驱动文案生成 - 验证测试 v5
 * 3套完整结果 + 业务化lint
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
 * 生成一套内容（带重试）
 */
function generateOneSet(painPoint, topic, retryCount = 0) {
    if (retryCount > 3) {
        return null;
    }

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

    // 如果 FAIL 且还有重试次数，递归重试
    if (!check.overall.includes('PASS') && retryCount < 3) {
        return generateOneSet(painPoint, topic, retryCount + 1);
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
        failed_items: check.failedItems,
        retry_count: retryCount
    };
}

/**
 * 主测试
 */
function main() {
    const dataPath = path.join(__dirname, '..', 'knowledge-output', '夏天油皮底妆-normalized-1776619543410.json');
    const normalizedData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    console.log('============================================================');
    console.log('主题: ' + normalizedData.keyword);
    console.log('============================================================');
    console.log('');

    // 准备3个不同的 pain point 组合
    // 用现有数据创造3个不同角度
    const basePainPoints = [
        normalizedData.pain_points[0]?.question || '油皮用什么粉底液',
        normalizedData.pain_points[1]?.question || '妆前保湿方法'
    ];

    // 第3个 angle 用误区类
    const extraPainPoints = [
        '以为换粉底就能解决出油',
        '步骤太多太麻烦'
    ];

    const allPainPoints = [...basePainPoints, extraPainPoints[0]];

    for (let i = 0; i < 3; i++) {
        const painPoint = allPainPoints[i];
        const result = generateOneSet(painPoint, normalizedData.keyword);

        if (!result) {
            console.log(`第 ${i + 1} 套: 生成失败\n`);
            continue;
        }

        console.log(`========== 第 ${i + 1} 套 ==========`);
        console.log('');
        console.log(`* raw_pain_point`);
        console.log(result.raw_pain_point);
        console.log('');
        console.log(`* rewritten_angle_statement`);
        console.log(result.rewritten_angle_statement);
        console.log('');
        console.log(`* 标题`);
        console.log(result.title);
        console.log(`  检查: ${result.title_check}`);
        console.log('');
        console.log(`* 首句`);
        console.log(result.hook);
        console.log(`  检查: ${result.hook_check}`);
        console.log('');
        console.log(`* 正文`);
        console.log(result.body);
        console.log(`  检查: ${result.body_check}`);
        console.log('');
        console.log(`* 自然度检查结果: ${result.overall_check}`);
        if (result.failed_items && result.failed_items.length > 0) {
            console.log(`* 失败项: ${result.failed_items.join(', ')}`);
        }
        console.log('');
        console.log('-'.repeat(60));
        console.log('');
    }
}

main();