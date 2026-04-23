/**
 * 正文生成器 V7 - 5种骨架 + 细节元素
 * 像真人分享，不是机器写说明书
 */

const fs = require('fs');
const path = require('path');

/**
 * 正文骨架 - 5种
 */
const BODY_SKELETONS = {
    // 骨架1: 问题 → 原因 → 选 → 最后建议
    SKELETON_1: {
        name: '问题导向型',
        description: '先说问题 → 为什么会这样 → 怎么选 → 最后建议',
        elements: ['场景问题', '原因分析', '选择方法', '最终建议']
    },
    // 骨架2: 情况 → 尝试 → 留下 → 适合谁
    SKELETON_2: {
        name: '经历分享型',
        description: '先说我自己的情况 → 我试过什么 → 我最后留下什么 → 适合谁',
        elements: ['个人情况', '尝试经历', '最终选择', '适合人群']
    },
    // 骨架3: 结论 → 理由 → 不适合谁 → 总结
    SKELETON_3: {
        name: '结论先行型',
        description: '先说结论 → 再分点讲理由 → 再说不适合谁 → 最后总结',
        elements: ['核心结论', '理由1', '不适合人群', '总结']
    },
    // 骨架4: 场景 → 问题 → 办法 → 感受
    SKELETON_4: {
        name: '场景代入型',
        description: '先讲一个场景 → 说真实问题 → 给解决办法 → 说使用感受',
        elements: ['具体场景', '真实问题', '解决方泜', '使用感受']
    },
    // 骨架5: 对比 → 差别 → 适合谁 → 结论
    SKELETON_5: {
        name: '对比型',
        description: '先拿两个东西对比 → 说差别 → 说谁更适合谁 → 最后结论',
        elements: ['对比项A', '对比项B', '适合人群', '最终结论']
    }
};

/**
 * 细节元素库 - 用于生成有细节的正文
 */
const DETAIL_ELEMENTS = {
    // 场景问题（在什么情况下会遇到这个问题）
    scene_problems: [
        '早上赶时间的时候，根本来不及慢慢弄',
        '在空调房里坐一天，晚上回来照镜子',
        '下午要补妆的时候，一照镜子就崩',
        '通勤路上照了一下，彻底无语了',
        '跟朋友约吃饭，结果妆面已经不能看了',
        '开完会出来，妆面已经完全变了'
    ],
    // 具体哪里难受
    pain_details: [
        '脸上斑驳得不行',
        't区油光锃亮',
        '鼻翼两边都脱了',
        '整个脸发灰发暗',
        '嘴角和额头最先撑不住',
        '法令纹那里卡粉了'
    ],
    // 跟什么东西做对比
    comparisons: [
        '之前用的那款，虽然口碑好但不适合我',
        '跟干皮朋友比，我的需求完全不一样',
        '之前那套方法用在别人身上好使',
        '网红推荐款到我这就拉跨',
        '便宜的和贵的都用过，差别真没想象那么大'
    ],
    // 自己真实感觉
    real_feelings: [
        '说实话没那么夸张',
        '我个人觉得还行',
        '用下来感觉也就那样',
        '真的没有网上说的那么神',
        '自己试了才知道适不适合',
        '每个人的感受可能不太一样'
    ],
    // 适合哪种人
    suitable_crowd: [
        '如果是跟我一样的油皮',
        '如果是夏天容易出油的姐妹',
        '如果是早上赶时间的上班族',
        '如果是需要带妆一天的',
        '如果是敏感肌就要小心',
        '如果是新手小白'
    ],
    // 不适合哪种人
    not_suitable_crowd: [
        '干皮姐妹可能不适合',
        '如果皮肤本来就很好的',
        '如果是敏感肌就要慎重',
        '如果不是油皮的',
        '如果只是偶尔用用的',
        '如果��学生党预算有限的'
    ],
    // 怎么买更稳
    purchase_tips: [
        '建议先买小样试试',
        '可以先蹲蹲活动',
        '找代购不一定靠谱',
        '正装其实够用很久',
        '618/双11可以囤一波',
        '不用急可以等一等'
    ],
    // 有什么坑要提醒
    warnings: [
        '别盲目跟风',
        '功效因人而异',
        '618套路太多了',
        '网红款不一定适合你',
        '甲之蜜糖乙之砒霜',
        '一定要做功课'
    ],
    // 最后的态度和建议
    final_attitude: [
        '我个人更偏向这种方法',
        '这种方法相对来说更稳',
        '如果让我再选一次，我会',
        '我现在一直在用的是这个',
        '这个方法是我觉得最省心的',
        '我已经回购第三次了'
    ],
    // 还有哪些补充
    extras: [
        '也可以搭配这个一起用',
        '如果再加点这个效果更好',
        '记得配合这个一起',
        '这个只是其中一步',
        '前后的铺垫也很重要',
        '日常护理也不能落下'
    ]
};

