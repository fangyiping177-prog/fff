/**
 * Pipeline Generate Module
 * 生成标题 - 首句 - 正文 - 评论痛点内容 - 评论回复建议 - 图片提示词
 */

const fs = require('fs');
const path = require('path');

/**
 * 标题生成
 */
function generateTitle(material, options = {}) {
    const { avoidPrefixes = [] } = options;

    const strategies = [
        '直接打痛点',
        '提醒避坑',
        '带场景',
        '做对比',
        '先说结果',
        '做清单',
        '经验分享',
        '劝退提醒',
        '推荐安力',
        '反常识',
        '问句引导',
        '前后变化'
    ];

    const templates = {
        '直接打痛点': [
            '油皮最崩溃的，不是脱妆，是找半天找不到原因',
            '底妆总暗沉，真不是粉底的锅',
            '为什么夏天妆面总是撑不住?'
        ],
        '提醒避坑': [
            '这几个误区，90%的人都踩过',
            '别再这样做了，真的会脱妆',
            '这几个错误做法，害惨了多少人的底妆'
        ],
        '带场景': [
            '早上赶时间的时候，底妆应该怎么做',
            '在空调房里待一天，底妆最容易出问题',
            '下午补妆的时候，我才意识到问题在哪'
        ],
        '做对比': [
            '用了这么久，现在才分清区别',
            '这两种方法，差别真的很大',
            '对比之后才发现，之前都搞错了'
        ],
        '先说结果': [
            '3步搞定!比之前省时间多了',
            '后来不用那么复杂了，轻松很多',
            '这样改完之后，再也没烦恼过'
        ],
        '做清单': [
            '只需要3步，别再搞那么复杂',
            '一共就3步，别再给自己加戏了',
            '分享我的3步，简单粗暴'
        ],
        '经验分享': [
            '我以前也是这样的，后来改对了',
            '踩过坑之后终于明白',
            '亲身经历告诉你，应该这样'
        ],
        '劝退提醒': [
            '这两种人，真的不适合这种做法',
            '如果是这种情况，建议先停停',
            '不是所有人都适合，别硬撑'
        ],
        '推荐安力': [
            '这个方法我一直在用，真的管用',
            '试了这么多，还是这个最靠谱',
            '真心推荐这个，省心太多'
        ],
        '反常识': [
            '一直以为是产品的问题，原来是...',
            '居然不是粉底的事??',
            '真相是，可能一直误会了'
        ],
        '问句引导': [
            '有没有觉得底妆总是撑不住?',
            '你是不是也一直搞错了?',
            '为什么同样是油皮，你就不行?'
        ],
        '前后变化': [
            '之前一直脱妆，后来改了一下就好了',
            '从惨不忍睹到干净出门，我做对了什么',
            '前后对比太大了!终于找到方法了'
        ]
    };

    // 选择策略
    const strategy = strategies[Math.floor(Math.random() * strategies.length)];
    const templateOptions = templates[strategy] || templates['经验分享'];

    let title = templateOptions[Math.floor(Math.random() * templateOptions.length)];

    // 检查避免前缀
    let attempts = 0;
    while (attempts < 10) {
        const prefix = title.substring(0, 4);
        if (!avoidPrefixes.includes(prefix)) {
            break;
        }
        title = options[Math.floor(Math.random() * options.length)];
        attempts++;
    }

    return {
        title,
        strategy,
        timestamp: Date.now()
    };
}

/**
 * 首句生成
 */
