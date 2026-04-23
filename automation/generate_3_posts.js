/**
 * 生成 3 篇内容并准备好发布
 */

const fs = require('fs');
const path = require('path');

const { rewriteTo3Phrases } = require('./rewrite_angle_to_human_phrase');
const { generateTitlesBatch } = require('./angle_driven_title');
const { generateHooksBatch } = require('./angle_driven_hook');
const { generateBodiesBatch } = require('./angle_driven_body');
const { generateCoverPromptsBatch } = require('./image_prompt_generator');

// 痛点列表
const painPoints = [
    '油皮用什么粉底液不容易脱妆',
    '妆前保湿是喷喷雾还是湿敷好',
    '夏天底妆步骤要不要那么复杂'
];

console.log('===============================================');
console.log('生成 3 篇小红书内容');
console.log('===============================================\n');

const posts = [];

for (let i = 0; i < 3; i++) {
    const painPoint = painPoints[i];

    // 1. 获取3种说法
    const phrases = rewriteTo3Phrases(painPoint);

    // 2. 生成标题
    const titles = generateTitlesBatch(phrases, 5, posts.map(p => p.title));
    const title = titles[0];

    // 3. 生成首句
    const hooks = generateHooksBatch(phrases, 5, posts.map(p => p.hook));
    const hook = hooks[0];

    // 4. 生成正文
    const bodies = generateBodiesBatch(phrases.phrases[0], 3, posts.map(p => p.body));
    const body = bodies[0];

    // 5. 生成图片提示词
    const prompts = generateCoverPromptsBatch({ topic: painPoint }, 3, posts.map(p => p.image_prompt));
    const imagePrompt = prompts[0];

    const post = {
        title,
        hook,
        body,
        imagePrompt
    };

    posts.push(post);

    console.log(`========== 第 ${i+1} 篇 ==========`);
    console.log(`【标题】${title}`);
    console.log(`【首句】${hook}`);
    console.log(`【正文】${body.substring(0, 80)}...`);
    console.log(`【图片】${imagePrompt.substring(0, 50)}...`);
    console.log('');
}

// 保存到文件
const outputPath = path.join(__dirname, '..', 'assets', 'publish-3-posts', 'posts.json');
const outputDir = path.dirname(outputPath);

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(posts, null, 2), 'utf8');
console.log(`已保存到: ${outputPath}`);

console.log('\n===============================================');
console.log('准备好发布了！');
console.log('===============================================');