/**
 * 角度语义改写模块 V2 - 一次给3种说法
 * 避免标题首句同质化
 */

const fs = require('fs');
const path = require('path');

/**
 * 说法类型
 */
const PHRASE_TYPES = {
    DIRECT: '直接说重点',       // 直接说重点
    EXPERIENCE: '像自己经历过', // 带经历感
    EMOTIONAL: '带情绪感受'     // 带情绪和感受
};

/**
 * 角度类型到改写模板的映射
 */
const TYPE_REWRITE_CONFIGS = {
    // 产品选择类痛点
    product_choice: {
        patterns: ['粉底液', '用什么', '推荐', '哪个好', '怎么选', '产品'],
        [PHRASE_TYPES.DIRECT]: {
            statements: [
                '持妆的关键真不在于用什么粉底',
                '方法比产品本身重要多了',
                '上妆顺序才是真正影响持妆的'
            ],
            experience_lines: [
                '换了十几瓶粉底，最后发现不是产品的事',
                '反复试了很多，最后发现是顺序问题',
                '跟风买一圈，最后还是得回来改方法'
            ],
            scene_lines: [
                '到下午就暗沉，其实不是粉底问题',
                '空调房待一天就发灰，原因不在这',
                '明明早上还好好的，下午就不行了'
            ],
            conclusions: [
                '方法对了，产品差点也能撑住',
                '换对顺序比换产品管用',
                '先调顺序，再看效果'
            ]
        },
        [PHRASE_TYPES.EXPERIENCE]: {
            statements: [
                '我以前总以为换粉底就能解决，后来才发现真正拖后腿的是前面那几步',
                '前前后后买了十几瓶，最后发现最该改的是上妆顺序',
                '花了3年踩坑，终于明白持妆的关键不在于用什么粉底'
            ],
            experience_lines: [
                '之前每天早上急着出门，使劲往脸上抹',
                '那段时间我床头的粉底摆了一排',
                '跟风买热门款，每瓶都试过'
            ],
            scene_lines: [
                '早上化完妆出门，到下午就暗沉',
                '空调房坐一天，晚上照镜子吓一跳',
                '明明用的时候还好好的，下午就不行了'
            ],
            conclusions: [
                '其实方法比产品重要',
                '换对方法比换产品管用',
                '顺序对了，事半功倍'
            ]
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '真的服了，之前一直改错方向了',
                '太折腾了!原来一直搞错重点了',
                '我晕!居然不是粉底的事'
            ],
            experience_lines: [
                '之前总觉得是粉底不好使',
                '换了一瓶又一瓶就是不行',
                '跟风买了一堆热门款'
            ],
            scene_lines: [
                '下午补妆的时候整个人都不好了',
                '晚上照镜子的时候愣了一下',
                '眼睁睁看着妆暗下去'
            ],
            conclusions: [
                '早点改方法不香吗',
                '真的别再只盯产品了',
                '换思路才是正道'
            ]
        }
    },

    // 妆前保湿类痛点
    primer: {
        patterns: ['妆前', '保湿', '喷雾', '湿敷', '精华'],
        [PHRASE_TYPES.DIRECT]: {
            statements: [
                '妆前保湿不是越厚越好，吸收才是关键',
                '透皮吸收比厚涂重要',
                '���量多次反而更好'
            ],
            experience_lines: [
                '以前总往脸上狂喷',
                '湿敷敷很久还是干',
                '不管喷多少还是干'
            ],
            scene_lines: [
                '等十分钟还是吸收不进去',
                '粉底上脸就开始斑驳',
                '拍开的时候就感觉不对劲'
            ],
            conclusions: [
                '吸收才是硬道理',
                '透进去了才算',
                '方法对的话不用等太久'
            ]
        },
        [PHRASE_TYPES.EXPERIENCE]: {
            statements: [
                '妆前那几步做错了，喷再多保湿也白搭',
                '我一直以为多喷点就行，原来吸收才是问题',
                '保湿不是越厚越好，吸收才是关键'
            ],
            experience_lines: [
                '我以前妆前能喷五六遍',
                '湿敷敷很久皮肤还千',
                '不管怎么喷还是觉得干'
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
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '真是服了，喷那么多居然白搭',
                '太难了!喷了个寂寞',
                '我晕，原来一直吸不进去'
            ],
            experience_lines: [
                '我以前妆前能喷五六遍',
                '湿敷敷很久皮肤还是干',
                '不管喷多少还是觉得千'
            ],
            scene_lines: [
                '等啊等，就是吸收不进去',
                '粉底一拍开就斑驳',
                '感觉全糊脸上了'
            ],
            conclusions: [
                '真的别再喷个不停了',
                '吸进去才算',
                '少喷点反而更好'
            ]
        }
    },

    // 步骤/麻烦类痛点
    steps: {
        patterns: ['麻烦', '步骤', '太复杂', '太多', '简化'],
        [PHRASE_TYPES.DIRECT]: {
            statements: [
                '早上赶时间，哪有那么多步骤',
                '3步就够了，不用那么复杂',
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
                '省下来多睡会不香吗'
            ]
        },
        [PHRASE_TYPES.EXPERIENCE]: {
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
                '够用���行',
                '省下来多睡会不香吗'
            ]
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '太折腾了!明明可以不这么复杂',
                '真的要命!早上本来就赶',
                '累死了!简化才是王道'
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
                '省下来多睡会不香吗'
            ]
        }
    },

    // 方法错误类痛点
    method_wrong: {
        patterns: ['以为', '方法', '错了', '问题', '误区'],
        [PHRASE_TYPES.DIRECT]: {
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
        },
        [PHRASE_TYPES.EXPERIENCE]: {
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
                '用很好的粉底还是脱妆',
                '别人推荐的到我这就不好使',
                '明明一样的产品，怎么不一样'
            ],
            conclusions: [
                '不是它不好，是顺序没对',
                '方法对了，素颜也持久',
                '换方法才是正解'
            ]
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '真的错怪粉底了!',
                '我晕!居然一直搞错了',
                '太冤了!原来不是它的锅'
            ],
            experience_lines: [
                '我以前以为控油靠粉底',
                '一直以为是产品的问题',
                '从来没怀疑过顺序'
            ],
            scene_lines: [
                '用很好的粉底还是脱',
                '别人推荐的到我这就不好使',
                '明明一样的产品，咋就不一样'
            ],
            conclusions: [
                '不是它不好，是顺序没对',
                '方法对了，素颜也持久',
                '换方法才是正道'
            ]
        }
    },

    // 对比类痛点
    comparison: {
        patterns: [' vs ', '对比', '哪个好', '区别'],
        [PHRASE_TYPES.DIRECT]: {
            statements: [
                '差别真的没那么大',
                '主要看个人习惯',
                '效果其实差不多'
            ],
            experience_lines: [
                '两个都试过',
                '来回对比过',
                '分别试了一段时间'
            ],
            scene_lines: [
                '用下来感觉差不多',
                '最后效果差不多',
                '没明显区别'
            ],
            conclusions: [
                '看个人习惯',
                '哪个顺手用哪个',
                '差别不大'
            ]
        },
        [PHRASE_TYPES.EXPERIENCE]: {
            statements: [
                '两个都试过，其实差别没那么大',
                '来回对比了一圈，最后发现差不多',
                '分别试了一段时间，没觉得有多大区别'
            ],
            experience_lines: [
                '两个都买过',
                '来回对比过',
                '分别试了一段时间'
            ],
            scene_lines: [
                '用下来感觉差不多',
                '最后效果差不多',
                '没有明显区别'
            ],
            conclusions: [
                '看个人习惯',
                '哪个顺手用哪个',
                '差别不大'
            ]
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '两个都用过，其实差不多!',
                '对比一圈下来，我无语了',
                '说实话没啥区别...'
            ],
            experience_lines: [
                '两个都买过',
                '来回对比过',
                '分别试了一段时间'
            ],
            scene_lines: [
                '用下来感觉差不多',
                '最后效果差不多',
                '没明显区别'
            ],
            conclusions: [
                '看个人习惯',
                '哪个顺手用哪个',
                '差别不大'
            ]
        }
    },

    // 默认处理
    default: {
        patterns: [],
        [PHRASE_TYPES.DIRECT]: {
            statements: [
                '关于这件事，有些心得想分享',
                '试了多种方法，终于���到管用的',
                '之前踩过不少坑，终于搞明白了'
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
        },
        [PHRASE_TYPES.EXPERIENCE]: {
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
        },
        [PHRASE_TYPES.EMOTIONAL]: {
            statements: [
                '关于这个，我真的有话说!',
                '之前快折腾死了，终于搞定了',
                '踩坑踩怕了，来分享下经验'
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
    }
};

/**
 * 识别痛点类型
 */
function identifyType(painPoint) {
    const text = (painPoint || '').toLowerCase();

    for (const [type, config] of Object.entries(TYPE_REWRITE_CONFIGS)) {
        for (const pattern of config.patterns || []) {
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
    if (!arr || arr.length === 0) return '';
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * 将 raw pain point 改写为3种不同说法
 */
function rewriteTo3Phrases(painPoint, options = {}) {
    const type = identifyType(painPoint);
    const config = TYPE_REWRITE_CONFIGS[type] || TYPE_REWRITE_CONFIGS.default;

    // 3种说法
    const direct = config[PHRASE_TYPES.DIRECT];
    const experience = config[PHRASE_TYPES.EXPERIENCE];
    const emotional = config[PHRASE_TYPES.EMOTIONAL];

    const result = {
        raw_pain_point: painPoint,
        phrase_type: type,

        // 3种不同说法
        phrases: [
            {
                type: PHRASE_TYPES.DIRECT,
                rewritten_angle_statement: randomItem(direct?.statements),
                human_experience_line: randomItem(direct?.experience_lines),
                scene_line: randomItem(direct?.scene_lines),
                soft_conclusion: randomItem(direct?.conclusions)
            },
            {
                type: PHRASE_TYPES.EXPERIENCE,
                rewritten_angle_statement: randomItem(experience?.statements),
                human_experience_line: randomItem(experience?.experience_lines),
                scene_line: randomItem(experience?.scene_lines),
                soft_conclusion: randomItem(experience?.conclusions)
            },
            {
                type: PHRASE_TYPES.EMOTIONAL,
                rewritten_angle_statement: randomItem(emotional?.statements),
                human_experience_line: randomItem(emotional?.experience_lines),
                scene_line: randomItem(emotional?.scene_lines),
                soft_conclusion: randomItem(emotional?.conclusions)
            }
        ],

        // 标记适合的写作策略
        writing_style_hints: {
            recommended_title_strategies: getRecommendedTitleStrategies(type),
            recommended_hook_strategies: getRecommendedHookStrategies(type)
        }
    };

    return result;
}

/**
 * 兼容旧接口 - 返回单条说法（随机选一个）
 */
function rewriteToHumanAngle(painPoint, options = {}) {
    const threePhrases = rewriteTo3Phrases(painPoint, options);
    // 随机选一个
    const selected = threePhrases.phrases[Math.floor(Math.random() * 3)];

    return {
        raw_pain_point: painPoint,
        rewritten_angle_statement: selected.rewritten_angle_statement,
        human_experience_line: selected.human_experience_line,
        scene_line: selected.scene_line,
        soft_conclusion: selected.soft_conclusion,
        phrase_type: selected.type
    };
}

/**
 * 获取推荐标题策略
 */
function getRecommendedTitleStrategies(type) {
    const strategies = {
        product_choice: ['经验型', '先说结果型'],
        primer: ['轻反转型', '好奇型'],
        steps: ['场景型', '清单型'],
        method_wrong: ['误区型', '反思型'],
        comparison: ['对比型', '清单型'],
        default: ['经验型', '建议型']
    };
    return strategies[type] || strategies.default;
}

/**
 * 获取推荐首句策略
 */
function getRecommendedHookStrategies(type) {
    const strategies = {
        product_choice: ['经历型', '先说结果型'],
        primer: ['踩坑型', '吐槽型'],
        steps: ['场景型', '经历型'],
        method_wrong: ['踩坑型', '轻反转型'],
        comparison: ['对比反差型', '经历型'],
        default: ['经历型', '小发现型']
    };
    return strategies[type] || strategies.default;
}

// 主函数 - 测试
function main() {
    console.log('=== 语义改写 V2 测试 - 3种说法 ===\n');

    const testCases = [
        '油皮用什么粉底液',
        '妆前是保湿喷雾好还是湿敷比较好',
        '步骤太多太麻烦',
        '以为换粉底就能解决出油',
        '气垫 vs 粉底液哪个好'
    ];

    for (let i = 0; i < testCases.length; i++) {
        const painPoint = testCases[i];
        const result = rewriteTo3Phrases(painPoint);

        console.log(`--- 测试 ${i + 1}: ${painPoint} ---`);
        console.log(`【原始痛点】${result.raw_pain_point}`);
        console.log(`【说法类型】${result.phrase_type}`);
        console.log('');

        for (let j = 0; j < result.phrases.length; j++) {
            const p = result.phrases[j];
            console.log(`  [${j + 1}. ${p.type}]`);
            console.log(`    改写后: ${p.rewritten_angle_statement}`);
            console.log(`    经历: ${p.human_experience_line}`);
            console.log(`    场景: ${p.scene_line}`);
            console.log(`    结论: ${p.soft_conclusion}`);
            console.log('');
        }
    }

    // 测试旧接口兼容
    console.log('=== 旧接口测试 ===');
    const oldResult = rewriteToHumanAngle('油皮用什么粉底液');
    console.log(JSON.stringify(oldResult, null, 2));
}

module.exports = {
    rewriteToHumanAngle,
    rewriteTo3Phrases,
    identifyType,
    PHRASE_TYPES
};

if (require.main === module) {
    main();
}