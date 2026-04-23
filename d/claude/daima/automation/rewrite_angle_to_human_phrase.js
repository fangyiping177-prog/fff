/**
 * 角度语义改写模块
 * 将 raw pain point 改写为 human-readable 的角度陈述
 */

const fs = require('fs');
const path = require('path');

// 改写规则配置
const REWRITE_RULES = {
    // 产品选择类痛点 -> 经验型改写
    product_choice: {
        patterns: ['粉底液', '用什么', '推荐', '哪个好', '怎么选'],
        rewrites: [
            {
                type: '经验型',
                statements: [
                    '我以前总在换粉底，后来才发现真正影响持妆的不是粉底本身',
                    '前前后后买了十几瓶，最后发现最该改的是上妆顺序而不是产品',
                    '花了3年踩坑，终于明白持妆的关键不在于用什么粉底'
                ],
                experience_lines: [
                    '之前总觉得是粉底不好使',
                    '换了一瓶又一瓶',
                    '跟风买了一堆热门款'
                ],
                scene_lines: [
                    '早上化完妆出门，到下午就暗沉了',
                    '空调房待一天，晚上照镜子吓一跳',
                    '明明用的时候还好好的'
                ],
                conclusions: [
                    '其实方法比产品重要',
                    '换对方法比换产品管用',
                    '顺序对了，事半功倍'
                ]
            }
        ]
    },

    // 妆前保湿类痛点 -> 轻反转型改写
    primer: {
        patterns: ['妆前', '保湿', '喷雾', '湿敷'],
        rewrites: [
            {
                type: '轻反转型',
                statements: [
                    '妆前那几步做错了，喷再多保湿也白搭',
                    '我一直以为多喷点就行，原来吸收才是问题',
                    '保湿不是越厚越好，吸收才是关键'
                ],
                experience_lines: [
                    '我以前妆前能喷五六遍',
                    '湿敷敷很久皮肤还干',
                    '不管喷多少还是干'
                ],
                scene_lines: [
                    '等十分钟还是吸收不进去',
                    '粉底上脸就开始斑驳',
                    '拍开的时候就感觉不对劲'
                ],
                conclusions: [
                    '少量多次反而更好',
                    '透皮吸收比厚涂重要',
                    '方法对的话不用等太久'
                ]
            }
        ]
    },

    // 步骤/麻烦类痛点 -> 场景型改写
    steps: {
        patterns: ['麻烦', '步骤', '太复杂', '太多'],
        rewrites: [
            {
                type: '场景型',
                statements: [
                    '早上赶时间，哪有那么多步骤',
                    '其实3步就够了，不用那么复杂',
                    '简化流程才是上班族的真实需求'
                ],
                experience_lines: [
                    '之前跟着教程做了七八步',
                    '早上根本来不及',
                    '步太多了记不住'
                ],
                scene_lines: [
                    '早上闹钟响完就不想动了',
                    '化完妆出门都迟到了',
                    '根本没时间做那么复杂'
                ],
                conclusions: [
                    '3步搞定最实在',
                    '够用就行',
                    '省下来的时间多睡会不香吗'
                ]
            }
        ]
    },

    // 方法错误类痛点 -> 误区型改写
    method_wrong: {
        patterns: ['以为', '方法', '错了', '问题'],
        rewrites: [
            {
                type: '误区型',
                statements: [
                    '不是粉底不行，是方法搞错了',
                    '我一直误会了，真正的问题在这',
                    '方向错了，再努力也白费'
                ],
                experience_lines: [
                    '我以前以为控油靠粉底',
                    '一直以为是产品的问题',
                    '从来没怀疑过顺序'
                ],
                scene_lines: [
                    '用很好的粉底还是脱',
                    '别人推荐的到我这就不好使',
                    '明明一样的产品，怎么不一样'
                ],
                conclusions: [
                    '不是它不好，是顺序没对',
                    '方法对了，素颜也持久',
                    '换方法才是正解'
                ]
            }
        ]
    },

    // 默认处理
    default: {
        patterns: [],
        rewrites: [
            {
                type: '经验型',
                statements: [
                    '关于这件事，我有些心得想分享',
                    '之前踩过不少坑，终于搞明白了',
                    '试了多种方法，终于找到管用的'
                ],
                experience_lines: [
                    '之前在这件事上踩过坑',
                    '试了很久都不行',
                    '走了很多弯路'
                ],
                scene_lines: [
                    '后来终于找到方法了',
                    '试过很多次',
                    '终于搞明白了'
                ],
                conclusions: [
                    '分享给大家希望能少走弯路',
                    '希望能帮到你们',
                    '真的管用'
                ]
            }
        ]
    }
};

/**
 * 识别痛点类型
 */
function identifyType(painPoint) {
    const text = painPoint.toLowerCase();

    for (const [type, config] of Object.entries(REWRITE_RULES)) {
        for (const pattern of config.patterns) {
            if (text.includes(pattern)) {
                return type;
            }
        }
    }
    return 'default';
}

/**
 * 随机获取一项
 */
function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 将 raw pain point 改写为 human angle
 */
function rewriteToHumanAngle(painPoint, options = {}) {
    const type = identifyType(painPoint);
    const config = REWRITE_RULES[type] || REWRITE_RULES.default;

    // 随机选一个 rewrite 模板
    const rewrite = randomItem(config.rewrites);

    // 生成中间层字段
    const raw_pain_point = painPoint;
    const rewritten_angle_statement = randomItem(rewrite.statements);
    const human_experience_line = randomItem(rewrite.experience_lines);
    const scene_line = randomItem(rewrite.scene_lines);
    const soft_conclusion = randomItem(rewrite.conclusions);

    return {
        raw_pain_point,
        rewritten_angle_statement,
        human_experience_line,
        scene_line,
        soft_conclusion,
        angle_type: rewrite.type
    };
}

/**
 * 默认处理
 */
function rewriteDefault(painPoint) {
    return {
        raw_pain_point: painPoint,
        rewritten_angle_statement: `关于${painPoint}这件事，我有些心得想分享`,
        human_experience_line: '之前在这件事上踩过坑',
        scene_line: '后来终于找到方法了',
        soft_conclusion: '分享给大家希望能少走弯路',
        angle_type: '经验型'
    };
}

// 主函数 - 测试
function main() {
    console.log('=== 语义改写测试 ===\n');

    const testCases = [
        '油皮用什么粉底液',
        '妆前是保湿喷雾好还是湿敷比较好呀',
        '步骤太多太麻烦',
        '以为换粉底就能解决出油'
    ];

    for (let i = 0; i < testCases.length; i++) {
        const painPoint = testCases[i];
        const result = rewriteToHumanAngle(painPoint);

        console.log(`--- 测试 ${i + 1}: ${painPoint} ---`);
        console.log(`【raw_pain_point】${result.raw_pain_point}`);
        console.log(`【rewritten_angle_statement】${result.rewritten_angle_statement}`);
        console.log(`【human_experience_line】${result.human_experience_line}`);
        console.log(`【scene_line】${result.scene_line}`);
        console.log(`【soft_conclusion】${result.soft_conclusion}`);
        console.log(`【angle_type】${result.angle_type}`);
        console.log('');
    }
}

module.exports = { rewriteToHumanAngle, identifyType };

if (require.main === module) {
    main();
}