/**
 * 完整测试 - 生成5篇内容 + 数据库验证
 */

const fs = require('fs');
const path = require('path');

const db = require('./db');
const select = require('./select');
const generate = require('./generate');
const check = require('./check');
const publish = require('./publish');

console.log('===============================================');
console.log('Pipeline V2 - 完整测试 (5篇内容)');
console.log('===============================================\n');

// 1. 初始化数据库
console.log('【1. 初始化数据库】');
db.initDB();

// 2. 准备模拟抓取数据
console.log('\n【2. 模拟抓取数据】');
const rawNotes = [
    { note_id: 'note_001', title: '油皮用什么粉底液不容易脱妆', desc: '夏天出油快', user: '美妆博主A', likes: 2500, collects: 300, comments: 45, category: 'beauty', source_keyword: '粉底' },
    { note_id: 'note_002', title: '妆前保湿是喷喷雾还是湿敷好', desc: '妆前保湿方法', user: '护肤达人B', likes: 1800, collects: 200, comments: 38, category: 'beauty', source_keyword: '保湿' },
    { note_id: 'note_003', title: '夏天底妆步骤要不要那么复杂', desc: '简化流程', user: '通勤族C', likes: 1200, collects: 150, comments: 28, category: 'beauty', source_keyword: '步骤' },
    { note_id: 'note_004', title: '是不是换粉底就能解决出油', desc: '出油原因分析', user: '护肤小白D', likes: 980, collects: 100, comments: 22, category: 'beauty', source_keyword: '出油' },
    { note_id: 'note_005', title: '如何快速搞定底妆出门', desc: '快速上妆', user: '上班族E', likes: 850, collects: 90, comments: 18, category: 'beauty', source_keyword: '快速' },
    { note_id: 'note_006', title: '3步搞定夏天油皮底妆', desc: '简单方法', user: '美妆教程F', likes: 3200, collects: 400, comments: 65, category: 'beauty', source_keyword: '3步' },
    { note_id: 'note_007', title: '油皮 vs 干皮粉底测评', desc: '对比测评', user: '测评博主G', likes: 2100, collects: 250, comments: 42, category: 'beauty', source_keyword: '测评' },
    { note_id: 'note_008', title: '这几个误区千万不要踩', desc: '避坑指南', user: '护肤老司机H', likes: 1500, collects: 180, comments: 35, category: 'beauty', source_keyword: '误区' },
    { note_id: 'note_009', title: '推荐几个自用好物', desc: '好物推荐', user: '种草达人I', likes: 2800, collects: 350, comments: 55, category: 'beauty', source_keyword: '推荐' },
    { note_id: 'note_010', title: '真实使用反馈', desc: '心得分享', user: '真实用户J', likes: 900, collects: 80, comments: 15, category: 'beauty', source_keyword: '反馈' }
];

// 添加评论 (使用 comments 字段)
for (let i = 0; i < rawNotes.length; i++) {
    rawNotes[i].comments = [
        { user: '用户Q1', content: '油皮能用吗?', likes: 5 },
        { user: '用户Q2', content: '价格多少?', likes: 3 },
        { user: '用户Q3', content: '干皮可以吗?', likes: 4 },
        { user: '用户Q4', content: '在哪买?', likes: 2 },
        { user: '用户Q5', content: '真的有用吗?', likes: 6 }
    ];
}

console.log(`抓取数据: ${rawNotes.length} 篇`);
console.log(`展示字段: note_id, title, user, likes, collects, comments, category`);

// 3. 原始入库
console.log('\n【3. 原始入库】');
db.insertRaw(rawNotes);
const rawCount = db.readDB('raw_master').length;
console.log(`raw_master.db: ${rawCount} 条`);

// 4. 清洗数据
console.log('\n【4. 清洗数据】');
const clean = require('./clean');
const cleanedNotes = clean.cleanBatch(rawNotes);
console.log(`清洗后: ${cleanedNotes.length} 篇`);
db.updateState('crawl', { status: 'cleaned' });

// 5. 分类
console.log('\n【5. 分类打标签��');
const classify = require('./classify');
const classifiedNotes = classify.classifyBatch(cleanedNotes);
console.log(`分类后: ${classifiedNotes.length} 篇`);

// 6. 写入分类库
console.log('\n【6. 写入分类库】');
db.insertClassified(classifiedNotes);
const beautyCount = db.readDB('beauty').length;
console.log(`beauty.db: ${beautyCount} 条`);
db.updateState('classify', { status: 'classified' });

// 7. 生成5篇内容
console.log('\n【7. 生成5篇内容】');
const history = db.getHistoryMemory();
const generatedPosts = [];

