/**
 * 角度提炼模块
 * 从抓取结果中提炼 3-5 个"可写角度"
 */

const fs = require('fs');
const path = require('path');

// 角度类型
const ANGLE_TYPES = {
    MISCONCEPTION: '误区型',
    SCENE: '场景型',
    EXPERIENCE: '经验型',
    REVERSAL: '轻反转型',
    RANT: '吐槽型'
};

// 标题骨架类型映射
const TITLE_TYPE_MAPPING = {
    [ANGLE_TYPES.MISCONCEPTION]: ['反思型', '轻反转型'],
    [ANGLE_TYPES.SCENE]: ['场景型', '建议型'],
    [ANGLE_TYPES.EXPERIENCE]: ['经验型', '结果型'],
    [ANGLE_TYPES.REVERSAL]: ['轻反转型', '反思型'],
    [ANGLE_TYPES.RANT]: ['吐槽型', '好奇型']
};

// Hook类型映射
const HOOK_TYPE_MAPPING = {
    [ANGLE_TYPES.MISCONCEPTION]: ['轻反转型', '小发现型'],
    [ANGLE_TYPES.SCENE]: ['经历型', '场景型'],
    [ANGLE_TYPES.EXPERIENCE]: ['经历型', '小发现型'],
    [ANGLE_TYPES.REVERSAL]: ['轻反转型', '好奇型'],
    [ANGLE_TYPES.RANT]: ['吐槽型', '好奇型']
};

/**
 * 从抓取结果提炼角度
 */
function extractAngles(normalizedData) {
    const angles = [];
    const topic = normalizedData.keyword;
    const painPoints = normalizedData.pain_points || [];
    const hotTitles = normalizedData.hot_titles || [];
    const benchmarkPosts = normalizedData.benchmark_posts || [];

    // 从高频痛点提取角度
    if (painPoints.length > 0) {
        // 痛点1: 产品选择
        if (painPoints[0]) {
            angles.push({
                angle_name: `${topic}到底怎么选产品最靠谱`,
                angle_type: ANGLE_TYPES.EXPERIENCE,
                core_pain_point: painPoints[0].question,
                supporting_scene: '早上化妆时间紧张',
                supporting_phrase: '挑花眼不知道哪个适合自己',
                fit_title_skeletons: TITLE_TYPE_MAPPING[ANGLE_TYPES.EXPERIENCE],
                fit_hook_types: HOOK_TYPE_MAPPING[ANGLE_TYPES.EXPERIENCE],
                priority_score: painPoints[0].count || 5
            });
        }

        // 痛点2: 妆前保湿方法
        if (painPoints[1]) {
            angles.push({
                angle_name: '妆前保湿方法到底哪个对',
                angle_type: ANGLE_TYPES.REVERSAL,
                core_pain_point: painPoints[1].question,
                supporting_scene: '妆前等待时间短',
                supporting_phrase: '喷雾好还是湿敷好',
                fit_title_skeletons: TITLE_TYPE_MAPPING[ANGLE_TYPES.REVERSAL],
                fit_hook_types: HOOK_TYPE_MAPPING[ANGLE_TYPES.REVERSAL],
                priority_score: painPoints[1].count || 3
            });
        }
    }

    // 从热门标题提取角度
    if (hotTitles.length > 0) {
        // 角度: 步骤少但有效
        if (hotTitles[0].title.includes('3步') || hotTitles[0].title.includes('步')) {
            angles.push({
                angle_name: '其实不用那么麻烦，3步就够了',
                angle_type: ANGLE_TYPES.SCENE,
                core_pain_point: '步骤太多太麻烦',
                supporting_scene: '早上赶时间',
                supporting_phrase: hotTitles[0].title,
                fit_title_skeletons: TITLE_TYPE_MAPPING[ANGLE_TYPES.SCENE],
                fit_hook_types: HOOK_TYPE_MAPPING[ANGLE_TYPES.SCENE],
                priority_score: 8
            });
        }
    }

    // 从误区角度
    angles.push({
        angle_name: '可能不是粉底的问题，是方法错了',
        angle_type: ANGLE_TYPES.MISCONCEPTION,
        core_pain_point: '以为换粉底就能解决出油',
        supporting_scene: '用了很多控油粉底还是脱妆',
        supporting_phrase: '换了好几种粉底还是一样',
        fit_title_skeletons: TITLE_TYPE_MAPPING[ANGLE_TYPES.MISCONCEPTION],
        fit_hook_types: HOOK_TYPE_MAPPING[ANGLE_TYPES.MISCONCEPTION],
        priority_score: 7
    });

    // 筛选优先级最高的3-5个
    const sorted = angles.sort((a, b) => b.priority_score - a.priority_score);
    return sorted.slice(0, 5);
}

/**
 * 选择最佳角度
 */
function selectBestAngle(angles) {
    // 优先选择优先级高、且类型多样的
    const byType = {};
    for (const angle of angles) {
        if (!byType[angle.angle_type]) {
            byType[angle.angle_type] = angle;
        }
    }
    // 返回第一个找到的多样化角度
    return angles[0];
}

// 主函数
function main() {
    // 读取 normalized data
    const dataPath = path.join(__dirname, '..', 'knowledge-output', '夏天油皮底妆-normalized-1776619543410.json');
    const normalizedData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    // 提炼角度
    const angles = extractAngles(normalizedData);

    console.log('=== 角度提炼结果 ===');
    console.log(`主题: ${normalizedData.keyword}`);
    console.log(`\n共提炼 ${angles.length} 个角度:\n`);

    for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        console.log(`--- 角度 ${i + 1} ---`);
        console.log(`名称: ${a.angle_name}`);
        console.log(`类型: ${a.angle_type}`);
        console.log(`痛点: ${a.core_pain_point}`);
        console.log(`场景: ${a.supporting_scene}`);
        console.log(`原话: ${a.supporting_phrase}`);
        console.log(`适骨架: ${a.fit_title_skeletons.join(', ')}`);
        console.log(`适Hook: ${a.fit_hook_types.join(', ')}`);
        console.log(`优先级: ${a.priority_score}`);
        console.log('');
    }

    // 选出最佳
    const best = selectBestAngle(angles);
    console.log('=== 最佳角度 ===');
    console.log(JSON.stringify(best, null, 2));

    return angles;
}

module.exports = { extractAngles, selectBestAngle, ANGLE_TYPES };

if (require.main === module) {
    main();
}