function generateHook(material, options = {}) {
    const { avoidStarts = [] } = options;

    const strategies = [
        '从自己经历开始',
        '从具体场景开始',
        '从踩坑开始',
        '从吐槽开始',
        '从对比反差开始',
        '从需求开始',
        '先给结论',
        '先限定人群',
        '先提醒误区',
        '先说使用结果'
    ];

    const templates = {
        '从自己经历开始': [
            '我之前一直以为是产品的问题，后来才发现弄错了。',
            '我以前总在这件事上踩坑，终于长记性了。',
            '我之前在这块真的折腾过好久。'
        ],
        '从具体场景开始': [
            '早上赶时间的时候，根本没耐心慢慢弄。',
            '下午照镜子的时候，才意识到底妆已经不行了。',
            '晚上下班的时候，妆面已经惨不忍睹了。'
        ],
        '从踩坑开始': [
            '我之前一直以为是粉底的问题。',
            '我一直以为多喷点保湿就能搞定。',
            '我之前以为步骤越多越好。'
        ],
        '从吐槽开始': [
            '真的是服了，搞了半天才发现方向错了。',
            '太折腾了!原来一直搞错重点了。',
            '我晕!居然不是产品的事。'
        ],
        '从对比反差开始': [
            '本来以为换个粉底就行，结果完全不是那么回事。',
            '本以为多涂几层能更持久，结果适得其反。',
            '以为早上弄好就行了，谁能想到下午就垮了。'
        ],
        '从需求开始': [
            '想早上多睡几分钟，但底妆又不能太马虎。',
            '想找到简单有效的方法，但一直没找到。',
            '想让妆面撑久一点，但总是事与愿违。'
        ],
        '先给结论': [
            '其实问题根本不在产品上。',
            '其实方法比产品重要得多。',
            '其实前面几步做对了，后面就轻松了。'
        ],
        '先限定人群': [
            '如果是油皮同胞，一定要看完这篇。',
            '如果你也是早上赶时间上班族，看这篇就对了。',
            '跟我一样容易被种草的姐妹，一定要看。'
        ],
        '先提醒误区': [
            '别以为产品选对了就万事大吉。',
            '别再只盯着产品看了。',
            '不要以为步骤越多越好。'
        ],
        '先说使用结果': [
            '用了一段时间后发现，真的不是产品的事。',
            '试了之后才知道，之前完全搞错了。',
            '改了方法之后，底妆真的稳多了。'
        ]
    };

    const strategy = strategies[Math.floor(Math.random() * strategies.length)];
    const hookOptions = templates[strategy] || templates['从自己经历开始'];

    let hook = hookOptions[Math.floor(Math.random() * hookOptions.length)];

    // 检查避免开头
    let attempts = 0;
    while (attempts < 10) {
        const start = hook.substring(0, 6);
        if (!avoidStarts.includes(start)) {
            break;
        }
        hook = options[Math.floor(Math.random() * options.length)];
        attempts++;
    }

    return {
        hook,
        strategy,
        timestamp: Date.now()
    };
}

/**
 * 正文生成 - 5种以上明显不同的骨架
 */
