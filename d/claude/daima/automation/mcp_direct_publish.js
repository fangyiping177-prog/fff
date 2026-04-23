/**
 * Direct MCP publish via child process
 */

const { spawn } = require('child_process');
const path = require('path');

const mcpPath = 'D:\\claude\\xhs-auto\\tools\\xiaohongshu-mcp\\release\\xiaohongshu-mcp-windows-amd64.exe';

const posts = [
    {
        title: "油皮脱妆的真凶找到了！不是粉底的锅",
        content: "我之前一直以为油皮脱妆是粉底的问题，直到最近才发现真相是这样的。夏天出油快不是产品的问题，而是方法没对。分享我的踩坑经验！",
        images: ["D:/claude/xhs-auto/assets/final-post-images/20260420_155141/cover.png"],
        visibility: "private"
    }
];

// Start MCP server
const mcp = spawn(mcpPath, ['-headless=false'], {
    stdio: ['pipe', 'pipe', 'pipe']
});

let buffer = '';
let initialized = false;

mcp.stdout.on('data', (data) => {
    const text = data.toString();
    buffer += text;
    console.log('MCP:', text);

    if (!initialized && text.includes('initialize')) {
        initialized = true;
    }
});

mcp.stderr.on('data', (data) => {
    console.error('MCP Error:', data.toString());
});

// Wait for MCP to start then send initialize
setTimeout(() => {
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
    console.log('Sent initialize');

    // Then publish
    setTimeout(() => {
        const publishMsg = JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/call',
            params: {
                name: 'publish_content',
                arguments: posts[0]
            }
        }) + '\n';

        mcp.stdin.write(publishMsg);
        console.log('Sent publish request');
    }, 2000);

}, 3000);