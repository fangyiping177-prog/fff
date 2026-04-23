/**
 * 中文自然度检查模块 v2 - 业务化 lint
 * 更贴近真实小红书内容质量
 */

const fs = require('fs');
const path = require('path');

/**
 * 业务化检查规则
 */
const BUSINESS_RULES = {
    // 标题检查
    title: [
        {
            name: '空泛无物',
            check: (text) => {
                // 太短
                if (text.length < 10) return true;
                // 必须有明确主语或时间词
                const hasSubject = text.includes('我') || text.includes('你') ||
                                  text.includes('她') || text.includes('他') || text.includes('它');
                const hasTime = text.includes('以前') || text.includes('后来') || text.includes('下午') ||
                             text.includes('晚上') || text.includes('早上') || text.includes('有次');
                const hasResult = text.includes('才') || text.includes('发现') || text.includes('明白');
                if (!hasSubject && !hasTime) return true;
                return false;
            },
            message: '标题太空泛，没有说清对象'
        },
        {
            name: '硬总结感',
            check: (text) => {
                // 太像讲道理的，但允许"后来才明白/真正...不是..."这种叙述
                if (text.includes('才是') && text.includes('关键') && text.length > 18) return true;
                if (text.endsWith('的真相') || text.endsWith('的结论')) return true;
                // 允许"真正...不是..."这种反转型叙述
                return false;
            },
            message: '标题太像硬总结'
        },
        {
            name: '过长过满',
            check: (text) => text.length > 24,
            message: '标题过长'
        },
        {
            name: '半句话',
            check: (text) => {
                // 像拼出来的半句
                if (text.includes('...') || text.endsWith('，')) return true;
                if (text.length < 10) return true;
                return false;
            },
            message: '标题像半句话'
        },
        // 新增：公式感标题
        {
            name: '公式拼接',
            check: (text) => {
                if (text.includes('+') || text.includes('=') || text.includes('-')) return true;
                if (text.startsWith('真的不是')) return true; // 总结句倾向
                return false;
            },
            message: '标题有公式拼接感'
        },
        // 新增：亲测有效
        {
            name: '亲测有效',
            check: (text) => {
                if (text.includes('亲测有效') || text.includes('亲测')) return true;
                return false;
            },
            message: '标题有营销感'
        }
    ],

    // 首句检查
    hook: [
        {
            name: '机器人问答',
            check: (text) => {
                // 像机器人问问题
                if (text.includes('想问') || text.includes('想问')) return true;
                if (text.includes('是怎么') && text.includes('？')) return true;
                if (text.includes('怎么解决') && !text.includes('我')) return true;
                if (text.includes('你们都')) return true;
                return false;
            },
            message: '首句像机器人问答'
        },
        {
            name: '模板化',
            check: (text) => {
                // 太像模板
                if (text.startsWith('我之前也')) return true;
                if (text.startsWith('说多了') && text.includes('泪')) return true;
                return false;
            },
            message: '首句过于模板化'
        },
        {
            name: '换皮痛点',
            check: (text, rawPainPoint) => {
                // 只是把 pain point 换个说法
                if (rawPainPoint && text.includes(rawPainPoint.substring(0, 6))) return true;
                return false;
            },
            message: '首句只是 pain point 换皮'
        },
        {
            name: '过长',
            check: (text) => text.length > 35,
            message: '首句过长'
        },
        // 新增：固定口头禅黑名单（只检查开头）
        {
            name: '固定口头禅',
            check: (text) => {
                const startBlackList = [
                    '说多了都是泪',
                    '真的受够了',
                    '想来问问',
                    '你们都是怎么解决的',
                    '我真的踩坑很久'
                ];
                // 只检查开头是否匹配
                for (const phrase of startBlackList) {
                    if (text.startsWith(phrase)) return true;
                }
                return false;
            },
            message: '首句用了固定口头禅'
        }
    ],

    // 正文检查
    body: [
        {
            name: '模板句式',
            check: (text) => {
                if (text.includes('首先') || text.includes('其次') ||
                    text.includes('最后') || text.includes('第一')) return true;
                if (text.includes('原因是') || text.includes('方法是')) return true;
                return false;
            },
            message: '正文包含模板句式'
        },
        {
            name: '假真人结尾',
            check: (text) => {
                if (text.includes('以上是我的真实经历')) return true;
                if (text.includes('仅供参考~')) return true;
                if (text.includes('评论区见')) return true;
                return false;
            },
            message: '正文结尾太假'
        },
        {
            name: '营销收尾',
            check: (text) => {
                const phrases = [
                    '你们也可以试试',
                    '一定要试试我的方法',
                    '亲测有效',
                    '我是亲测',
                    '能帮一个是一个',
                    '希望能帮到所有',
                    '有问题的评论区见'
                ];
                return phrases.some(phrase => text.includes(phrase));
            },
            message: '正文带明显营销或口播残留'
        },
        {
            name: '字段拼接感',
            check: (text) => {
                // 检查是否直接拼接了字段
                const patterns = [/^.+的.+$/]; // 简单的字段拼接检测
                return false; // 简化版暂不检测
            },
            message: '正文有拼接感'
        }
    ]
};

