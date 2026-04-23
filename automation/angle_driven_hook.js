/**
 * 首句生成器 V4 - 10种开头方式
 * 避免模板感
 */

const fs = require('fs');
const path = require('path');

/**
 * 首句开头方式 - 10种
 */
const HOOK_STRATEGIES = {
    EXPERIENCE: '从自己经历开始',     // 我以前/我之前
    SCENE: '从具体场景开始',         // 早上/下午/晚上
    PITFALL: '从踩坑开始',          // 我之前一直以为...
    RANT: '从吐槽开始',              // 真的是...
    CONTRAST: '从对比反差开始',       // 本来以为...其实...
    NEEDS: '从需求开始',            // 想...但...
    CONCLUSION: '先给结论',          // 其实...
    TARGET: '先限定人群',            // 如果你是...
    WARNING: '先提醒误区',          // 别以为...
    RESULT: '先说使用结果'           // 用过之后...
};

/**
 * 各类型首句模板
 */
const HOOK_TEMPLATES = {
    [HOOK_STRATEGIES.EXPERIENCE]: [
        '我之前一直以为是产品的问题，后来才发现弄错了。',
        '我以前总在这件事上踩坑，终于长记性了。',
        '我之前在这块真的折腾过好久。',
        '我以前也是这么过来的，后来改了方法。',
        '我之前没注意这一步，后果马上就出来了。'
    ],
    [HOOK_STRATEGIES.SCENE]: [
        '早上赶时间的时候，根本没耐心慢慢弄。',
        '下午照镜子的时候，才意识到底妆已经不行了。',
        '晚上下班的时候，妆面已经惨不忍睹了。',
        '通勤路上照了一下镜子，人都麻了。',
        '在空调房里坐了一天，晚上回家才看到真相。'
    ],
    [HOOK_STRATEGIES.PITFALL]: [
        '我之前一直以为是粉底的问题。',
        '我一直以为多喷点保湿就能搞定。',
        '我之前以为步骤越多越好。',
        '我一直以为换产品就能解决。',
        '我以前以为这样是对的。'
    ],
    [HOOK_STRATEGIES.RANT]: [
        '真的是服了，搞了半天才发现方向错了。',
        '太折腾了!原来一直搞错重点了。',
        '我晕!居然不是产品的事。',
        '真的是醉了，白折腾那么久。',
        '太难了!终于找到真正的原因了。'
    ],
    [HOOK_STRATEGIES.CONTRAST]: [
        '本来以为换个粉底就行，结果完全不是那么回事。',
        '本以为多涂几层能更持久，结果适得其反。',
        '以为早上弄好就行了，谁能想到下午就垮了。',
        '本以为很简单的的事，结果踩了大坑。',
        '以为做了就万事大吉，结果完全不是那么回事。'
    ],
    [HOOK_STRATEGIES.NEEDS]: [
        '想早上多睡几分钟，但底妆又不能太马虎。',
        '想找到简单有效的方法，但一直没找到。',
        '想让妆面撑久一点，但总是事与愿违。',
        '想偷懒又想让效果好，太难了。',
        '想要持久又不想要太复杂，太难了。'
    ],
    [HOOK_STRATEGIES.CONCLUSION]: [
        '其实问题根本不在产品上。',
        '其实方法比产品重要得多。',
        '其实前面几步做对了，后面就轻松了。',
        '其实不用那么复杂，三步就够了。',
        '其实顺序才是关键。'
    ],
    [HOOK_STRATEGIES.TARGET]: [
        '如果是油皮同胞，一定要看完这篇。',
        '如果你也是早上赶时间上班族，看这篇就对了。',
        '跟我一样容易被种草的姐妹，一定要看。',
        '如果是新手小白，这篇一定要码住。',
        '夏天容易出油的姐妹，看完你会感谢我。'
    ],
    [HOOK_STRATEGIES.WARNING]: [
        '别以为产品选对了就万事大吉。',
        '别再只盯着产品看了。',
        '不要以为步骤越多越好。',
        '别以为贵的就是好的。',
        '不要以为别人推荐的就适合你。'
    ],
    [HOOK_STRATEGIES.RESULT]: [
        '用了一段时间后发现，真的不是产品的事。',
        '试了之后才知道，之前完全搞错了。',
        '改了方法之后，底妆真的稳多了。',
        '调整完之后，整个人的状态都不一样了。',
        '试过就知道，这个方法管用。'
    ]
};

/**
 * 固定口头禅黑名单
 */
const FIXED_PHRASE_BLACKLIST = [
    '说多了都是泪',
    '真的受够了',
    '想来问问',
    '你们都是怎么解决的',
    '我真的踩坑很久',
    '你们也可以试试'
];

/**
 * 首句开头黑名单
 */
const START_BLACKLIST = [
    '我之前也',
    '相信很多姐妹',
    '相信大家都有',
    '作为一个',
    '今天来聊聊',
    '今天给大家分享'
];

/**
 * 随机获取一项
 */
