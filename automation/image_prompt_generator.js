/**
 * 图片提示词生成器 V2 - 10种场景路线 + 去重规则
 * 先决定图片风格，再出提示词
 */

const fs = require('fs');
const path = require('path');

/**
 * 图片风格 - 10种
 */
const IMAGE_STYLES = {
    DESKTOP: '桌面展示',          // 桌面化妆品展示
    HANDHELD: '手拿展示',        // 手拿产品
    HOME_SCENE: '居家场景',      // 居家环境
    COMPARISON: '对比摆拍',       // 对比形式
    MINIMAL: '极简产品图',       // 极简风格
    SHOPPING: '像购物笔记',      // 购物笔记风格
    SUMMARY: '总结卡片',         // 信息卡片
    BEFORE_AFTER: '前后变化',     // 前后对比
    OUTDOOR: '出门携带场景',      // 出门携带
    DAILY_USE: '日常使用场景'    // 日常使用
};

/**
 * 各风格的场景提示词
 */
const SCENE_PROMPTS = {
    [IMAGE_STYLES.DESKTOP]: [
        'on a clean vanity table with natural window light, minimal lifestyle flat lay',
        'on a white marble countertop, soft natural lighting, organized skincare collection',
        'on a desk with soft morning light, casual iPhone snapshot feel',
        'on a vanity mirror with warm ambient light, everyday organized scene'
    ],
    [IMAGE_STYLES.HANDHELD]: [
        'woman holding product in hand, casual mirror selfie feel, natural skin texture',
        'hand showing product, lifestyle iPhone photo, authentic moment',
        'holding the bottle, checking label, casual everyday shot',
        'showing product to camera, relaxed hand pose, natural Xiaohongshu feel'
    ],
    [IMAGE_STYLES.HOME_SCENE]: [
        'at home in bedroom soft light, casual unposed moment, lived-in feel',
        'in living room natural light, relaxing at home, authentic daily moment',
        'by window with soft curtain light, cozy home atmosphere',
        'sitting at home, checking makeup, natural everyday scene'
    ],
    [IMAGE_STYLES.COMPARISON]: [
        'side by side comparison shot, good vs bad, before after contrast',
        'two products comparison, showing difference, casual photo style',
        'comparison layout, visual difference clear, minimalist presentation',
        'split frame showing contrast, natural lighting both sides'
    ],
    [IMAGE_STYLES.MINIMAL]: [
        'clean white background, product focus, minimal studio-like feel',
        'simple solid background, product centered, clean aesthetic',
        'minimal composition, solid color backdrop, clean look',
        'white or gray background, product as focus, simple aesthetic'
    ],
    [IMAGE_STYLES.SHOPPING]: [
        'like a shopping app screenshot, product display, clean template feel',
        'product listing photo, e-commerce style, clear and clean',
        'shopping note style, product focused, Xiaohongshu buy list feel',
        'like a purchase recommendation post, clear product shot'
    ],
    [IMAGE_STYLES.SUMMARY]: [
        'infographic style card, key points summary, clean design',
        'summary card layout, bullet points visible, informative visual',
        'information card, clean typography, summary graphic',
        'key takeaways visual, clean card design, scannable content'
    ],
    [IMAGE_STYLES.BEFORE_AFTER]: [
        'before and after split, clear transformation visible, realistic photo',
        'showing change over time, comparison with different lighting',
        'day to night comparison, realistic everyday moment',
        'transformation series, 3 shots showing progress'
    ],
    [IMAGE_STYLES.OUTDOOR]: [
        'carrying product outside, casual on-the-go moment, outdoor natural light',
        'hand holding product in cafe, outdoor relaxed moment',
        'product in bag or purse, travel/on-the-go lifestyle shot',
        'portable moment, outside natural light, everyday scenes'
    ],
    [IMAGE_STYLES.DAILY_USE]: [
        'in daily use, applying product, casual unposed moment',
        'using product at sink, bathroom natural moment',
        'routine shot, in-the-middle of application',
        'daily routine moment, natural interaction with product'
    ]
};

/**
 * 镜头角度池 - 避免重复
 */
