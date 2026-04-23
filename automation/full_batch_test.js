/**
 * 完整的一批内容生成测试
 */

console.log('===============================================');
console.log('完整测试: 生成 5 篇内容 + 检查');
console.log('===============================================\n');

// 引入模块
const { extractAngles, selectBestAngle } = require('./extract_content_angle');
const { rewriteTo3Phrases } = require('./rewrite_angle_to_human_phrase');
const { generateTitlesBatch, getTitleDiversityScore } = require('./angle_driven_title');
const { generateHooksBatch, getHookDiversityScore } = require('./angle_driven_hook');
const { generateBodiesBatch, getBodyDiversityScore } = require('./angle_driven_body');
const { generateCoverPromptsBatch, getImageDiversityScore } = require('./image_prompt_generator');
const { checkBatchDuplication } = require('./content_deduplication');

// 模拟 normalized 数据
const mockData = {
    keyword: '夏天油皮底妆',
    pain_points: [
        { question: '油皮用什么粉底液不容易脱妆', count: 10, hot_phrase: '油皮底妆' },
        { question: '妆前保湿是喷喷雾还是湿敷好', count: 8, hot_phrase: '妆前保湿' },
        { question: '夏天底妆步骤要不要那么复杂', count: 6, hot_phrase: '步骤太多' },
        { question: '是不是换粉底就能解决出油', count: 5, hot_phrase: '换粉底' },
        { question: '如何快速搞定底妆出门', count: 4, hot_phrase: '快速' }
    ],
    hot_titles: [
        { title: '3步搞定夏天油皮底妆', likes: 1000 },
        { title: '油皮 vs 干皮粉底测评', likes: 800 }
    ]
};

// 1. 提取角度
console.log('=== 步骤1: 角度提炼 ===');
const angles = extractAngles(mockData);
console.log(`提取了 ${angles.length} 个角度\n`);

// 2. 语义改写 - 生成3种说法
console.log('=== 步骤2: 语义改写 (3种说法) ===');
const painPoint = mockData.pain_points[0].question;
const phrases3 = rewriteTo3Phrases(painPoint);
console.log(`痛点: ${painPoint}`);
console.log('生成了3种说法:');
for (const p of phrases3.phrases) {
    console.log(`  [${p.type}] ${p.rewritten_angle_statement}`);
}
console.log();

// 3. 批量生成标题
console.log('=== 步骤3: 批量生成标题 (5个) ===');
const titles = generateTitlesBatch(phrases3, 5, []);
for (let i = 0; i < titles.length; i++) {
    console.log(`  ${i + 1}. ${titles[i]}`);
}
console.log(`标题多样性分数: ${getTitleDiversityScore(titles)}\n`);

// 4. 批量生成首句
console.log('=== 步骤4: 批量生成首句 (5个) ===');
const hooks = generateHooksBatch(phrases3, 5, []);
for (let i = 0; i < hooks.length; i++) {
    console.log(`  ${i + 1}. ${hooks[i]}`);
}
console.log(`首句多样性分数: ${getHookDiversityScore(hooks)}\n`);

// 5. 批量生成正文
console.log('=== 步骤5: 批量生成正文 (5篇) ===');
const bodies = generateBodiesBatch({}, 5, []);
for (let i = 0; i < bodies.length; i++) {
    const snippet = bodies[i]?.substring(0, 40) + '...';
    console.log(`  ${i + 1}. ${snippet}`);
}
console.log(`正文多样性分数: ${getBodyDiversityScore(bodies)}\n`);

// 6. 批量生成图片提示词
console.log('=== 步骤6: 批量生成图片提示词 (5组) ===');
const prompts = generateCoverPromptsBatch({ topic: mockData.keyword }, 5, []);
for (let i = 0; i < prompts.length; i++) {
    const snippet = prompts[i]?.substring(0, 50) + '...';
    console.log(`  ${i + 1}. ${snippet}`);
}
console.log(`图片多样性分数: ${getImageDiversityScore(prompts)}\n`);

// 7. 去重检查
console.log('=== 步骤7: 去重检查 ===');
const contents = [];
for (let i = 0; i < 5; i++) {
    contents.push({
        title: titles[i],
        hook: hooks[i],
        body: bodies[i],
        cover_prompt: prompts[i]
    });
}

const dupResult = checkBatchDuplication(contents);
console.log(`\n整体分数: ${dupResult.scores.overall}/100`);
console.log(`撞车对数: ${dupResult.duplicates.length}`);

if (dupResult.suggestions.length > 0) {
    console.log('\n需要重写的对:');
    for (const sg of dupResult.suggestions) {
        console.log(`  ${sg.pair}:`);
        for (const t of sg.rewrite_targets?.slice(0, 2)) {
            console.log(`    - 重写${t.target}: ${t.reason}`);
        }
    }
}

console.log('\n===============================================');
console.log('测试完成!');
console.log('===============================================');