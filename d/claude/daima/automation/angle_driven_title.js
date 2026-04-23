/**
 * 角度驱动的标题生成器 v4 - 避免公式感
 * "具体对象 + 场景/发现"的自然句
 */

const fs = require('fs');
const path = require('path');

// 骨架（用于黑名单检查）
const skeletonPath = path.join(__dirname, 'skills', 'xhs-title-skeleton.json');
const skeletons = JSON.parse(fs.readFileSync(skeletonPath, 'utf8'));
const BLACK_LIST = skeletons.black_list || [];

/**
 * 自然叙述式标题模板
 * 不再有公式拼接，只有人话
 */
const TITLE_TEMPLATES = [
    // 我以前句式
    "我以前一直换粉底，后来才发现底妆撑不住根本不是它的問題",
    "我以前一直以为是粉底的问题，后来发现搞错了",
    "我以前经常下午脱妆，后来才明白问题出在哪里",

    // 到XX才发现句式
    "到下午才发现，真正让脸发灰的不是出油",
    "到晚上照镜子才明白，之前都误会粉底了",
    "到下午才发现，空调房待一天脸部会发灰的真正原因",

    // 以后才意识到句式
    "空调房坐久了以后，我才意识到底妆难看不一定是粉底的问题",
    "后来我才意识到，我一直改错地方了",
    "有次下午照镜子之后，我才明白问题不在粉底",

    // 真的不是句式
    "真的不是粉底不行，是方法没用对",
    "真的不是产品问题，是顺序搞错了",
    "真的不是东西不好，是前面几步做错了",

    // 居然是句式（谨慎用）
    "居然是上妆顺序的问题，我之前一直搞错了",
    "居然不是粉底的问题，居然是手法问题"
];

/**
 * 提取元素
 */
function extractElements(humanAngle) {
    const { rewritten_angle_statement, human_experience_line, scene_line, soft_conclusion } = humanAngle;

    // 从改写语句提取核心
    let core = soft_conclusion || '';
    if (core.length > 10) core = core.substring(0, 10);

    // 场景
    let sceneDesc = scene_line.replace('，', '').trim();
    if (sceneDesc.length > 8) sceneDesc = sceneDesc.substring(0, 8);

    return { core, sceneDesc };
}

/**
 * 检查是否有禁用词
 */
function hasForbidden(text) {
    const forbidden = ['+', '=', '-', '亲测有效', '亲测', '公式', '。。'];
    return forbidden.some(f => text.includes(f));
}

/**
 * 生成自然标题
 */
function generateNaturalTitle(humanAngle, rawPainPoint) {
    const elements = extractElements(humanAngle);
    let attempts = 0;
    let title = '';

    while (attempts < 30) {
        // 随机选模板
        const template = TITLE_TEMPLATES[Math.floor(Math.random() * TITLE_TEMPLATES.length)];
        title = template;

        // 简单清理
        title = title.replace(/。。/g, '。');
        title = title.trim();

        // 检查禁用词
        if (!hasForbidden(title)) {
            // 检查黑名单
            const inBlacklist = BLACK_LIST.some(word => title.includes(word));
            if (!inBlacklist && title.length > 8 && title.length < 28) {
                break;
            }
        }

        attempts++;
    }

    // 保底：如果都失败，用最简单的
    if (attempts >= 30 || hasForbidden(title)) {
        const { core } = elements;
        title = `我以前一直${rawPainPoint.substring(0, 6)}，后来发现${core}`;
    }

    return title;
}

module.exports = { generateNaturalTitle };

if (require.main === module) {
    const { rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');

    const tests = ['油皮用什么粉底液', '妆前保湿方法'];
    console.log('=== 标题生成 v4 测试 ===\n');

    for (const painPoint of tests) {
        const humanAngle = rewriteToHumanAngle(painPoint);
        const title = generateNaturalTitle(humanAngle, painPoint);
        console.log(`痛点: ${painPoint}`);
        console.log(`标题: ${title}`);
        console.log('');
    }
}