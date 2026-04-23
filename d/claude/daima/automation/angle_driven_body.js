/**
 * 正文生成器 v6
 * 四段式、场景化、不过度营销
 */

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function analyzeSceneType(sceneLine) {
    const text = String(sceneLine || '');
    if (text.includes('下午') || text.includes('晚上')) return 'afternoon';
    if (text.includes('早上') || text.includes('出门')) return 'morning';
    if (text.includes('空调') || text.includes('办公室')) return 'office';
    if (text.includes('补妆')) return 'touchup';
    return 'general';
}

function cleanSentence(text) {
    return String(text || '').replace(/[。！？!?，,；;：:]+$/g, '').trim();
}

function generateOpening(sceneType, sceneLine) {
    const line = cleanSentence(sceneLine);
    const openings = {
        afternoon: [
            `下午照镜子的时候，我才发现${line || '妆面已经有点撑不住了'}。`,
            `到了下午再看脸上的状态，才意识到${line || '问题不是临时补妆能解决的'}。`,
            `傍晚准备补妆那会儿，我一下就看出来${line || '前面那几步其实已经做偏了'}。`
        ],
        morning: [
            `早上刚出门的时候还没觉得，过了一会儿就发现${line || '妆面开始不太稳'}。`,
            `早上赶着出门那会儿没多想，结果很快就看出来${line || '脸上的状态不对了'}。`,
            `明明早上上妆时看着还行，到了通勤路上就发现${line || '妆面已经开始变了'}。`
        ],
        office: [
            `在空调房待久了以后，我慢慢发现${line || '脸上的问题会被放大'}。`,
            `办公室里坐了半天，再照镜子时就知道${line || '前面的做法还是太想当然了'}。`,
            `空调房这种环境最容易露馅，我也是后来才发现${line || '妆面不稳不是单纯出油'}。`
        ],
        touchup: [
            `补妆的时候最容易看清问题，我那天就是在镜子前发现${line || '脸上的状态已经不对了'}。`,
            `拿起粉饼准备补的时候，我才意识到${line || '问题其实不是补妆本身'}。`,
            `一补妆就能看出前面哪里没做好，我也是那时候才发现${line || '真正拖后腿的是前置步骤'}。`
        ],
        general: [
            `这件事我真的是反复遇到，后来才慢慢看出来${line || '问题不在我原来以为的地方'}。`,
            `之前每次都觉得是小问题，后来才发现${line || '其实前面已经埋下了原因'}。`,
            `我以前老觉得只是当天状态不好，后来才知道${line || '不是这么简单'}。`
        ]
    };

    return randomItem(openings[sceneType] || openings.general);
}

function generateMisstep(angleType, experienceLine) {
    const line = cleanSentence(experienceLine);

    const byType = {
        '轻反转型': [
            `我之前一直把重点放在补得够不够、涂得厚不厚上，${line || '结果越折腾越不服帖'}。`,
            `那时候总觉得多做一点总没错，${line || '后来才知道太满反而更容易出问题'}。`,
            `我以前是典型的哪里不稳就往哪里加，${line || '现在回头看其实是方向错了'}。`
        ],
        '场景型': [
            `以前我总跟着别人把步骤做得很满，但对我来说步骤一多反而更容易乱。`,
            `赶时间的时候我最容易照着流程硬套，结果每一步都做了，脸上的状态反而更不稳定。`,
            `我原来总以为完整流程才安心，后来才发现不适合自己的步骤留太多也没意义。`
        ],
        '误区型': [
            `我以前最常做的事就是先怪产品，觉得只要换一个就能解决。`,
            `那时候我几乎把注意力都放在产品上，反而没认真看过到底是哪一步开始不对。`,
            `我原来一直在换东西，却很少回头看自己的顺序和用量。`
        ],
        default: [
            `我之前踩坑最多的地方，不是没努力，而是努力的方向一直有点偏。`,
            `那段时间我总在重复同一套做法，结果每次都差不多。`,
            `回头想想，当时其实不是完全没方法，而是没抓住真正关键的那一步。`
        ]
    };

    return randomItem(byType[angleType] || byType.default);
}

function generateDiscovery(humanAngle) {
    const statement = cleanSentence(humanAngle.rewritten_angle_statement);
    const conclusion = cleanSentence(humanAngle.soft_conclusion);

    const discoveries = [
        `后来我慢慢意识到，${statement}。`,
        `也是反复看自己的状态以后，我才真正明白，${statement}。`,
        `有一次顺手调整了前面的做法，我才发现，${statement}。`
    ];

    const endings = [
        `${conclusion}，整个妆面的稳定度就会比以前好很多。`,
        `${conclusion}之后，很多原来反复出现的小问题也跟着少了。`,
        `${conclusion}，比我一直盯着产品本身要有效得多。`
    ];

    return `${randomItem(discoveries)}${randomItem(endings)}`;
}

function generateEnding(conclusion) {
    const line = cleanSentence(conclusion);
    const endings = [
        `现在再回头看，我更愿意先把前面的顺序理顺，${line || '这样整个妆面会稳很多'}。`,
        `对我来说，少走弯路比继续盲目换产品更重要，${line || '方法顺了以后状态会轻松很多'}。`,
        `后来我就不再反复折腾了，先把基础步骤调顺，${line || '整体效果比以前稳定不少'}。`
    ];

    return randomItem(endings);
}

function generateSceneBasedBody(humanAngle, topic) {
    const sceneType = analyzeSceneType(humanAngle.scene_line);

    const p1 = generateOpening(sceneType, humanAngle.scene_line);
    const p2 = generateMisstep(humanAngle.angle_type, humanAngle.human_experience_line);
    const p3 = generateDiscovery(humanAngle);
    const p4 = generateEnding(humanAngle.soft_conclusion);

    return [p1, p2, p3, p4].join('\n\n');
}

function generateMultipleBodies(humanAngle, topic) {
    const variants = [];
    for (let i = 0; i < 3; i++) {
        variants.push(generateSceneBasedBody(humanAngle, topic));
    }
    return variants;
}

module.exports = { generateSceneBasedBody, generateMultipleBodies };

if (require.main === module) {
    const { rewriteToHumanAngle } = require('./rewrite_angle_to_human_phrase');

    const painPoint = '油皮用什么粉底液';
    const humanAngle = rewriteToHumanAngle(painPoint);

    console.log('=== 正文生成 v6 测试 ===\n');
    console.log(generateSceneBasedBody(humanAngle, '夏天油皮底妆'));
}