function generateBody(material, options = {}) {
    // 5种以上明显不同的正文骨架
    const skeletons = [
        {
            name: '经历分享式',
            // 切入点：从个人真实经历切入，先说问题
            intro_pattern: '先说问题：',
            template: [
                '先说问题：我在夏天最怕的就是底妆撑不住。早上出门还好好的，一到下午就各种问题。\n\n为什么会这样：主要是因为出油加上氧化，妆面慢慢就扛不住了。我试了很多方法，终于找到管用的。\n\n我的方法：首先是妆前不要涂太厚，其次是用控油妆前，最后用持妆力好的粉底。这三步缺一不可。\n\n现在我早上化完妆，到晚上回家妆面还是完整的。新手不建议学我，能先把基础打好就够用了。'
            ]
        },
        {
            name: '问题导向式',
            // 切入点：从普遍问题痛点切入，列举式
            intro_pattern: '夏天底妆最容易遇到的问题是',
            template: [
                '夏天底妆最容易遇到的问题就是脱妆、斑驳、油光。这几点真的让人很崩溃。\n\n原因分析：主要是因为出油后粉底氧化，加上温度高，妆面就慢慢垮了。不是产品的问题，是方法没对。\n\n解决办法：1. 妆前用控油产品 2. 粉底少量多次 3. 最后用定妆喷雾。这三步坚持下来，妆面稳很多。\n\n适合谁：适合油皮和混油皮，干皮可能要调整。效果因人而异，仅供参考。'
            ]
        },
        {
            name: '对比反思式',
            // 切入点：从踩坑和对比经验切入
            intro_pattern: '我之前也是一直换',
            template: [
                '我之前也是一直换粉底，觉得是产品的问题。后来换多了才发现，真正影响持妆的不是粉底本身，而是前面的步骤。\n\n对比一下：用了三年的粉底，换了十几个，最后发现方法对的话，普通粉底也能持妆一整天。\n\n差别在于：1. 妆前控油 2. 上妆手法 3. 定妆。这三点比换产品重要一万倍。\n\n适合谁：如果是跟我一样的油皮，真的建议先调方法再换产品，省钱效果又好。'
            ]
        },
        {
            name: '场景带入式',
            // 切入点：从具体场景切入，带时间线
            intro_pattern: '早上赶时间的时候',
            template: [
                '早上赶时间的时候，根本没耐心慢慢弄。结果就是底妆随便涂涂，一到下午就开始后悔。\n\n直到后来我学聪明了：早上只需要做好三步，妆面就能稳一整天。第一步，妆前只喷控油喷雾。第二步，粉底只要一点点。第三步，用散粉快速定妆。\n\n下午再也没出现过斑驳脱妆的情况。赶时间的姐妹们，这套方法真的适合我们。'
            ]
        },
        {
            name: '反常识式',
            // 切入点：从反常识角度切入，打破固有认知
            intro_pattern: '一直以为是产品的问题',
            template: [
                '一直以为是产品的问题，结果换了十几个粉底都没用。 后来才发现，原来问题根本不在粉底上。\n\n真相是：90%的持妆问题都是妆前和定妆没做好。粉底只是最后一步，前面的步骤才是关键。\n\n我的转变：不再执着于换产品，而是把妆前换成控油型，定妆换成烘焙法。效果立竿见影。\n\n如果你也在不停换粉底，建议先停停，看看是不是方法的问题。'
            ]
        },
        {
            name: '结果先行式',
            // 切入点：先说结果，再解释原因
            intro_pattern: '3步搞定',
            template: [
                '3步搞定!比之前省时间多了。之前每天早上要花半小时弄底妆，现在只需要十分钟。\n\n第一步，妆前只用控油保湿二合一的产品，不要叠加太多。第二步，粉底点涂上脸，用粉扑拍开就行。第三步，用定妆喷雾锁妆，等自然干。\n\n坚持了两周，妆面从下午就崩变成全天完整。方法对了，真的能省很多时间。'
            ]
        },
        {
            name: '问答式',
            // 切入点：通过问答形式展开
            intro_pattern: '是不是经常遇到',
            template: [
                '是不是经常遇到这种情况：早上化好的妆，一到下午就惨不忍睹?别急，我来告诉你原因。\n\nQ：为什么会脱妆? A：出油+氧化。\n\nQ：是不是产品不好? A：不一定，可能是方法问题。\n\nQ怎么解决? A：控油妆前+少量粉底+定妆喷雾。\n\n这个组合我用了半年，妆面稳得一批。姐妹们可以试试。'
            ]
        },
        {
            name: '清单式',
            // 切入点：清单列举，直接给方法
            intro_pattern: '只需要3步',
            template: [
                '只需要3步，别再搞那么复杂。油皮持妆真的不需要那么多产品。\n\n1. 妆前：控油妆前乳。只要这一步，不要叠加精华。\n\n2. 上妆：粉底少量多次。用手指点涂，粉扑拍开。\n\n3. 定妆：散粉+定妆喷雾。先用散粉控油，再用喷雾成膜。\n\n就这三步，坚持下来底妆能多撑4个小时。新手也能学会。'
            ]
        }
    ];

    // 根据material的内容选择不同骨架，确保差异化
    const noteId = material.note_id || '';
    const hash = noteId.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const selectedIndex = hash % skeletons.length;

    const skeleton = skeletons[selectedIndex];
    const content = skeleton.template[0];

    return {
        body: content,
        skeleton: skeleton.name,
        intro_pattern: skeleton.intro_pattern,
        timestamp: Date.now()
    };
}

/**
 * 评论痛点内容生成 - 真正差异化
 * 每篇内容根据note_id和素材生成不同的痛点
 */
