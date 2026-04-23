/**
 * 角度提炼模块 V2 - 结构化多维度输出
 * 一次吐出完整信息，供后面所有模块使用
 */

const fs = require('fs');
const path = require('path');

/**
 * 角度类型 - 12种（扩展版）
 */
const ANGLE_TYPES = {
    PAIN_POINT: '痛点型',           // 直接打痛点
    COMPARISON: '对比型',            // 做对比
    AVOIDANCE: '避坑型',            // 提醒避坑
    EXPERIENCE: '经验型',            // 自己踩坑经验
    RECOMMEND: '推荐型',            // 推荐安力
    COUNTER_INTUITIVE: '反常识型',   // 反常识
    LIST: '清单型',                // 清单列表
    SCENE: '场景型',               // 带入场景
    BEFORE_AFTER: '前后变化型',     // 前后变化
    CHOICE_GUIDE: '帮人做选择型',   // 引导选择
    WARNING: '劝退提醒型',          // 劝退/提醒
    RESULT_FIRST: '先说结果型'      // 先给结论
};

/**
 * 适合的标题写法映射
 */
const TITLE_STRATEGY_MAPPING = {
    [ANGLE_TYPES.PAIN_POINT]: ['直接打痛点', '提醒避坑'],
    [ANGLE_TYPES.COMPARISON]: ['做对比', '清单'],
    [ANGLE_TYPES.AVOIDANCE]: ['提醒避坑', '劝退提醒'],
    [ANGLE_TYPES.EXPERIENCE]: ['经验分享', '先说结果'],
    [ANGLE_TYPES.RECOMMEND]: ['推荐安力', '先说结果'],
    [ANGLE_TYPES.COUNTER_INTUITIVE]: ['反常识', '好奇型'],
    [ANGLE_TYPES.LIST]: ['清单', '做对比'],
    [ANGLE_TYPES.SCENE]: ['场景', '建议型'],
    [ANGLE_TYPES.BEFORE_AFTER]: ['前后变化', '场景'],
    [ANGLE_TYPES.CHOICE_GUIDE]: ['问句引导', '做对比'],
    [ANGLE_TYPES.WARNING]: ['劝退提醒', '避坑型'],
    [ANGLE_TYPES.RESULT_FIRST]: ['先说结果', '经验型']
};

/**
 * 适合的首句写法映射
 */
const HOOK_STRATEGY_MAPPING = {
    [ANGLE_TYPES.PAIN_POINT]: ['轻反思型', '小发现型'],
    [ANGLE_TYPES.COMPARISON]: ['对比反差型', '经历型'],
    [ANGLE_TYPES.AVOIDANCE]: ['踩坑型', '吐槽型'],
    [ANGLE_TYPES.EXPERIENCE]: ['经历型', '小发现型'],
    [ANGLE_TYPES.RECOMMEND]: ['先说结果型', '经历型'],
    [ANGLE_TYPES.COUNTER_INTUITIVE]: ['轻反思型', '好奇型'],
    [ANGLE_TYPES.LIST]: ['经历型', '清单型'],
    [ANGLE_TYPES.SCENE]: ['场景型', '经历型'],
    [ANGLE_TYPES.BEFORE_AFTER]: ['经历型', '场景型'],
    [ANGLE_TYPES.CHOICE_GUIDE]: ['需求型', '问句型'],
    [ANGLE_TYPES.WARNING]: ['踩坑型', '吐槽型'],
    [ANGLE_TYPES.RESULT_FIRST]: ['先说结果型', '经历型']
};

/**
 * 适合的图片风格映射
 */
const IMAGE_STYLE_MAPPING = {
    [ANGLE_TYPES.PAIN_POINT]: ['对比摆拍', '避坑指南图'],
    [ANGLE_TYPES.COMPARISON]: ['对比摆拍', '极简产品图'],
    [ANGLE_TYPES.AVOIDANCE]: ['避坑指南图', '总结卡片'],
    [ANGLE_TYPES.EXPERIENCE]: ['居家场景', '桌面展示'],
    [ANGLE_TYPES.RECOMMEND]: ['手拿展示', '日常使用场景'],
    [ANGLE_TYPES.COUNTER_INTUITIVE]: ['居家场景', '场景型'],
    [ANGLE_TYPES.LIST]: ['总结卡片', '清单卡片'],
    [ANGLE_TYPES.SCENE]: ['居家场景', '出门携带场景'],
    [ANGLE_TYPES.BEFORE_AFTER]: ['前后变化', '对比摆拍'],
    [ANGLE_TYPES.CHOICE_GUIDE]: ['对比摆拍', '清单卡片'],
    [ANGLE_TYPES.WARNING]: ['避坑指南图', '总结卡片'],
    [ANGLE_TYPES.RESULT_FIRST]: ['桌面展示', '手拿展示']
};