function randomItem(arr) {
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 检查固定口头禅
 */
function hasFixedPhrase(text) {
    return FIXED_PHRASE_BLACKLIST.some(phrase => text.includes(phrase));
}

/**
 * 检查开头黑名单
 */
function hasBlockedStart(text) {
    return START_BLACKLIST.some(prefix => text.startsWith(prefix));
}

/**
 * 生成指定类型的首句
 */
function generateHookByStrategy(strategy) {
    let attempts = 0;
    let hook = '';

    while (attempts < 20) {
        const template = randomItem(HOOK_TEMPLATES[strategy] || HOOK_TEMPLATES[HOOK_STRATEGIES.EXPERIENCE]);
        hook = template;

        // 清理
        hook = hook.replace(/。。/g, '。').trim();

        // 检查
        if (!hasFixedPhrase(hook) && !hasBlockedStart(hook) && hook.length >= 6 && hook.length <= 35) {
            break;
        }

        attempts++;
    }

    // 保底
    if (attempts >= 20 || hasFixedPhrase(hook)) {
        hook = '我之前在这件事上踩过坑，分享下经验。';
    }

    return hook;
}

/**
 * 根据写作方向选择首句策略
 */
function selectHookStrategy(writingDirection) {
    const directionToStrategy = {
        '痛点型': HOOK_STRATEGIES.RANT,
        '对比型': HOOK_STRATEGIES.CONTRAST,
        '避坑型': HOOK_STRATEGIES.PITFALL,
        '经验型': HOOK_STRATEGIES.EXPERIENCE,
        '推荐型': HOOK_STRATEGIES.RESULT,
        '反常识型': HOOK_STRATEGIES.CONTRAST,
        '清单型': HOOK_STRATEGIES.SCENE,
        '场景型': HOOK_STRATEGIES.SCENE,
        '前后变化型': HOOK_STRATEGIES.RESULT,
        '帮人做选择型': HOOK_STRATEGIES.NEEDS,
        '劝退提醒型': HOOK_STRATEGIES.WARNING,
        '先说结果型': HOOK_STRATEGIES.CONCLUSION
    };

    return directionToStrategy[writingDirection] || HOOK_STRATEGIES.EXPERIENCE;
}

/**
 * 批量生成首句（确保类型多样）
 */
function generateHooksBatch(phrases3, targetCount = 5, existingHooks = []) {
    const results = [];
    const usedStrategies = new Set();

    // 已有的首句开头（用于去重）
    const existingStarts = new Set(existingHooks.map(h => h.substring(0, 6)));

    // 策略池
    const strategyPool = Object.values(HOOK_STRATEGIES);

    for (let i = 0; i < targetCount; i++) {
        // 选择策略
        let strategy;
        const availableStrategies = strategyPool.filter(s => !usedStrategies.has(s));

        if (availableStrategies.length > 0) {
            strategy = randomItem(availableStrategies);
        } else {
            strategy = randomItem(strategyPool);
        }

        usedStrategies.add(strategy);

        let attempts = 0;
        let hook = '';

        while (attempts < 15) {
            hook = generateHookByStrategy(strategy);

            // 检查开头重复
            const firstSix = hook.substring(0, 6);
            if (existingStarts.has(firstSix)) {
                attempts++;
                continue;
            }

            // 检查重复
            const dup = results.find(h => h === hook);
            if (dup) {
                attempts++;
                continue;
            }

            break;
        }

        if (hook && hook.length >= 6) {
            results.push(hook);
            existingStarts.add(hook.substring(0, 6));
        }
    }

    return results;
}

/**
 * 兼容旧接口
 */
function generateNaturalHook(humanAngle, rawPainPoint) {
    const writingDirection = humanAngle?.writing_direction || humanAngle?.angle_type || '经验型';
    const strategy = selectHookStrategy(writingDirection);
    return generateHookByStrategy(strategy);
}

/**
 * 检查两个首句是否太像
 */
function isTooSimilar(hookA, hookB) {
    if (!hookA || !hookB) return false;

    // 开头相同
    if (hookA.substring(0, 6) === hookB.substring(0, 6)) return true;

    // 长度差太多
    if (Math.abs(hookA.length - hookB.length) > 12) return false;

    return false;
}

/**
 * 获取首句多样性分数
 */
function getHookDiversityScore(hooks) {
    if (!hooks || hooks.length < 2) return 100;

    let score = 100;
    const startCounts = {};

    for (const hook of hooks) {
        const start = hook.substring(0, 6);
        startCounts[start] = (startCounts[start] || 0) + 1;
    }

    for (const count of Object.values(startCounts)) {
        if (count > 1) score -= 25;
    }

    return Math.max(0, score);
}

// 主函数 - 测试
function main() {
    console.log('=== 首句生成 V4 测试 ===\n');

    // 测试单个生成
    console.log('--- 单个生成测试 ---');
    const strategies = Object.values(HOOK_STRATEGIES).slice(0, 5);
    for (const strategy of strategies) {
        const hook = generateHookByStrategy(strategy);
        console.log(`[${strategy}] ${hook}`);
    }

    // 批量生成
    console.log('\n--- 批量生成5个首句 ---');
    const mockPhrases = { phrases: [] };
    const hooks = generateHooksBatch(mockPhrases, 5);
    for (let i = 0; i < hooks.length; i++) {
        console.log(`${i + 1}. ${hooks[i]}`);
    }

    console.log(`\n多样性分数: ${getHookDiversityScore(hooks)}`);
}

module.exports = {
    generateNaturalHook,
    generateHooksBatch,
    generateHookByStrategy,
    selectHookStrategy,
    HOOK_STRATEGIES,
    isTooSimilar,
    getHookDiversityScore
};

if (require.main === module) {
    main();
}