const ANGLE_POOLS = [
    'eye level shot',
    'slight from above',
    '45 degree angle',
    'close-up shot',
    'medium shot',
    'candid moment',
    'mirror selfie angle',
    'handheld POV',
    'over the shoulder'
];

/**
 * 画面要求池
 */
const COMPOSITION_REQS = [
    'vertical 2:3 composition',
    'vertical 3:4 composition',
    'square 1:1 composition',
    'portrait oriented',
    'centered subject',
    'rule of thirds'
];

/**
 * 禁止词
 */
const FORBIDDEN_WORDS = [
    'studio lighting',
    'professional lighting',
    'commercial',
    'overly polished',
    'high end studio',
    'perfect skin',
    'perfect face'
];

/**
 * 图片场景黑名单（避免撞车）
 */
const SCENE_BLACKLIST = [
    'same scene',
    'identical shot',
    'exact same angle'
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
    return FORBIDDEN_WORDS.some(word => text.toLowerCase().includes(word));
}

/**
 * 生成指定风格的封面提示词
 */
function generateCoverPromptByStyle(style, options = {}) {
    const { topic = '', angleStatement = '', writingDirection = '经验型' } = options;

    let attempts = 0;
    let prompt = '';

    while (attempts < 15) {
        const sceneTemplate = randomItem(SCENE_PROMPTS[style] || SCENE_PROMPTS[IMAGE_STYLES.HOME_SCENE]);
        const angle = randomItem(ANGLE_POOLS);
        const composition = randomItem(COMPOSITION_REQS);

        // 组装
        prompt = [
            'Casual iPhone snapshot of a young Asian woman',
            sceneTemplate,
            'slight T-zone shine (if oily skin), natural skin texture, subtle makeup wear',
            'authentic Xiaohongshu lifestyle feeling',
            `not studio lighting, not professional, not commercial, ${composition}`,
            `topic: ${topic || 'summer makeup'}`,
            `context: ${angleStatement || writingDirection}`
        ].join(', ');

        // 清理
        prompt = prompt.replace(/  +/g, ' ').trim();

        // 检查
        if (!hasForbidden(prompt) && prompt.length >= 50 && prompt.length <= 200) {
            break;
        }

        attempts++;
    }

    // 保底
    if (attempts >= 15) {
        prompt = `Casual iPhone snapshot of a young Asian woman in natural home light, subtle makeup, Xiaohongshu lifestyle feel, not studio, topic: ${topic}`;
    }

    return prompt;
}

/**
 * 根据写作方向选择图片风格
 */
function selectImageStyle(writingDirection) {
    const directionToStyle = {
        '痛点型': IMAGE_STYLES.COMPARISON,
        '对比型': IMAGE_STYLES.COMPARISON,
        '避坑型': IMAGE_STYLES.SUMMARY,
        '经验型': IMAGE_STYLES.HOME_SCENE,
        '推荐型': IMAGE_STYLES.HANDHELD,
        '反常识型': IMAGE_STYLES.HOME_SCENE,
        '清单型': IMAGE_STYLES.SUMMARY,
        '场景型': IMAGE_STYLES.HOME_SCENE,
        '前后变化型': IMAGE_STYLES.BEFORE_AFTER,
        '帮人做选择型': IMAGE_STYLES.COMPARISON,
        '劝退提醒型': IMAGE_STYLES.SUMMARY,
        '先说结果型': IMAGE_STYLES.DESKTOP
    };

    return directionToStyle[writingDirection] || IMAGE_STYLES.HOME_SCENE;
}

/**
 * 批量生成图片提示词（确保风格多样）
 */
function generateCoverPromptsBatch(options, targetCount = 5, existingPrompts = []) {
    const results = [];
    const usedStyles = new Set();

    // 已有的主场景关键词
    const existingKeywords = new Set();

    const stylePool = Object.values(IMAGE_STYLES);

    for (let i = 0; i < targetCount; i++) {
        // 选择风格
        let style;
        const available = stylePool.filter(s => !usedStyles.has(s));

        if (available.length > 0) {
            style = randomItem(available);
        } else {
            style = randomItem(stylePool);
        }

        usedStyles.add(style);

        let attempts = 0;
        let prompt = '';

        while (attempts < 15) {
            prompt = generateCoverPromptByStyle(style, options);

            // 检查关键词重复
            const firstKeyword = prompt.split(',')[0] || '';
            if (existingKeywords.has(firstKeyword)) {
                attempts++;
                continue;
            }

            // 检查内容重复
            const similar = results.find(p => {
                if (!p) return false;
                // 前30字符太像
                return p.substring(0, 30) === prompt.substring(0, 30);
            });
            if (similar) {
                attempts++;
                continue;
            }

            break;
        }

        if (prompt && prompt.length >= 50) {
            results.push(prompt);
            existingKeywords.add(prompt.split(',')[0]);
        }
    }

    return results;
}