function generateCommentContent(material) {
    const noteId = material.note_id || '';
    const contentType = material.content_type || '';
    const category = material.category || '';

    // 基于note_id生成确定的痛点组合，确保差异化
    const hash = noteId.split('').reduce((a, b) => a + b.charCodeAt(0), 0);

    // 不同内容类型对应的痛点库
    const painPointBanks = {
        '教程': [
            '新手会不会太难学不会?',
            '需要准备哪些产品?',
            '具体每一步要多久?',
            '早上赶时间来得及吗?',
            '需要什么工具?'
        ],
        '测评': [
            '这款产品和XX比怎么样?',
            '适合什么肤质?',
            '持久度到底好不好?',
            '性价比高不高?',
            '有平价替代吗?'
        ],
        '对比': [
            '到底该选哪个?',
            '区别到底在哪里?',
            '哪个更值得买?',
            '优缺点各是什么?',
            '新手推荐哪个?'
        ],
        '避坑': [
            '怎么做才能不踩坑?',
            '正确的方法是什么?',
            '已经踩坑了怎么办?',
            '如何判断自己是否做错?',
            '要注意哪些细节?'
        ],
        '清单': [
            '需要准备哪些东西?',
            '最核心的是哪几步?',
            '有没有更简单的版本?',
            '多久做一次?',
            '要坚持多久才有效?'
        ],
        '经验': [
            '真的有用吗?',
            '要坚持多久?',
            '有副作用吗?',
            '适合多大年龄?',
            '日常要注意什么?'
        ]
    };

    // 根据内容类型选择痛点库，默认为经验类
    const typeKey = contentType || '经验';
    const bank = painPointBanks[typeKey] || painPointBanks['经验'];

    // 确保每次选择不同的痛点组合
    const selectedPainPoints = [];
    for (let i = 0; i < 3; i++) {
        const idx = (hash + i * 7) % bank.length;
        selectedPainPoints.push(bank[idx]);
    }

    const content = selectedPainPoints.map((p, i) => {
        return `${i + 1}. ${p}`;
    }).join('\n');

    return {
        content: '大家最关心的几个问题：\n' + content,
        pain_points_used: selectedPainPoints,
        content_type: typeKey,
        timestamp: Date.now()
    };
}

/**
 * 评论回复建议生成 - 真正差异化
 * 每篇内容根据note_id生成不同的回复建议
 */
function generateReplySuggestions(material) {
    const noteId = material.note_id || '';
    const contentType = material.content_type || '';
    const category = material.category || '';

    // 基于note_id生成确定的选择
    const hash = noteId.split('').reduce((a, b) => a + b.charCodeAt(0), 0);

    // 不同内容类型对应的回复建议库
    const replyBanks = {
        '教程': [
            '这个方法我坚持了半年，真的很管用，新手也能学会',
            '需要的产品很简单，妆前乳+粉底+定妆喷雾就够了',
            '我早上化完妆到晚上回家妆面还是完整的，你可以试试',
            '一共只需要10分钟，比之前省时间多了',
            '最重要的是第三步定妆，前两步做好了基本没问题'
        ],
        '测评': [
            '我用了两周，个人感觉控油效果很明显',
            '这款更适合油皮，干皮用可能会干',
            '性价比挺高的，学生党也能入手',
            '和同价位比，这款持妆力更强',
            '建议先买小样试试，合适再入正装'
        ],
        '对比': [
            '如果预算够的话选第二个，追求性价比选第一个',
            '我用下来觉得区别主要在持妆力上',
            '其实新手选第一个就够了，更容易上手',
            '两个我都用过，第二个明显更省时间',
            '主要看你的需求，第一个更注重效果，第二个更方便'
        ],
        '避坑': [
            '千万不能这样!我之前就是踩了这个坑',
            '正确的方法是这样的，你试一下就知道',
            '其实很多人都会忽略这一点',
            '只要避开这些误区，基本就不会出问题',
            '我之前也踩过，后来改对了就好了'
        ],
        '清单': [
            '这三点最重要，其他都是辅助',
            '我每天早上都按这个流程来，真的很省时间',
            '核心在于第一步，后面的都是细节',
            '新手能做好这3步就够用了',
            '最重要的是坚持，三天打鱼两天晒网没用'
        ],
        '经验': [
            '我是油皮，用这个方法持妆一整天没问题',
            '坚持了三个月，确实有变化',
            '这个方法适合大多数人，你可以试试',
            '我之前也是这样的，后来改对了就好了',
            '亲身经历告诉你，真的管用'
        ]
    };

    // 根据内容类型选择回复库
    const typeKey = contentType || '经验';
    const bank = replyBanks[typeKey] || replyBanks['经验'];

    // 确保每次选择不同的回复组合
    const selectedReplies = [];
    for (let i = 0; i < 3; i++) {
        const idx = (hash + i * 11) % bank.length;
        selectedReplies.push(bank[idx]);
    }

    return {
        suggestions: selectedReplies,
        content_type: typeKey,
        timestamp: Date.now()
    };
}