/**
 * 基础检查（和之前一样）
 */
const BASE_CHECK_RULES = {
    repeatPatterns: [
        { pattern: /(.+)\1{2,}/g, name: '连续重复字符', severity: 'high' },
    ],
    marketingPatterns: [
        { pattern: /元凶|真凶/g, name: '元凶真凶体', severity: 'high' },
        { pattern: /90%|99%/g, name: '百分比夸张', severity: 'medium' },
    ],
    otherPatterns: [
        { pattern: /{[A-Z]}/g, name: '模板占位符', severity: 'high' },
    ]
};

/**
 * 基础检查
 */
function baseCheck(text) {
    const issues = [];

    for (const rule of BASE_CHECK_RULES.repeatPatterns) {
        rule.pattern.lastIndex = 0;
        if (rule.pattern.test(text)) {
            issues.push({ type: rule.name, severity: rule.severity, message: rule.message });
        }
    }

    for (const rule of BASE_CHECK_RULES.marketingPatterns) {
        rule.pattern.lastIndex = 0;
        if (rule.pattern.test(text)) {
            issues.push({ type: rule.name, severity: rule.severity, message: rule.message });
        }
    }

    for (const rule of BASE_CHECK_RULES.otherPatterns) {
        rule.pattern.lastIndex = 0;
        if (rule.pattern.test(text)) {
            issues.push({ type: rule.name, severity: rule.severity, message: rule.message });
        }
    }

    return issues;
}

/**
 * 检查标题
 */
function checkTitle(title, rawPainPoint = '') {
    const issues = [...baseCheck(title)];

    // 业务规则检查
    for (const rule of BUSINESS_RULES.title) {
        if (rule.check(title)) {
            issues.push({ type: rule.name, severity: 'high', message: rule.message });
        }
    }

    const hasHigh = issues.some(i => i.severity === 'high');
    return {
        pass: !hasHigh,
        issues,
        suggestion: hasHigh ? 'FAIL' : 'PASS'
    };
}

/**
 * 检查首句
 */
function checkHook(hook, rawPainPoint = '') {
    const issues = [...baseCheck(hook)];

    // 业务规则检查
    for (const rule of BUSINESS_RULES.hook) {
        if (rule.check(hook, rawPainPoint)) {
            issues.push({ type: rule.name, severity: 'high', message: rule.message });
        }
    }

    const hasHigh = issues.some(i => i.severity === 'high');
    return {
        pass: !hasHigh,
        issues,
        suggestion: hasHigh ? 'FAIL' : 'PASS'
    };
}

/**
 * 检查正文
 */
function checkBody(body) {
    const issues = [...baseCheck(body)];

    // 业务规则检查
    for (const rule of BUSINESS_RULES.body) {
        if (rule.check(body)) {
            issues.push({ type: rule.name, severity: 'high', message: rule.message });
        }
    }

    const hasHigh = issues.some(i => i.severity === 'high');
    return {
        pass: !hasHigh,
        issues,
        suggestion: hasHigh ? 'FAIL' : 'PASS'
    };
}

/**
 * 综合检查
 */
function checkAll(title, hook, body, rawPainPoint = '') {
    const titleResult = checkTitle(title, rawPainPoint);
    const hookResult = checkHook(hook, rawPainPoint);
    const bodyResult = checkBody(body);

    const allPass = titleResult.pass && hookResult.pass && bodyResult.pass;

    return {
        title: titleResult,
        hook: hookResult,
        body: bodyResult,
        overall: allPass ? 'PASS' : 'FAIL',
        failedItems: [
            !titleResult.pass ? 'title' : null,
            !hookResult.pass ? 'hook' : null,
            !bodyResult.pass ? 'body' : null
        ].filter(Boolean)
    };
}

module.exports = { checkTitle, checkHook, checkBody, checkAll };

if (require.main === module) {
    const tests = [
        { type: 'title', text: '上午还好的到下午才发现问题', pain: '' },
        { type: 'hook', text: '想来问问你们怎么解决的？', pain: '油皮用什么粉底液' },
        { type: 'body', text: '以上是我的真实经历，仅供参考~', pain: '' }
    ];

    console.log('=== 业务化 lint 测试 ===\n');

    for (const t of tests) {
        let result;
        if (t.type === 'title') result = checkTitle(t.text, t.pain);
        else if (t.type === 'hook') result = checkHook(t.text, t.pain);
        else result = checkBody(t.text);

        console.log(`[${t.type}] ${t.text}`);
        console.log(`结果: ${result.suggestion}`);
        if (result.issues.length > 0) {
            console.log(`问题:`, result.issues.map(i => i.message).join(', '));
        }
        console.log('');
    }
}
