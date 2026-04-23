/**
 * 标题生成器 V5 - 12种写法 + 去重规则
 * 先决定标题类型，再生成
 */

const fs = require('fs');
const path = require('path');

// 标题写法类型 - 12种
const TITLE_STRATEGIES = {
    DIRECT_PAIN: '直接打痛点',        // 直接说痛点
    AVOIDANCE: '提醒避坑',          // 避坑提醒
    SCENE: '带场景',               // 带入场景
    COMPARISON: '做对比',           // 对比
    RESULT_FIRST: '先说结果',       // 先给结果
    LIST: '做清单',                // 清单列表
    EXPERIENCE: '经验分享',        // 经验分享
    WARNING: '劝退提醒',           // 劝退/提醒
    RECOMMEND: '推荐安力',         // 推荐
    COUNTER_INTUITIVE: '反常识',    // 反常识
    QUESTION: '问句引导',          // 问句
    BEFORE_AFTER: '前后变化'        // 变化
};

/**
 * 各类型标题模板
 */
const TITLE_TEMPLATES = {
    [TITLE_STRATEGIES.DIRECT_PAIN]: [
        '油皮最崩溃的，不是脱妆，是找半天找不到原因',
        '底妆总暗沉，真不是粉底的锅',
        '为什么夏天妆面总是撑不住?',
        '最怕的不是脱妆，是不知道为什么会脱'
    ],
    [TITLE_STRATEGIES.AVOIDANCE]: [
        '这几个误区，90%的人都踩过',
        '别再这样做了，真的会脱妆',
        '这几个错误做法，害惨了多少人的底妆',
        '千万别这么干，皮肤真的会抗议'
    ],
    [TITLE_STRATEGIES.SCENE]: [
        '早上赶时间的时候，底妆应该怎么做',
        '在空调房里待一天，底妆最容易出问题',
        '下午补妆的时候，我才意识到问题在哪',
        '通勤路上，妆面最容易暴露问题'
    ],
    [TITLE_STRATEGIES.COMPARISON]: [
        '用了这么久，现在才分清区别',
        '这两种方法，差别真的很大',
        '对比之后才发现，之前都搞错了',
        '用过的都来说说，是不是这样'
    ],
    [TITLE_STRATEGIES.RESULT_FIRST]: [
        '3步搞定!比之前省时间多了',
        '后来不用那么复杂了，轻松很多',
        '这样改完之后，再也没烦恼过',
        '亲测有用的方法，真的省了很多事'
    ],
    [TITLE_STRATEGIES.LIST]: [
        '只需要3步，别再搞那么复杂',
        '一共就3步，别再给自己加戏了',
        '分享我的3步，简单粗暴',
        '懒人3步，真的够了'
    ],
    [TITLE_STRATEGIES.EXPERIENCE]: [
        '我以前也是这样的，后来改对了',
        '踩过坑之后终于明白',
        '亲身经历告诉你，应该这样',
        '我的经验是，先搞定这几步'
    ],
    [TITLE_STRATEGIES.WARNING]: [
        '这两种人，真的不适合这种做法',
        '如果是这种情况，建议先停停',
        '不是所有人都适合，别硬撑',
        '这种情况，真的别勉强'
    ],
    [TITLE_STRATEGIES.RECOMMEND]: [
        '这个方法我一直在用，真的管用',
        '试了这么多，还是这个最靠谱',
        '真心推荐这个，省心太多',
        '不藏着掖着，这个真的可以'
    ],
    [TITLE_STRATEGIES.COUNTER_INTUITIVE]: [
        '一直以为是产品的问题，原来是...',
        '居然不是粉底的事??',
        '大部分人都搞错了，真的不是这样',
        '真相是，可能一直误会了'
    ],
    [TITLE_STRATEGIES.QUESTION]: [
        '有没有觉得底妆总是撑不住?',
        '你是不是也一直搞错了?',
        '有没有想过，可能是顺序问题?',
        '为什么同样是油皮，你就不行?'
    ],
    [TITLE_STRATEGIES.BEFORE_AFTER]: [
        '之前一直脱妆，后来改了一下就好��',
        '从惨不忍睹到干净出门，我做对了什么',
        '前后对比太大了!终于找到方法了',
        '之前和现在，完全不一样的状态'
    ]
};

/**
 * 禁用词（标题中不能出现）
 */