/**
 * 图片提示词生成 - 真正差异化
 * 每篇内容明确不同的封面路线、信息卡路线、镜头角度、场景关键词
 */
function generateImagePrompts(material, options = {}) {
    const noteId = material.note_id || '';
    const contentType = material.content_type || '';

    // 基于note_id生成确定的索引
    const hash = noteId.split('').reduce((a, b) => a + b.charCodeAt(0), 0);

    // 封面风格路线
    const coverStyles = [
        { name: '自然生活感', scene: 'bedroom morning light', angle: '45度侧光', keywords: ['自然光', '卧室', '早晨'] },
        { name: '精致展示感', scene: 'vanity table top view', angle: '俯视', keywords: ['梳妆台', '产品', '极简'] },
        { name: '对比冲击感', side_by_side: true, scene: 'comparison shot', angle: '平视对比', keywords: ['对比', 'beforeafter', '左右'] },
        { name: '手部特写感', scene: 'hands holding product', angle: '手部特写', keywords: ['手拿', '特写', '质感'] },
        { name: '场景代入感', scene: 'bathroom mirror', angle: '镜面自拍', keywords: ['浴室', '镜子', '日常'] },
        { name: '专业棚拍感', scene: 'white background studio', angle: '正面平拍', keywords: ['纯色背景', '工作室', '产品'] }
    ];

    // 信息卡风格
    const infoCardStyles = [
        { name: '清单卡片', layout: 'checklist', keywords: ['步骤', '清单', '数字'] },
        { name: '对比卡片', layout: 'comparison', keywords: ['对比', '左右', '优缺点'] },
        { name: '要点卡片', layout: 'highlight', keywords: ['重点', '高亮', '关键词'] },
        { name: '步骤卡片', layout: 'step_by_step', keywords: ['步骤', '教程', '顺序'] },
        { name: 'tips卡片', layout: 'tips', keywords: ['小技巧', '建议', '注意'] }
    ];

    // 镜头角度
    const angles = [
        '45度侧光', '俯视', '平视', '侧拍', '特写', '远景'
    ];

    // 选择不同的组合
    const coverIdx = hash % coverStyles.length;
    const card1Idx = (hash + 3) % infoCardStyles.length;
    const card2Idx = (hash + 7) % infoCardStyles.length;
    const angleIdx = hash % angles.length;

    const selectedCover = coverStyles[coverIdx];
    const selectedCard1 = infoCardStyles[card1Idx];
    const selectedCard2 = infoCardStyles[card2Idx];
    const selectedAngle = angles[angleIdx];

    // 构建差异化提示词
    const coverPrompt = `Casual iPhone snapshot of a young Asian woman, ${selectedCover.scene}, subtle makeup wear, ${selectedAngle}, authentic Xiaohongshu lifestyle feeling, not studio`;

    const card1Prompt = `Clean ${selectedCard1.layout} style card, ${selectedCard1.keywords.join(' ')}, white background, minimal design, Xiaohongshu template style`;

    const card2Prompt = `Clean ${selectedCard2.layout} style card, ${selectedCard2.keywords.join(' ')}, white background, minimal design, Xiaohongshu template style`;

    return {
        cover_prompt: coverPrompt,
        cover_style: selectedCover.name,
        cover_angle: selectedAngle,
        cover_keywords: selectedCover.keywords,

        card1_prompt: card1Prompt,
        card1_style: selectedCard1.name,
        card1_keywords: selectedCard1.keywords,

        card2_prompt: card2Prompt,
        card2_style: selectedCard2.name,
        card2_keywords: selectedCard2.keywords,

        // 避免重复的标记
        avoid_repeat: {
            scene: selectedCover.scene,
            angle: selectedAngle,
            keywords: [...new Set([...selectedCover.keywords, ...selectedCard1.keywords, ...selectedCard2.keywords])]
        },

        timestamp: Date.now()
    };
}

