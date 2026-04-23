/**
 * 快速测试脚本 - 验证新版本模块能否正常工作
 */
const path = require('path');

// 测试1: 角度提炼
console.log('\n========== 测试1: 角度提炼 V2 ==========');
try {
    const { extractAngles, selectBestAngle, ANGLE_TYPES } = require('./extract_content_angle');

    const mockData = {
        keyword: '夏天油皮底妆',
        pain_points: [
            { question: '油皮用什么粉底液不容易脱妆', count: 10, hot_phrase: '油皮底妆' },
            { question: '妆前保湿是喷喷雾还是湿敷好', count: 8, hot_phrase: '妆前保湿' },
            { question: '夏天底妆步骤要不要那么复杂', count: 6, hot_phrase: '步骤太多' },
        ],
        hot_titles: [
            { title: '3步搞定夏天油皮底妆', likes: 1000 }
        ]
    };

    const angles = extractAngles(mockData);
    console.log(`✓ 提取了 ${angles.length} 个角度`);

    const best = selectBestAngle(angles);
    console.log(`✓ 最佳角度: ${best?.angle_name}`);
    console.log(`  类型: ${best?.angle_type}`);
    console.log(`  写作方向: ${best?.writing_direction}`);
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试2: 语义改写
console.log('\n========== 测试2: 语义改写 V2 ==========');
try {
    const { rewriteTo3Phrases, rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');

    const painPoint = '油皮用什么粉底液';
    const result = rewriteTo3Phrases(painPoint);

    console.log(`✓ 生成了 ${result.phrases.length} 种说法`);
    console.log(`  说法类型: ${result.phrase_type}`);
    for (const p of result.phrases) {
        console.log(`  - ${p.type}: ${p.rewritten_angle_statement?.substring(0, 20)}...`);
    }
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试3: 标题生成
console.log('\n========== 测试3: 标题生成 V5 ==========');
try {
    const { generateTitlesBatch, TITLE_STRATEGIES, getTitleDiversityScore } = require('./angle_driven_title');

    const mockPhrases = {
        phrases: [
            { type: '直接说重点', rewritten_angle_statement: '持妆的关键真不在于用什么粉底' },
            { type: '像自己经历过', rewritten_angle_statement: '我以前总以为换粉底就能解决' },
            { type: '带情绪感受', rewritten_angle_statement: '真的服了，之前一直改错方向了' }
        ]
    };

    const titles = generateTitlesBatch(mockPhrases, 5, []);
    console.log(`✓ 生成了 ${titles.length} 个标题`);

    for (let i = 0; i < titles.length; i++) {
        console.log(`  ${i + 1}. ${titles[i]}`);
    }

    const diversityScore = getTitleDiversityScore(titles);
    console.log(`  多样性分数: ${diversityScore}`);
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试4: 首句生成
console.log('\n========== 测试4: 首句生成 V4 ==========');
try {
    const { generateHooksBatch, HOOK_STRATEGIES, getHookDiversityScore } = require('./angle_driven_hook');

    const hooks = generateHooksBatch({}, 5, []);
    console.log(`✓ 生成了 ${hooks.length} 个首句`);

    for (let i = 0; i < hooks.length; i++) {
        console.log(`  ${i + 1}. ${hooks[i]}`);
    }

    const diversityScore = getHookDiversityScore(hooks);
    console.log(`  多样性分数: ${diversityScore}`);
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试5: 正文生成
console.log('\n========== 测试5: 正文生成 V7 ==========');
try {
    const { generateBodiesBatch, BODY_SKELETONS, getBodyDiversityScore } = require('./angle_driven_body');

    const mockAngle = {
        rewritten_angle_statement: '方法比产品重要',
        angle_type: '经验型',
        writing_direction: '经验型'
    };

    const bodies = generateBodiesBatch(mockAngle, 3, []);
    console.log(`✓ 生成了 ${bodies.length} 篇正文`);

    for (let i = 0; i < bodies.length; i++) {
        const snippet = bodies[i]?.substring(0, 50) || '';
        console.log(`  ${i + 1}. ${snippet}...`);
    }

    const diversityScore = getBodyDiversityScore(bodies);
    console.log(`  多样性分数: ${diversityScore}`);
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试6: 图片提示词生成
console.log('\n========== 测试6: 图片提示词生成 V2 ==========');
try {
    const { generateCoverPromptsBatch, IMAGE_STYLES, getImageDiversityScore } = require('./image_prompt_generator');

    const prompts = generateCoverPromptsBatch({ topic: '夏天油皮底妆' }, 3, []);
    console.log(`✓ 生成了 ${prompts.length} 组提示词`);

    for (let i = 0; i < prompts.length; i++) {
        const snippet = prompts[i]?.substring(0, 40) || '';
        console.log(`  ${i + 1}. ${snippet}...`);
    }

    const diversityScore = getImageDiversityScore(prompts);
    console.log(`  多样性分数: ${diversityScore}`);
} catch (e) {
    console.log(`✗ 错误: ${e.message}`);
}

// 测试7: 去重检查
console.log('\n========== 测试7: 去重检查 V2 ==========');
try {
    const { checkBatchDuplication, CHECK_DIMENSIONS } = require('./content_deduplication');

    const mockContents = [
        {
            title: '我以前一直换粉底，后来发现',
            hook: '我之前一直以为是产品的问题',
            body: '先说问题：在空调房待一天。\n原因分析：顺序没做对。\n选择方法：调整顺序。\n最后建议：方法比产品重要。',
            cover_prompt: 'Casual iPhone snapshot in home, natural light'
        },
        {
            title: '我以前一直换粉底，其实不对',
            hook: '我之前也这么认为',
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
            title: '下午，才发现底妆的问题',
            hook: '下午照镜子的时候才意识到',
            body: '场景：下午补妆。\n问题：脸上已经斑驳。\n解决办法：调整前面的步骤。\n使用感受：好多了。',
            cover_prompt: 'in bathroom mirror, afternoon light'
        },
        {
            title: '真的不是粉底不行',
            hook: '我以前一直以为产品的问题',
            body: '先说问题：在空调房待一天。\n原因分析：顺序没做对。\n选择方法：调整顺序。\n最后建议：方法比产品重要。',
            cover_prompt: 'Casual iPhone snapshot in home, natural light'
        }
    ];

    const result = checkBatchDuplication(mockContents);

    console.log(`✓ 检查完成`);
    console.log(`  整体分数: ${result.scores.overall}`);
    console.log(`  撞车对数: ${result.duplicates.length}`);

    if (result.suggestions.length > 0) {
        console.log('\n  重写建议:');
        for (const sg of result.suggestions.slice(0, 3)) {
            console.log(`    ${sg.pair}:`);
            for (const t of sg.rewrite_targets?.slice(0, 2)) {
                console.log(`      - 重写${t.target}: ${t.reason}`);
            }
        }
    }
} catch (e) {
    console.log(`�� 错误: ${e.message}`);
}

console.log('\n========== 测试完成 ==========\n');