const FORBIDDEN_WORDS = [
    '+', '=', '-', '亲测有效', '亲测', '公式', '。。', '真的不是...是...',
    '99%', '100%', '元凶', '真凶', '一个动作', '一篇搞定'
];

/**
 * 禁用前缀（同一批标题不能用一样的前几个字）
 */
const BLOCKED_PREFIXES = [
    '我以前', '真的不是', '终于知道', '原来', '教你', '分享'
];

/**
 * 黑名单标题
 */
let blacklist = [];
try {
    const skeletonPath = path.join(__dirname, 'skills', 'xhs-title-skeleton.json');
    if (fs.existsSync(skeletonPath)) {
        const skeletons = JSON.parse(fs.readFileSync(skeletonPath, 'utf8'));
        blacklist = skeletons.black_list || [];
    }
} catch (e) {
    // 忽略
}

/**
 * 随机获取一项
 */
function randomItem(arr) {
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 检查禁止词
 */
function hasForbidden(text) {
    return FORBIDDEN_WORDS.some(word => text.includes(word));
}

/**
 * 检查黑名单
 */
function isInBlacklist(text) {
    return blacklist.some(word => text.includes(word));
}

/**
 * 检查开头是否被禁用
 */
function hasBlockedPrefix(text) {
    const firstFour = text.substring(0, 4);
    return BLOCKED_PREFIXES.some(prefix => text.startsWith(prefix));
}

/**
 * 生成指定类型的标题
 */
function generateTitleByStrategy(strategy, keywords = {}) {
    let attempts = 0;
    let title = '';

    while (attempts < 20) {
        const template = randomItem(TITLE_TEMPLATES[strategy] || TITLE_TEMPLATES[TITLE_STRATEGIES.EXPERIENCE]);
        title = template;

        // 清理
        title = title.replace(/。。/g, '。').trim();

        // 检查
        if (!hasForbidden(title) && !isInBlacklist(title) && title.length >= 8 && title.length <= 26) {
            break;
        }

        attempts++;
    }

    // 保底
    if (attempts >= 20 || hasForbidden(title)) {
        const k = keywords.main_topic || '这个';
        title = `关于${k}，我的经验是`;
    }

    return title;
}

/**
 * 根据写作方向选择标题策略
 */
function selectTitleStrategy(writingDirection) {
    const directionToStrategy = {
        '痛点型': TITLE_STRATEGIES.DIRECT_PAIN,
        '对比型': TITLE_STRATEGIES.COMPARISON,
        '避坑型': TITLE_STRATEGIES.AVOIDANCE,
        '经验型': TITLE_STRATEGIES.EXPERIENCE,
        '推荐型': TITLE_STRATEGIES.RECOMMEND,
        '反常识型': TITLE_STRATEGIES.COUNTER_INTUITIVE,
        '清单型': TITLE_STRATEGIES.LIST,
        '场景型': TITLE_STRATEGIES.SCENE,
        '前后变化型': TITLE_STRATEGIES.BEFORE_AFTER,
        '帮人做选择型': TITLE_STRATEGIES.COMPARISON,
        '劝退提醒型': TITLE_STRATEGIES.WARNING,
        '先说结果型': TITLE_STRATEGIES.RESULT_FIRST
    };

    return directionToStrategy[writingDirection] || TITLE_STRATEGIES.EXPERIENCE;
}

/**
 * 批量生成标题（确保类型多样）
 */
function generateTitlesBatch(phrases3, targetCount = 5, existingTitles = []) {
    const results = [];
    const usedStrategies = new Set();

    // 已有的标题前缀（用于去重）
    const existingPrefixes = new Set(existingTitles.map(t => t.substring(0, 4)));

    // 从3种说法中获取关键词
    const keywords = {
        main_topic: phrases3.phrases[0]?.rewritten_angle_statement?.substring(0, 10) || '相关内容'
    };

    // 策略池 - 确保每批标题类型不同
    const strategyPool = Object.values(TITLE_STRATEGIES);

    for (let i = 0; i < targetCount; i++) {
        // 选择策略：优先���还没用过的
        let strategy;
        const availableStrategies = strategyPool.filter(s => !usedStrategies.has(s));

        if (availableStrategies.length > 0) {
            strategy = randomItem(availableStrategies);
        } else {
            //都用过了，随机选
            strategy = randomItem(strategyPool);
        }

        usedStrategies.add(strategy);

        let attempts = 0;
        let title = '';

        while (attempts < 15) {
            title = generateTitleByStrategy(strategy, keywords);

            // 检查前缀重复
            const firstFour = title.substring(0, 4);
            if (existingPrefixes.has(firstFour)) {
                attempts++;
                continue;
            }

            // 检查标题重复
            const dup = results.find(t => t === title);
            if (dup) {
                attempts++;
                continue;
            }

            // 检查长度变化（避免所有标题都差不多长）
            const similarLength = results.find(t => Math.abs(t.length - title.length) <= 2);
            if (similarLength && results.length >= 2) {
                attempts++;
                continue;
            }

            break;
        }

        if (title && title.length >= 8) {
            results.push(title);
            existingPrefixes.add(title.substring(0, 4));
        }
    }

    return results;
}

/**
 * 兼容旧接口
 */
function generateNaturalTitle(humanAngle, rawPainPoint) {
    // 根据phrase_type选择策略
    const phraseType = humanAngle?.phrase_type || '经验型';

    // 映射到标题策略
    let strategy = TITLE_STRATEGIES.EXPERIENCE;
    if (phraseType === '带情绪感受') {
        strategy = TITLE_STRATEGIES.EXPERIENCE;
    } else if (phraseType === '像自己经历过') {
        strategy = TITLE_STRATEGIES.SCENE;
    } else {
        strategy = TITLE_STRATEGIES.DIRECT_PAIN;
    }

    return generateTitleByStrategy(strategy, { main_topic: rawPainPoint });
}

/**
 * 检查两个标题是否太像（用于去重检查）
 */
function isTooSimilar(titleA, titleB) {
    if (!titleA || !titleB) return false;

    // 前4字相同
    if (titleA.substring(0, 4) === titleB.substring(0, 4)) return true;

    // 长度差太多
    if (Math.abs(titleA.length - titleB.length) > 10) return false;

    // 句式太像（简化检测）
    const patternA = titleA.replace(/[^，。？！]/g, '');
    const patternB = titleB.replace(/[^，。？！]/g, '');
    if (patternA === patternB) return true;

    return false;
}

/**
 * 获取标题多样性分数
 */
function getTitleDiversityScore(titles) {
    if (!titles || titles.length < 2) return 100;

    let score = 100;
    const prefixCounts = {};

    for (const title of titles) {
        const prefix = title.substring(0, 4);
        prefixCounts[prefix] = (prefixCounts[prefix] || 0) + 1;
    }

    // 扣分：前缀重复
    for (const count of Object.values(prefixCounts)) {
        if (count > 1) score -= 20;
    }

    return Math.max(0, score);
}

// 主函数 - 测试
function main() {
    console.log('=== 标题生成 V5 测试 ===\n');

    // 模拟3种说法
    const mockPhrases = {
        phrases: [
            {
                type: '直接说重点',
                rewritten_angle_statement: '持妆的关键真不在于用什么粉底'
            },
            {
                type: '像自己经历过',
                rewritten_angle_statement: '我以前总以为换粉底就能解决'
            },
            {
                type: '带情绪感受',
                rewritten_angle_statement: '真的服了，之前一直改错方向了'
            }
        ]
    };

    console.log('--- 批量生成5个标题 ---');
    const titles = generateTitlesBatch(mockPhrases, 5);
    for (let i = 0; i < titles.length; i++) {
        console.log(`${i + 1}. ${titles[i]}`);
    }

    console.log(`\n多样性分数: ${getTitleDiversityScore(titles)}`);

    // 测试去重
    console.log('\n--- 去重检查 ---');
    const testDuplicates = [
        '我以前一直换粉底，后来发现',
        '我以前总以为产品有问题',
        '真的不是粉底不行'
    ];

    for (let i = 0; i < testDuplicates.length; i++) {
        for (let j = i + 1; j < testDuplicates.length; j++) {
            const similar = isTooSimilar(testDuplicates[i], testDuplicates[j]);
            console.log(`${testDuplicates[i]} vs ${testDuplicates[j]}: ${similar ? '太像' : 'OK'}`);
        }
    }
}

module.exports = {
    generateNaturalTitle,
    generateTitlesBatch,
    generateTitleByStrategy,
    selectTitleStrategy,
    TITLE_STRATEGIES,
    isTooSimilar,
    getTitleDiversityScore
};

if (require.main === module) {
    main();
}