for (let i = 0; i < 5; i++) {
    const material = {
        note_id: `note_00${i+1}`,
        note_title: rawNotes[i].title,
        note_desc: rawNotes[i].desc,
        content_type: classifiedNotes[i]?.content_type || 'experience',
        crowd_tags: classifiedNotes[i]?.crowd_tags || ['油皮'],
        pain_points: ['产品选择', '使用方法'],
        comment_questions: rawNotes[i].comments_list?.slice(0, 3).map(c => ({ user: c.user, content: c.content })) || []
    };

    console.log(`\n--- 第 ${i+1} 篇 ---`);
    const post = generate.generateFullPost(material, history);
    generatedPosts.push(post);

    // 质量检查
    const result = check.qualityCheckLoop(post, material, history);
    console.log(`质检: ${result.pass ? '通过' : '失败'}`);
}

// 8. 展示生成结果
console.log('\n===============================================');
console.log('【生成结果汇总】');
console.log('===============================================');

for (let i = 0; i < generatedPosts.length; i++) {
    const post = generatedPosts[i];
    console.log(`\n--- 第 ${i+1} 篇 ---`);
    console.log(`【标题】${post.title}`);
    console.log(`【首句】${post.hook}`);
    console.log(`【正文】${post.body?.substring(0, 50)}...`);
    console.log(`【评论痛点】${post.comment_content}`);
    console.log(`【回复建议】${post.reply_suggestions?.join(', ')}`);
    console.log(`【图片】${post.cover_prompt?.substring(0, 40)}...`);
}

// 9. 入库生成结果
console.log('\n===============================================');
console.log('【8. 入库生成结果】');
console.log('===============================================');
for (const post of generatedPosts) {
    db.insertGenerated(post);
}
const genCount = db.readDB('generated_content').length;
console.log(`generated_content.db: ${genCount} 条`);

// 10. 进入发布队列
console.log('\n【9. 进入发布队列】');
for (const post of generatedPosts) {
    publish.addToQueue(post, { mode: 'queue' });
}
const queueCount = db.readDB('publish_queue').length;
console.log(`publish_queue.db: ${queueCount} 条`);

// 11. 查看所有数据库
console.log('\n===============================================');
console.log('【数据库汇总】');
console.log('===============================================');
console.log(`raw_master.db: ${db.readDB('raw_master').length} 条`);
console.log(`beauty.db: ${db.readDB('beauty').length} 条`);
console.log(`generated_content.db: ${db.readDB('generated_content').length} 条`);
console.log(`publish_queue.db: ${db.readDB('publish_queue').length} 条`);
console.log(`history_memory.db: ${db.readDB('history_memory').length} 条`);
console.log(`pipeline_state.db: ${db.readDB('pipeline_state').length} 条`);

// 12. 质量检查拆解
console.log('\n===============================================');
console.log('【质量检查拆解 - 第1篇】');
console.log('===============================================');
const testPost = generatedPosts[0];
const testHistory = [];
const titleCheck = check.checkTitle(testPost.title, testHistory);
const hookCheck = check.checkHook(testPost.hook, testHistory);
const bodyCheck = check.checkBody(testPost.body);
const imageCheck = check.checkImagePrompt(testPost.cover_prompt, testHistory);

console.log(`标题检查: ${titleCheck.pass ? '通过' : '失败'} - ${titleCheck.reason}`);
console.log(`首句检查: ${hookCheck.pass ? '通过' : '失败'} - ${hookCheck.reason}`);
console.log(`正文检查: ${bodyCheck.pass ? '通过' : '失败'} - ${bodyCheck.reason}`);
console.log(`图片检查: ${imageCheck.pass ? '通过' : '失败'} - ${imageCheck.reason}`);

// 13. 测试去重和定向重写
console.log('\n===============================================');
console.log('【去重测试】');
console.log('===============================================');

// 制造容易撞的内容
const duplicateMaterial = {
    note_id: 'dup_001',
    note_title: '油皮用什么粉底液不容易脱妆',
    note_desc: '重复测试',
    content_type: 'experience',
    crowd_tags: ['油皮'],
    pain_points: [],
    comment_questions: []
};

const dupPost1 = generate.generateTitle(duplicateMaterial, {});
const dupPost2 = generate.generateTitle(duplicateMaterial, {});

console.log(`标题1: ${dupPost1.title}`);
console.log(`标题2: ${dupPost2.title}`);

// 放到历史去重检查
const testHistory2 = [{ title_prefix: dupPost1.title?.substring(0, 4) }];
const dupCheck = check.checkTitle(dupPost2.title, testHistory2);
console.log(`去重检测: ${dupCheck.pass ? '无重复' : '检测到重复 - ' + dupCheck.reason}`);

console.log('\n===============================================');
console.log('【完成】');
console.log('===============================================');