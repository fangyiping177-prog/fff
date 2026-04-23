/**
 * 完整的一批内容生成测试 - V2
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

// 1. 批量生成标题（不同痛点）
console.log('=== 标题 (5个) ===');
const allTitles = [];
const painPoints = mockData.pain_points.slice(0, 5);

for (let i = 0; i < 5; i++) {
    const pp = painPoints[i];
    const phrases = rewriteTo3Phrases(pp.question);
    const titles = generateTitlesBatch(phrases, 5, allTitles);
    const title = titles[0];
    allTitles.push(title);
    console.log(`  ${i + 1}. ${title}`);
}
console.log(`多样性分数: ${getTitleDiversityScore(allTitles)}\n`);

// 2. 批量生成首句
console.log('=== 首句 (5个) ===');
const allHooks = [];
for (let i = 0; i < 5; i++) {
    const pp = painPoints[i];
    const phrases = rewriteTo3Phrases(pp.question);
    const hooks = generateHooksBatch(phrases, 5, allHooks);
    const hook = hooks[0];
    allHooks.push(hook);
    console.log(`  ${i + 1}. ${hook}`);
}
console.log(`多样性分数: ${getHookDiversityScore(allHooks)}\n`);

// 3. 批量生成正文
console.log('=== 正文 (5篇摘要) ===');
const allBodies = [];
for (let i = 0; i < 5; i++) {
    const pp = painPoints[i];
    const phrases = rewriteTo3Phrases(pp.question);
    const bodies = generateBodiesBatch(phrases.phrases[0], 3, allBodies);
    const body = bodies[0];
    allBodies.push(body);
    console.log(`  ${i + 1}. ${body.substring(0, 50)}...`);
}
console.log(`多样性分数: ${getBodyDiversityScore(allBodies)}\n`);

// 4. 批量生成图片提示词
console.log('=== 图片提示词 (5组摘要) ===');
const allPrompts = [];
for (let i = 0; i < 5; i++) {
    const pp = painPoints[i];
    const prompts = generateCoverPromptsBatch({ topic: pp.question }, 5, allPrompts);
    const prompt = prompts[0];
    allPrompts.push(prompt);
    console.log(`  ${i + 1}. ${prompt.substring(0, 55)}...`);
}
console.log(`多样性分数: ${getImageDiversityScore(allPrompts)}\n`);

// 5. 去重检查
console.log('=== 去重检查 ===');
const contents = [];
for (let i = 0; i < 5; i++) {
    contents.push({
        title: allTitles[i],
        hook: allHooks[i],
        body: allBodies[i],
        cover_prompt: allPrompts[i]
    });
}

const dupResult = checkBatchDuplication(contents);
console.log(`\n整体分数: ${dupResult.scores.overall}/100`);
console.log(`撞车对数: ${dupResult.duplicates.length}`);

if (dupResult.suggestions.length > 0) {
    console.log('\n需要重写的对:');
    for (const sg of dupResult.suggestions.slice(0, 5)) {
        console.log(`  ${sg.pair}:`);
        for (const t of sg.rewrite_targets?.slice(0, 2)) {
            console.log(`    - 重写${t.target}: ${t.reason}`);
        }
    }
}

console.log('\n===============================================');
console.log('测试完成!');
console.log('===============================================');