/**
 * Skill Generation Test Script
 * 测试标题骨架和首句 hook 的随机生成效果
 */

const fs = require('fs');
const path = require('path');

// 加载 skill 配置
const skillsDir = path.join(__dirname, 'skills');
const titleSkeleton = JSON.parse(fs.readFileSync(path.join(skillsDir, 'xhs-title-skeleton.json'), 'utf8'));
const hookGenerator = JSON.parse(fs.readFileSync(path.join(skillsDir, 'xhs-hook-generator.json'), 'utf8'));

// 随机工具函数
function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 黑名单检查
function isBlacklisted(text, blackList) {
    return blackList.some(word => text.includes(word));
}

// 填充标题骨架
function fillTitleSkeleton(skeleton, topic) {
    // 简单的模板填充
    return skeleton
        .replace(/XXX/g, topic);
}

// 填充首句 hook
function fillHook(hook, topic) {
    return hook.replace(/XXX/g, topic);
}

// 生成一条内容
function generateContent(topic) {
    // 随机选标题骨架
    let titleSkeletonItem = randomItem(titleSkeleton.white_list);
    let title = fillTitleSkeleton(titleSkeletonItem.skeleton, topic);
    let titleType = titleSkeletonItem.type;

    // 如果标题命中黑名单，重试
    let attempts = 0;
    while (isBlacklisted(title, titleSkeleton.black_list) && attempts < 10) {
        titleSkeletonItem = randomItem(titleSkeleton.white_list);
        title = fillTitleSkeleton(titleSkeletonItem.skeleton, topic);
        titleType = titleSkeletonItem.type;
        attempts++;
    }

    // 随机选首句 hook
    let hookItem = randomItem(hookGenerator.white_list);
    let hook = fillHook(hookItem.hook, topic);
    let hookType = hookItem.type;

    // 如果首句命中黑名单，重试
    attempts = 0;
    while (isBlacklisted(hook, hookGenerator.black_list) && attempts < 10) {
        hookItem = randomItem(hookGenerator.white_list);
        hook = fillHook(hookItem.hook, topic);
        hookType = hookItem.type;
        attempts++;
    }

    return {
        title,
        title_type: titleType,
        hook,
        hook_type: hookType
    };
}

// 测试主题
const testTopic = "油皮脱妆";

// 运行 5 次测试
console.log("=".repeat(50));
console.log(`测试主题: ${testTopic}`);
console.log("=".repeat(50));

for (let i = 1; i <= 5; i++) {
    const result = generateContent(testTopic);
    console.log(`\n--- 第 ${i} 次 ---`);
    console.log(`标题: ${result.title}`);
    console.log(`  类型: ${result.title_type}`);
    console.log(`首句: ${result.hook}`);
    console.log(`  类型: ${result.hook_type}`);
}

console.log("\n" + "=".repeat(50));
console.log("测试完成");
console.log("=".repeat(50));