/**
 * 生成完整帖子
 */
function generateFullPost(material, history = {}) {
    console.log('===============================================');
    console.log('生成完整帖子');
    console.log('===============================================\n');

    // 1. 标题
    const titleResult = generateTitle(material, {
        avoidPrefixes: history.avoid_prefixes || []
    });
    console.log(`标题: ${titleResult.title}`);

    // 2. 首句
    const hookResult = generateHook(material, {
        avoidStarts: history.avoid_hooks || []
    });
    console.log(`首句: ${hookResult.hook}`);

    // 3. 正文
    const bodyResult = generateBody(material);
    console.log(`正文骨架: ${bodyResult.skeleton}`);
    console.log(`正文开头: ${bodyResult.intro_pattern}`);
    console.log(`正文: ${bodyResult.body.substring(0, 50)}...`);

    // 4. 评论痛点内容
    const commentContent = generateCommentContent(material);
    console.log(`评论痛点: ${commentContent.content}`);
    console.log(`痛点来源类型: ${commentContent.content_type}`);

    // 5. 回复建议
    const replySuggestions = generateReplySuggestions(material);
    console.log(`回复建议(${replySuggestions.content_type}): ${replySuggestions.suggestions?.join(' | ')}`);

    // 6. 图片
    const imagePrompts = generateImagePrompts(material);
    console.log(`封面提示词: ${imagePrompts.cover_prompt?.substring(0, 50)}...`);
    console.log(`封面风格: ${imagePrompts.cover_style}, 角度: ${imagePrompts.cover_angle}`);
    console.log(`信息卡1: ${imagePrompts.card1_style}, 关键词: ${imagePrompts.card1_keywords?.join(',')}`);
    console.log(`信息卡2: ${imagePrompts.card2_style}, 关键词: ${imagePrompts.card2_keywords?.join(',')}`);

    const fullPost = {
        note_id: material.note_id,
        category: material.category,
        content_type: material.content_type,
        crowd_tags: material.crowd_tags,

        title: titleResult.title,
        title_strategy: titleResult.strategy,

        hook: hookResult.hook,
        hook_strategy: hookResult.strategy,

        body: bodyResult.body,
        body_skeleton: bodyResult.skeleton,
        intro_pattern: bodyResult.intro_pattern,

        // 评论相关 - 完整差异化
        comment_content: commentContent.content,
        comment_pain_points: commentContent.pain_points_used,
        comment_content_type: commentContent.content_type,

        reply_suggestions: replySuggestions.suggestions,
        reply_content_type: replySuggestions.content_type,

        // 图片提示词 - 完整差异化
        cover_prompt: imagePrompts.cover_prompt,
        cover_style: imagePrompts.cover_style,
        cover_angle: imagePrompts.cover_angle,
        cover_keywords: imagePrompts.cover_keywords,

        card1_prompt: imagePrompts.card1_prompt,
        card1_style: imagePrompts.card1_style,
        card1_keywords: imagePrompts.card1_keywords,

        card2_prompt: imagePrompts.card2_prompt,
        card2_style: imagePrompts.card2_style,
        card2_keywords: imagePrompts.card2_keywords,

        image_avoid_repeat: imagePrompts.avoid_repeat,

        generate_time: Date.now()
    };

    console.log('\n生成完成');

    return fullPost;
}

// 导出
module.exports = {
    generateTitle,
    generateHook,
    generateBody,
    generateCommentContent,
    generateReplySuggestions,
    generateImagePrompts,
    generateFullPost
};

if (require.main === module) {
    console.log('Generate Module Ready');
}