/**
 * 适合的正文骨架映射
 */
const BODY_SKELETON_MAPPING = {
    [ANGLE_TYPES.PAIN_POINT]: '骨架1: 问题→原因→选→建议',
    [ANGLE_TYPES.COMPARISON]: '骨架5: 对比→差别→适合谁→结论',
    [ANGLE_TYPES.AVOIDANCE]: '骨架4: 场景→问题→办法→感受',
    [ANGLE_TYPES.EXPERIENCE]: '骨架2: 情况→尝试→留下→适合谁',
    [ANGLE_TYPES.RECOMMEND]: '骨架3: 结论→理由→不适合谁→总结',
    [ANGLE_TYPES.COUNTER_INTUITIVE]: '骨架1: 问题→原因→选→建议',
    [ANGLE_TYPES.LIST]: '骨架1: 问题→原因→选→建议',
    [ANGLE_TYPES.SCENE]: '骨架4: 场景→问题→办法→感受',
    [ANGLE_TYPES.BEFORE_AFTER]: '骨架5: 对比→差别→适合谁→结论',
    [ANGLE_TYPES.CHOICE_GUIDE]: '骨架3: 结论→理由→不适合谁→总结',
    [ANGLE_TYPES.WARNING]: '骨架4: 场景→问题→办法→感受',
    [ANGLE_TYPES.RESULT_FIRST]: '骨架3: 结论→理由→不适合谁→总结'
};

/**
 * 从抓取结果提炼结构化角度
 */
