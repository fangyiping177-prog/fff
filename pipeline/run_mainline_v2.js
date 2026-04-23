/**
 * Pipeline Mainline V2
 * 正式主线入口
 *
 * 完整流程:
 * 持续抓取 → 原始入库 → 清洗标准化 → 分类打标签 → 评论痛点归纳 → 写入分类库 →
 * 统一状态登记 → 历史去重与可用性判断 → 选题决策 → 从数据库组装素材包 →
 * 生成标题 → 生成首句 → 生成正文 → 生成评论痛点内容 → 生成评论回复建议 →
 * 生成3张图提示词 → 质量检查 → 重复检查 → 不合格定向重写 →
 * 合格后进入待发布队列 → 自动发布或人工审核后发布 →
 * 发布结果回流 → 更新历史库和素材权重
 */

const fs = require('fs');
const path = require('path');

// 模块引入
const crawler = require('./crawler');
const clean = require('./clean');
const classify = require('./classify');
const db = require('./db');
const select = require('./select');
const generate = require('./generate');
const check = require('./check');
const publish = require('./publish');

/**
 * 运行配置
 */
const CONFIG = {
    // 抓取配置
    crawl: {
        maxNotes: 20,
        fetchDetail: true,
        fetchComments: true,
        maxComments: 30,
        categories: ['beauty', 'home', 'life']
    },

    // 生成配置
    generate: {
        targetCount: 3
    },

    // 发布配置
    publish: {
        mode: 'queue', // 'auto' or 'queue'
        batchSize: 3
    }
};

/**
 * 主线流程
 */
async function runPipeline(options = {}) {
    const config = { ...CONFIG, ...options };

    console.log('===============================================');
    console.log('Pipeline V2 - 正式主线');
    console.log('===============================================');
    console.log(`开始时间: ${new Date().toISOString()}`);
    console.log('===============================================\n');

    // ===== 第一步: 初始化数据库 =====
    console.log('【第一步】初始化数据库');
    db.initDB();

    // ===== 第二步: 持续抓取 =====
    console.log('\n【第二步】持续抓取');
    const rawNotes = await crawler.crawlLoop(
        path.join(__dirname, '..', 'crawler'),
        config.crawl
    );

    // ===== 第三步: 原始入库 =====
    console.log('\n【第三步】原始入库');
    db.insertRaw(rawNotes);
    db.updateState('crawl', { status: 'raw_stored', count: rawNotes.length });

    // ===== 第四步: 清洗 =====
    console.log('\n【第四步】清洗数据');
    const cleanedNotes = clean.cleanBatch(rawNotes);
    db.updateState('clean', { status: 'cleaned', count: cleanedNotes.length });

    // ===== 第五步: 分类 =====
    console.log('\n【第五步】分类打标签');
    const classifiedNotes = classify.classifyBatch(cleanedNotes);
    db.insertClassified(classifiedNotes);
    db.updateState('classify', { status: 'classified', count: classifiedNotes.length });

    // ===== 第六-十步: 生成多篇内容 =====
    console.log('\n【第六-十步】生成内容');
    const generatedPosts = [];
    const history = db.getHistoryMemory();
    console.log(`当前历史库记录数: ${history.length}`);

    for (let i = 0; i < config.generate.targetCount; i++) {
        console.log(`\n--- 生成第 ${i+1}/${config.generate.targetCount} 篇 ---`);

        // 选题
        const material = select.assembleMaterialPackage(config.crawl.categories[0], {
            minValue: 'low'
        });

        if (!material) {
            console.log('无法获取素材，跳过');
            continue;
        }

        // 更新状态：被选中
        db.updateState(material.note_id, { status: 'selected', title: material.title_clean });

        // 生成完整帖子
        const post = generate.generateFullPost(material, history);

        // 更新状态：生成完成
        db.updateState(material.note_id, { status: 'generated', post_id: post.note_id || post.post_id });

        // 质量检查
        const checkResult = check.qualityCheckLoop(post, material, history);

        if (checkResult.pass) {
            console.log(`第 ${i+1} 篇质检通过`);
            console.log(`详细质检分数:`, checkResult.scores);
            generatedPosts.push(checkResult.post);

            // 更新状态：质检通过
            db.updateState(material.note_id, { status: 'quality_passed', scores: checkResult.scores });
        } else {
            console.log(`第 ${i+1} 篇质检失败`);
            console.log(`质检分数:`, checkResult.scores);
            if (checkResult.post) {
                generatedPosts.push(checkResult.post);
            }

            // 更新状态：质检失败但仍入队列
            db.updateState(material.note_id, { status: 'quality_failed', scores: checkResult.scores });
        }
    }

    console.log(`\n生成完成: ${generatedPosts.length} 篇`);

    // ===== 第十一步: 入库生成结果 =====
    console.log('\n【第十一步】入库生成结果');
    for (const post of generatedPosts) {
        const postId = post.note_id || post.post_id || `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        db.insertGenerated({ ...post, post_id: postId });
    }
    console.log(`generated_content.db 写入: ${generatedPosts.length} 条`);

    // ===== 第十二步: 进入发布队列 =====
    console.log('\n【第十二步】进入发布队列');
    for (const post of generatedPosts) {
        publish.addToQueue(post, { mode: config.publish.mode });
    }

    // 打印队列状态
    const queue = db.readDB('publish_queue');
    console.log(`\n发布队列当前状态: ${queue.length} 条`);

    // 打印状态总账
    const states = db.readDB('pipeline_state');
    console.log(`状态总账记录: ${states.length} 条`);
    if (states.length > 0) {
        console.log('最新状态链示例:');
        for (let i = Math.max(0, states.length - 3); i < states.length; i++) {
            console.log(`  ${states[i].note_id}: ${states[i].status_chain?.join(' → ') || states[i].current_status}`);
        }
    }

    // ===== 完成 =====
    console.log('\n===============================================');
    console.log('Pipeline V2 执行完成');
    console.log(`生成篇数: ${generatedPosts.length}`);
    console.log('===============================================');

    return {
        rawNotes: rawNotes.length,
        cleanedNotes: cleanedNotes.length,
        classifiedNotes: classifiedNotes.length,
        generatedPosts: generatedPosts.length,
        timestamp: Date.now()
    };
}

// 运行
if (require.main === module) {
    runPipeline().catch(console.error);
}

// 导出
module.exports = {
    runPipeline,
    CONFIG
};