/**
 * 语气调整词 - 让正文更有真人感
 */
const TONE_MODIFIERS = {
    // 不要太满
    not_over_selling: [
        '说实话',
        '个人感觉',
        '用下来',
        '有一说一',
        '.real说'
    ],
    // 允许保留态度
    reserved_attitude: [
        '不一定对',
        '仅供参者',
        '看个人',
        '因人而异',
        '仅代表个人观点'
    ],
    // 允许说偏好
    personal_preference: [
        '我个人更偏向',
        '我更推荐',
        '如果是我',
        '我自己的习惯是',
        '我会更倾向于'
    ]
};

/**
 * 文案禁止词
 */
const FORBIDDEN_PHRASES = [
    '以上是我的真实经历',
    '仅供参考~',
    '评论区见',
    '你们也可以试试',
    '一定要试试我的方法',
    '亲测有效',
    '我是亲测',
    '能帮一个是一个',
    '希望能帮到所有',
    '有问题的评论区见',
    '99%',
    '100%'
];

/**
 * 随机获取
 */
function randomItem(arr) {
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 随机获取多个
 */
function randomItems(arr, count) {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
}

/**
 * 检查禁止词
 */
function hasForbidden(text) {
    return FORBIDDEN_PHRASES.some(phrase => text.includes(phrase));
}

/**
 * 生成骨架1: 问题 → 原因 → 选 → 最后建议
 */
function generateSkeleton1(humanAngle) {
    const sceneProblem = randomItem(DETAIL_ELEMENTS.scene_problems);
    const painDetail = randomItem(DETAIL_ELEMENTS.pain_details);
    const why = humanAngle?.rewritten_angle_statement || '顺序没做对';
    const choice = randomItem(DETAIL_ELEMENTS.purchase_tips);
    const final = randomItem(DETAIL_ELEMENTS.final_attitude);
    const tone = randomItem(TONE_MODIFIERS.not_over_selling);

    return [
        `先说问题:${sceneProblem}，${painDetail}。`,
        `原因分析:${tone}，${why}。`,
        `选择方法:${choice}。`,
        `最后建议:${final}，效果因人而异。`
    ].join('\n');
}

/**
 * 生成骨架2: 情况 → 尝试 → 留下 → 适合谁
 */
function generateSkeleton2(humanAngle) {
    const mySituation = randomItem(['我是油皮，夏天特别容易出油', '我之前在这块折腾很久', '我之前踩过不少坑']);
    const tried = randomItem(['换过很多产品', '试过不同方法', '跟着网红买过不少']);
    const kept = randomItem(['现在一直用这个方法', '最后留下这个', '最后发现还是这个最稳']);
    const suitable = randomItem(DETAIL_ELEMENTS.suitable_crowd);
    const realFeel = randomItem(DETAIL_ELEMENTS.real_feelings);
    const notSuitable = randomItem(DETAIL_ELEMENTS.not_suitable_crowd);

    return [
        `个人情况:${mySituation}。`,
        `尝试经历:${tried}，${realFeel}。`,
        `最终选择:${kept}。`,
        `适合谁:${suitable}，${notSuitable}的话要慎重。`
    ].join('\n');
}

/**
 * 生成骨架3: 结论 → 理由 → 不适合谁 → 总结
 */
function generateSkeleton3(humanAngle) {
    const conclusion = randomItem(['方法比产品重要', '顺序才是关键', '简单才是最有效的']);
    const reason1 = randomItem(DETAIL_ELEMENTS.purchase_tips);
    const reason2 = randomItem(DETAIL_ELEMENTS.warnings);
    const notSuitable = randomItem(DETAIL_ELEMENTS.not_suitable_crowd);
    const summary = randomItem(['简单才是王道', '适合自己最重要', '不管黑猫白猫']);
    const extra = randomItem(DETAIL_ELEMENTS.extras);

    return [
        `结论:${conclusion}。`,
        `理由:${reason1}，${reason2}。`,
        `不适合谁:${notSuitable}。`,
        `总结:${summary}，${extra}。`
    ].join('\n');
}

/**
 * 生成骨架4: 场景 → 问题 → 办法 → 感受
 */
function generateSkeleton4(humanAngle) {
    const scene = randomItem(DETAIL_ELEMENTS.scene_problems);
    const realProblem = randomItem(DETAIL_ELEMENTS.pain_details);
    const solution = randomItem(['调整顺序', '简化步骤', '换个产品', '换个方法', '少做一步']);
    const feeling = randomItem(DETAIL_ELEMENTS.real_feelings);
    const attitude = randomItem(TONE_MODIFIERS.personal_preference);
    const warning = randomItem(DETAIL_ELEMENTS.warnings);

    return [
        `场景:${scene}，${realProblem}。`,
        `问题:${realProblem}最崩溃。`,
        `解决办法:${solution}，${attitude}这个方法。`,
        `使用感受:${feeling}，${warning}。`
    ].join('\n');
}

/**
 * 生成骨架5: 对比 → 差别 → 适合谁 → 结论
 */
function generateSkeleton5(humanAngle) {
    const itemA = randomItem(['方法A', '产品A', '步骤A']);
    const itemB = randomItem(['方法B', '产品B', '步骤B']);
    const diff = randomItem(['效果差不多', '各有各的好', '差别没想象大']);
    const suitableA = randomItem(DETAIL_ELEMENTS.suitable_crowd);
    const suitableB = randomItem(DETAIL_ELEMENTS.not_suitable_crowd);
    const finalConcl = randomItem(['看人', '看情况', '看习惯']);

    return [
        `对比:${itemA} vs ${itemB}，${diff}。`,
        `差别:${itemA}更适合${suitableA}，${itemB}更适合${suitableB}。`,
        `适合谁:${suitableA}用${itemA}，${suitableB}用${itemB}。`,
        `结论:${finalConcl}来选。`
    ].join('\n');
}

/**
 * 根据骨架名称生成正文
 */
function generateBodyBySkeleton(skeletonName, humanAngle) {
    const skeletonFuncs = {
        [BODY_SKELETONS.SKELETON_1.name]: generateSkeleton1,
        [BODY_SKELETONS.SKELETON_2.name]: generateSkeleton2,
        [BODY_SKELETONS.SKELETON_3.name]: generateSkeleton3,
        [BODY_SKELETONS.SKELETON_4.name]: generateSkeleton4,
        [BODY_SKELETONS.SKELETON_5.name]: generateSkeleton5
    };

    const func = skeletonFuncs[skeletonName] || generateSkeleton2;
    return func(humanAngle);
}

/**
 * 根据写作方向选择骨架
 */
function selectBodySkeleton(writingDirection) {
    const directionToSkeleton = {
        '痛点型': BODY_SKELETONS.SKELETON_1.name,
        '对比型': BODY_SKELETONS.SKELETON_5.name,
        '避坑型': BODY_SKELETONS.SKELETON_4.name,
        '经验型': BODY_SKELETONS.SKELETON_2.name,
        '推荐型': BODY_SKELETONS.SKELETON_3.name,
        '反常识型': BODY_SKELETONS.SKELETON_1.name,
        '清单型': BODY_SKELETONS.SKELETON_1.name,
        '场景型': BODY_SKELETONS.SKELETON_4.name,
        '前后变化���': BODY_SKELETONS.SKELETON_2.name,
        '帮人做选择型': BODY_SKELETONS.SKELETON_5.name,
        '劝退提醒型': BODY_SKELETONS.SKELETON_3.name,
        '先说结果型': BODY_SKELETONS.SKELETON_3.name
    };

    return directionToSkeleton[writingDirection] || BODY_SKELETONS.SKELETON_2.name;
}

/**
 * 批量生成正文（确保骨架多样）
 */
function generateBodiesBatch(humanAngle, targetCount = 5, existingBodies = []) {
    const results = [];
    const usedSkeletons = new Set();

    const skeletonNames = Object.values(BODY_SKELETONS).map(s => s.name);

    for (let i = 0; i < targetCount; i++) {
        // 选择骨架
        let skeletonName;
        const available = skeletonNames.filter(s => !usedSkeletons.has(s));

        if (available.length > 0) {
            skeletonName = randomItem(available);
        } else {
            skeletonName = randomItem(skeletonNames);
        }

        usedSkeletons.add(skeletonName);

        let attempts = 0;
        let body = '';

        while (attempts < 15) {
            body = generateBodyBySkeleton(skeletonName, humanAngle);

            // 检查禁止词
            if (!hasForbidden(body) && body.length >= 80 && body.length <= 300) {
                break;
            }

            attempts++;
        }

        if (body && body.length >= 80) {
            results.push(body);
        }
    }

    return results;
}

/**
 * 兼容旧接口
 */
function generateSceneBasedBody(humanAngle, topic) {
    const writingDirection = humanAngle?.writing_direction || humanAngle?.angle_type || '经验型';
    const skeletonName = selectBodySkeleton(writingDirection);
    return generateBodyBySkeleton(skeletonName, humanAngle);
}

/**
 * 兼容: 生成多个变体
 */
function generateMultipleBodies(humanAngle, topic) {
    return generateBodiesBatch(humanAngle, 3);
}

/**
 * 检查两个正文是否太像
 */
function isTooSimilar(bodyA, bodyB) {
    if (!bodyA || !bodyB) return false;

    // 篇幅差太多
    if (Math.abs(bodyA.length - bodyB.length) > 100) return false;

    // 结构太像（简化检测：开头是否一样）
    const startA = bodyA.substring(0, 50);
    const startB = bodyB.substring(0, 50);
    if (startA === startB) return true;

    return false;
}

/**
 * 获取正文多样性分数
 */
function getBodyDiversityScore(bodies) {
    if (!bodies || bodies.length < 2) return 100;

    let score = 100;
    const structureCounts = {};

    for (const body of bodies) {
        // 简化：按长度分桶
        const bucket = body.length < 150 ? 'short' : (body.length < 200 ? 'medium' : 'long');
        structureCounts[bucket] = (structureCounts[bucket] || 0) + 1;
    }

    // 扣分：结构太集中在某类
    for (const count of Object.values(structureCounts)) {
        if (count > 2) score -= 15;
    }

    return Math.max(0, score);
}

// 主函数 - 测试
function main() {
    console.log('=== 正文生成 V7 测试 ===\n');

    // 测试5种骨架
    console.log('--- 5种骨架测试 ---');
    const skeletonNames = Object.values(BODY_SKELETONS).map(s => s.name);
    for (const name of skeletonNames) {
        console.log(`\n【${name}】`);
        const body = generateBodyBySkeleton(name, {});
        console.log(body);
    }

    // 批量生成
    console.log('\n--- 批量生成3个正文 ---');
    const mockAngle = {
        rewritten_angle_statement: '方法比产品重要',
        angle_type: '经验型'
    };
    const bodies = generateBodiesBatch(mockAngle, 3);
    for (let i = 0; i < bodies.length; i++) {
        console.log(`\n--- 正文 ${i + 1} ---`);
        console.log(bodies[i]);
    }

    console.log(`\n多样性分数: ${getBodyDiversityScore(bodies)}`);
}

module.exports = {
    generateSceneBasedBody,
    generateMultipleBodies,
    generateBodiesBatch,
    generateBodyBySkeleton,
    selectBodySkeleton,
    BODY_SKELETONS,
    isTooSimilar,
    getBodyDiversityScore
};

if (require.main === module) {
    main();
}