function extractAngles(normalizedData) {
    const angles = [];
    const topic = normalizedData.keyword || '';
    const painPoints = normalizedData.pain_points || [];
    const hotTitles = normalizedData.hot_titles || [];
    const benchmarkPosts = normalizedData.benchmark_posts || [];

    // === 1. 从痛点提取角度 ===
    for (let i = 0; i < Math.min(painPoints.length, 5); i++) {
        const pp = painPoints[i];
        const q = pp.question || '';

        // 根据痛点关键词判断类型
        let angleType = ANGLE_TYPES.EXPERIENCE;
        if (q.includes('哪个好') || q.includes('选哪个') || q.includes('推荐')) {
            angleType = ANGLE_TYPES.CHOICE_GUIDE;
        } else if (q.includes('是不是') || q.includes('要不要') || q.includes('能吗')) {
            angleType = ANGLE_TYPES.COUNTER_INTUITIVE;
        } else if (q.includes('误区') || q.includes('错了') || q.includes('别')) {
            angleType = ANGLE_TYPES.AVOIDANCE;
        } else if (q.includes('步骤') || q.includes('太麻烦') || q.includes('简化')) {
            angleType = ANGLE_TYPES.LIST;
        } else if (q.includes('之前') || q.includes('以前') || q.includes('改善')) {
            angleType = ANGLE_TYPES.BEFORE_AFTER;
        } else if (q.includes('什么') || q.includes('原因')) {
            angleType = ANGLE_TYPES.PAIN_POINT;
        } else {
            angleType = ANGLE_TYPES.EXPERIENCE;
        }

        angles.push({
            // === 核心信息 ===
            angle_name: `${topic}的${angleType}角度${i + 1}`,
            angle_type: angleType,

            // === 8个维度完整输出 ===

            // 1. 主要讲什么
            main_topic: topic,

            // 2. 从什么方向写的
            writing_direction: angleType,

            // 3. 主要解决什么问题
            core_problem: q,

            // 4. 适合谁看
            target_audience: extractTargetAudience(q, topic),

            // 5. 适合在什么场景下讲
            fit_scenario: extractFitScenario(q),

            // 6. 整体语气偏什么感觉
            tone: extractTone(angleType),

            // 7. 最值得讲的优点
            main_highlight: extractMainHighlight(q, angleType),

            // 8. 最需要提醒避开的点
            warning_point: extractWarningPoint(q, angleType),

            // === 供后续模块使用的字段 ===
            core_pain_point: q,
            supporting_scene: extractFitScenario(q),
            supporting_phrase: pp.hot_phrase || q,
            priority_score: pp.count || (5 - i),

            // === 策略映射 ===
            fit_title_strategies: TITLE_STRATEGY_MAPPING[angleType],
            fit_hook_strategies: HOOK_STRATEGY_MAPPING[angleType],
            fit_image_styles: IMAGE_STYLE_MAPPING[angleType],
            fit_body_skeleton: BODY_SKELETON_MAPPING[angleType]
        });
    }

    // === 2. 从热门标题补充角度 ===
    if (hotTitles.length > 0) {
        const ht = hotTitles[0];
        const title = ht.title || '';

        let angleType = ANGLE_TYPES.SCENE;
        if (title.includes('3步') || title.includes('步') || title.includes('件')) {
            angleType = ANGLE_TYPES.LIST;
        } else if (title.includes('对比') || title.includes('vs')) {
            angleType = ANGLE_TYPES.COMPARISON;
        } else if (title.includes('避坑') || title.includes('别')) {
            angleType = ANGLE_TYPES.AVOIDANCE;
        } else if (title.includes('推荐')) {
            angleType = ANGLE_TYPES.RECOMMEND;
        }

        angles.push({
            angle_name: `从热门标题提取的${angleType}角度`,
            angle_type: angleType,
            main_topic: topic,
            writing_direction: angleType,
            core_problem: extractCoreProblemFromTitle(title),
            target_audience: extractTargetAudience('', topic),
            fit_scenario: '热门内容场景',
            tone: extractTone(angleType),
            main_highlight: extractMainHighlight(title, angleType),
            warning_point: extractWarningPoint(title, angleType),
            core_pain_point: extractCoreProblemFromTitle(title),
            supporting_scene: '热门标题参考',
            supporting_phrase: title,
            priority_score: 6,
            fit_title_strategies: TITLE_STRATEGY_MAPPING[angleType],
            fit_hook_strategies: HOOK_STRATEGY_MAPPING[angleType],
            fit_image_styles: IMAGE_STYLE_MAPPING[angleType],
            fit_body_skeleton: BODY_SKELETON_MAPPING[angleType]
        });
    }

    // === 3. 补充多样性角度（确保类型不重复）===
    const existingTypes = new Set(angles.map(a => a.angle_type));
    const typesToAdd = Object.values(ANGLE_TYPES).filter(t => !existingTypes.has(t));

    for (const type of typesToAdd.slice(0, 3)) {
        angles.push({
            angle_name: `${topic}的${type}补充角度`,
            angle_type: type,
            main_topic: topic,
            writing_direction: type,
            core_problem: topic,
            target_audience: extractTargetAudience('', topic),
            fit_scenario: extractFitScenario(''),
            tone: extractTone(type),
            main_highlight: extractMainHighlight('', type),
            warning_point: extractWarningPoint('', type),
            core_pain_point: topic,
            supporting_scene: '补充多样性',
            supporting_phrase: '',
            priority_score: 2,
            fit_title_strategies: TITLE_STRATEGY_MAPPING[type],
            fit_hook_strategies: HOOK_STRATEGY_MAPPING[type],
            fit_image_styles: IMAGE_STYLE_MAPPING[type],
            fit_body_skeleton: BODY_SKELETON_MAPPING[type]
        });
    }

    // 按优先级排序，返回前5个
    const sorted = angles.sort((a, b) => b.priority_score - a.priority_score);
    return sorted.slice(0, 5);
}

/**
 * 提取目标人群
 */
function extractTargetAudience(painPoint, topic) {
    const q = (painPoint || '').toLowerCase();
    if (q.includes('油') || q.includes('干')) return '同肤质人群';
    if (q.includes('新手') || q.includes('小白')) return '新手小白';
    if (q.includes('上班族') || q.includes('通勤')) return '上班族';
    if (q.includes('学生')) return '学生党';
    if (q.includes('敏')) return '敏感肌';
    return '有需求的人群';
}

/**
 * 提取适合场景
 */
function extractFitScenario(painPoint) {
    const q = (painPoint || '').toLowerCase();
    if (q.includes('早上') || q.includes('出门')) return '早上出门前';
    if (q.includes('晚上') || q.includes('下班')) return '晚上下班后';
    if (q.includes('空调') || q.includes('办公室')) return '空调房里';
    if (q.includes('夏天')) return '夏天高温环境';
    if (q.includes('补妆')) return '补妆时刻';
    return '日常使用场景';
}

