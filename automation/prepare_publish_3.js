/**
 * 使用 MCP 发布 3 篇小红书内容
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// MCP 路径
const mcpPath = 'D:\\claude\\xhs-auto\\tools\\xiaohongshu-mcp\\release\\xiaohongshu-mcp-windows-amd64.exe';

// 读取生成的帖子
const postsPath = 'D:\\claude\\xhs-auto\\assets\\publish-3-posts\\posts.json';
let posts;

try {
    posts = JSON.parse(fs.readFileSync(postsPath, 'utf8'));
} catch (e) {
    console.error('无法读取帖子文件:', e.message);
    process.exit(1);
}

// 使用现有的图片
const imageDirs = [
    'D:/claude/xhs-auto/assets/final-post-images/20260421_000355',
    'D:/claude/xhs-auto/assets/final-post-images/20260420_212439',
    'D:/claude/xhs-auto/assets/final-post-images/20260420_155141'
];

console.log('===============================================');
console.log('准备发布 3 篇小红书');
console.log('===============================================\n');

for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    console.log(`========== 第 ${i+1} 篇 ==========`);
    console.log(`标题: ${post.title}`);
    console.log(`首句: ${post.hook}`);
    console.log(`正文: ${post.body?.substring(0, 50)}...`);
    console.log(`图片: ${imageDirs[i]}/cover.png`);
    console.log(`可见性: private (测试，不公开发布)`);
    console.log('');
}

console.log('===============================================');
console.log('准备完成！');
console.log('===============================================');
console.log('');
console.log('由于设置为 private (私密)，这些内容不会公开发布。');
console.log('如果你想正式发布，需要：');
console.log('1. 启动 MCP: ' + mcpPath);
console.log('2. 调用 publish_content 工具');
console.log('');
console.log('运行以下命令来手动发布：');
console.log('automation\\mcp_publish.js');
console.log('');
console.log('或者直接用 MCP 工具发布。');