/**
 * 直接发布 3 篇小红书（使用 MCP）
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const mcpPath = 'D:\\claude\\xhs-auto\\tools\\xiaohongshu-mcp\\release\\xiaohongshu-mcp-windows-amd64.exe';

// 读取帖子
const postsPath = 'D:\\claude\\xhs-auto\\assets\\publish-3-posts\\posts.json';
const posts = JSON.parse(fs.readFileSync(postsPath, 'utf8'));

// 图片路径
const images = [
    'D:/claude/xhs-auto/assets/final-post-images/20260421_000355/cover.png',
    'D:/claude/xhs-auto/assets/final-post-images/20260420_212439/cover.png',
    'D:/claude/xhs-auto/assets/final-post-images/20260420_155141/cover.png'
];

// 组装帖子数据
const postsToPublish = posts.map((post, i) => ({
    title: post.title,
    content: post.hook + '\n\n' + post.body,
    images: [images[i]],
    visibility: 'public'  // 公开发布
}));

console.log('===============================================');
console.log('通过 MCP 发布 3 篇小红书');
console.log('===============================================\n');

// 启动 MCP
console.log('启动 MCP...');
const mcp = spawn(mcpPath, ['-headless=false'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: false
});

let buffer = '';
let initialized = false;
let published = 0;

mcp.stdout.on('data', (data) => {
    const text = data.toString();
    buffer += text;
    console.log('[MCP]', text);

    if (!initialized && text.includes('initialize')) {
        initialized = true;
        console.log('MCP 已初始化');
    }
});

mcp.stderr.on('data', (data) => {
    console.error('[MCP Error]', data.toString());
});

// 发送初始化
setTimeout(() => {
    if (!initialized) {
        const initMsg = JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {},
                clientInfo: { name: 'publisher', version: '1.0' }
            }
        }) + '\n';
        mcp.stdin.write(initMsg);
        console.log('发送初始化请求');
    }
}, 3000);

// 发布第一篇
setTimeout(() => {
    if (initialized && postsToPublish.length > 0) {
        const post = postsToPublish[0];
        const msg = JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/call',
            params: {
                name: 'publish_content',
                arguments: post
            }
        }) + '\n';
        mcp.stdin.write(msg);
        console.log('发送发布请求 #1:', post.title);
    }
}, 6000);

// 进程退出处理
setTimeout(() => {
    console.log('\n===============================================');
    console.log('发布请求已发送完成！');
    console.log('请在弹出的 MCP 窗口中确认发布。');
    console.log('===============================================');
    process.exit(0);
}, 10000);