/**
 * 提取语气
 */
function extractTone(angleType) {
    const tones = {
        [ANGLE_TYPES.PAIN_POINT]: '有点焦虑、急切',
        [ANGLE_TYPES.COMPARISON]: '理性、分析感',
        [ANGLE_TYPES.AVOIDANCE]: '严肃、提醒感',
        [ANGLE_TYPES.EXPERIENCE]: '分享感、同理心',
        [ANGLE_TYPES.RECOMMEND]: '热情、安利感',
        [ANGLE_TYPES.COUNTER_INTUITIVE]: '惊讶、反差感',
        [ANGLE_TYPES.LIST]: '干货感、实用性',
        [ANGLE_TYPES.SCENE]: '代入感、生活化',
        [ANGLE_TYPES.BEFORE_AFTER]: '变化感、对比感',
        [ANGLE_TYPES.CHOICE_GUIDE]: '帮助选择感',
        [ANGLE_TYPES.WARNING]: '善意提醒感',
        [ANGLE_TYPES.RESULT_FIRST]: '直接、效率感'
    };
    return tones[angleType] || '平和分享感';
}

/**
 * 提取主要亮点
 */
function extractMainHighlight(painPoint, angleType) {
    if (angleType === ANGLE_TYPES.RECOMMEND) return '实用推荐';
    if (angleType === ANGLE_TYPES.COUNTER_INTUITIVE) return '打破常规';
    if (angleType === ANGLE_TYPES.LIST) return '简明步骤';
    if (angleType === ANGLE_TYPES.BEFORE_AFTER) return '效果对比';
    return '亲身经验';
}

/**
 * 提取警告点
 */
function extractWarningPoint(painPoint, angleType) {
    if (angleType === ANGLE_TYPES.AOIDANCE) return '常见误区';
    if (angleType === ANGLE_TYPES.WARNING) return '不适用人群';
    if (angleType === ANGLE_TYPES.COMPARISON) return '个人偏好';
    return '效果因人而异';
}

/**
 * 从热门标题提取核心问题
 */
function extractCoreProblemFromTitle(title) {
    // 简化：去掉热门标题中的关键词作为痛点
    const cleaned = (title || '').replace(/[\d一二三]/g, '').replace(/step|步|件/g, '').trim();
    return cleaned.substring(0, 15) || '相关内容';
}

/**
 * 选择最佳角度（确保类型多样）
 */
function selectBestAngle(angles) {
    if (!angles || angles.length === 0) {
        return null;
    }

    // 返回优先级最高的
    return angles[0];
}

/**
 * 获取所有角度类型
 */
function getAllAngleTypes() {
    return Object.values(ANGLE_TYPES);
}

// 主函数 - 测试
function main() {
    console.log('=== 角度提炼 V2 测试 ===\n');

    // ���拟数据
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

    const angles = extractAngles(mockData);

    console.log(`共提炼 ${angles.length} 个角度:\n`);

    for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        console.log(`=== 角度 ${i + 1} ===`);
        console.log(`【名称】${a.angle_name}`);
        console.log(`【类型】${a.angle_type}`);
        console.log(`【主要讲什么】${a.main_topic}`);
        console.log(`【写作方向】${a.writing_direction}`);
        console.log(`【核心问题】${a.core_problem}`);
        console.log(`【适合谁看】${a.target_audience}`);
        console.log(`【适合场景】${a.fit_scenario}`);
        console.log(`【整体语气】${a.tone}`);
        console.log(`【主要亮点】${a.main_highlight}`);
        console.log(`【需提醒点】${a.warning_point}`);
        console.log(`【适标题写法】${a.fit_title_strategies?.join(', ')}`);
        console.log(`【适首句写法】${a.fit_hook_strategies?.join(', ')}`);
        console.log(`【适图片风格】${a.fit_image_styles?.join(', ')}`);
        console.log(`【适正文骨架】${a.fit_body_skeleton}`);
        console.log(`【优先级】${a.priority_score}`);
        console.log('');
    }

    const best = selectBestAngle(angles);
    console.log(`=== 最佳角度 ===`);
    console.log(JSON.stringify(best, null, 2));
}

module.exports = {
    extractAngles,
    selectBestAngle,
    getAllAngleTypes,
    ANGLE_TYPES
};

if (require.main === module) {
    main();
}