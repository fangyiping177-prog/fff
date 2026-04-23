/**
 * 角度驱动的首句生成器 v3 - 人话开场
 * 不再用固定口头禅
 */

const fs = require('fs');
const path = require('path');

/**
 * 人话开场模板
 * 避免固定口头禅
 */
const HOOK_TEMPLATES = [
    // 我以前句式
    "我以前真的是一有问题就先怪粉底。",
    "我以前一直以为是自己没选对护肤品。",
    "我以前真的是踩了这个坑好久。",

    // 这件事句式
    "这件事我之前一直没想明白，直到有次下午照镜子才发现不对。",
    "这件事我之前误会了很久。",
    "这件事真的困扰我挺长时间的。",

    // 我后来句式
    "我后来才意识到，我一直改错地方了。",
    "我后来发现，问题根本不在产品上。",
    "我后来才搞明白，原来是这个顺序没做对。",

    // 居然句式
    "居然是手法问题，我之前一直以为是产品不行。",
    "居然是前面几步的问题，我居然都没注意到。",
    "居然是这个原因，我之前完全搞错了。",

    // 无意中句式
    "无意中试了这个方法，没想到真的管用。",
    "无意中发现的，真的比之前的方法管用。",
    "无意中试了一下，效果居然不错。"
];

/**
 * 提取首句元素
 */
function extractHookElements(humanAngle) {
    const { human_experience_line, scene_line, soft_conclusion } = humanAngle;

    // A: 精简经历
    let A = human_experience_line.replace('我以前', '').replace('之前', '').trim();
    if (A.length > 8) A = A.substring(0, 8);

    // scene: 场景
    let scene = scene_line.replace('的时候', '').trim();
    if (scene.length > 8) scene = scene.substring(0, 8);

    // conclusion: 结论
    let conclusion = soft_conclusion || '';

    return { A, scene, conclusion };
}

/**
 * 检查是否用了固定口头禅黑名单
 */
function hasFixedPhrase(text) {
    const blackList = [
        '说多了都是泪',
        '真的受够了',
        '想来问问',
        '你们都是怎么解决的',
        '我真的踩坑很久',
        '你们也可以试试'
    ];
    return blackList.some(phrase => text.includes(phrase));
}

/**
 * 生成自然首句
 */
function generateNaturalHook(humanAngle, rawPainPoint) {
    const elements = extractHookElements(humanAngle);
    let attempts = 0;
    let hook = '';

    while (attempts < 30) {
        // 随机选模板
        const template = HOOK_TEMPLATES[Math.floor(Math.random() * HOOK_TEMPLATES.length)];
        hook = template;

        // 清理
        hook = hook.replace(/。。/g, '。');
        hook = hook.trim();

        // 检查固定口头禅
        if (!hasFixedPhrase(hook) && hook.length > 6 && hook.length < 35) {
            break;
        }

        attempts++;
    }

    // 保底
    if (attempts >= 30 || hasFixedPhrase(hook)) {
        const { scene, A } = elements;
        hook = `我以前${A}，后来发现${scene}的时候不太对。`;
    }

    return hook;
}

module.exports = { generateNaturalHook };

if (require.main === module) {
    const { rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');

    const tests = ['油皮用什么粉底液', '妆前保湿方法'];
    console.log('=== 首句生成 v3 测试 ===\n');

    for (const painPoint of tests) {
        const humanAngle = rewriteToHumanAngle(painPoint);
        const hook = generateNaturalHook(humanAngle, painPoint);
        console.log(`痛点: ${painPoint}`);
        console.log(`首句: ${hook}`);
        console.log('');
    }
}