/**
 * 兼容旧接口
 */
function buildCoverPrompt(normalizedData, selectedAngle, humanAngle) {
    const writingDirection = humanAngle?.writing_direction || humanAngle?.angle_type || '经验型';
    const style = selectImageStyle(writingDirection);

    return generateCoverPromptByStyle(style, {
        topic: normalizedData?.keyword || '夏天油皮底妆',
        angleStatement: selectedAngle?.angle_name || humanAngle?.rewritten_angle_statement || '',
        writingDirection
    });
}

/**
 * 生成信息卡提示词
 */
function generateCardPrompts(body, options = {}) {
    const { layout = 'centered' } = options;

    const cardLayouts = {
        centered: [
            'clean white card, centered text, minimal design',
            'white card layout, text centered, simple aesthetic',
            'information card, clean centered layout, white background'
        ],
        left: [
            'clean white card, left aligned text, minimal design',
            'white card with left text, bullet points visible',
            'information card, left aligned, clean layout'
        ],
        bullet: [
            'white card with bullet points, clean layout',
            'checklist style card, bullet points visible',
            'information card, key points as bullets'
        ]
    };

    const layouts = cardLayouts[layout] || cardLayouts.centered;
    const layoutTemplate = randomItem(layouts);

    return [
        {
            type: 'card1_pain_point',
            prompt: `${layoutTemplate}, text: pain point description`,
            layout
        },
        {
            type: 'card2_solution',
            prompt: `${layoutTemplate}, text: solution steps`,
            layout
        }
    ];
}

/**
 * 检查两个提示词是否太像
 */
function isTooSimilar(promptA, promptB) {
    if (!promptA || !promptB) return false;

    // 开头场景词相同
    const sceneA = promptA.split(',')[0];
    const sceneB = promptB.split(',')[0];
    if (sceneA === sceneB) return true;

    return false;
}

/**
 * 获取图片多样性分数
 */
function getImageDiversityScore(prompts) {
    if (!prompts || prompts.length < 2) return 100;

    let score = 100;
    const sceneCounts = {};

    for (const prompt of prompts) {
        const scene = (prompt || '').split(',')[0] || 'unknown';
        sceneCounts[scene] = (sceneCounts[scene] || 0) + 1;
    }

    for (const count of Object.values(sceneCounts)) {
        if (count > 1) score -= 20;
    }

    return Math.max(0, score);
}

// 导出
module.exports = {
    generateCoverPromptByStyle,
    generateCoverPromptsBatch,
    buildCoverPrompt,
    generateCardPrompts,
    selectImageStyle,
    IMAGE_STYLES,
    isTooSimilar,
    getImageDiversityScore
};

if (require.main === module) {
    console.log('=== 图片提示词生成 V2 测试 ===\n');

    // 测试10种风格
    console.log('--- 10种风格测试 ---');
    const styles = Object.values(IMAGE_STYLES);
    for (const style of styles) {
        console.log(`\n【${style}】`);
        const prompt = generateCoverPromptByStyle(style, { topic: '夏天油皮底妆', angleStatement: '经验分享' });
        console.log(prompt);
    }

    // 批量测试
    console.log('\n--- 批量生成3组提示词 ---');
    const batchPrompts = generateCoverPromptsBatch({ topic: '夏天油皮底妆' }, 3);
    for (let i = 0; i < batchPrompts.length; i++) {
        console.log(`\n--- ${i + 1} ---`);
        console.log(batchPrompts[i]);
    }

    console.log(`\n多样性分数: ${getImageDiversityScore(batchPrompts)}`);
}