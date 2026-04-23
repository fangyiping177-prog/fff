/**
 * MCP 抓取节奏测试脚本
 * 测试不同请求间隔下的稳定性
 */

const fs = require('fs');
const path = require('path');
const https = require('http');

// 使用原生 http 模块
function mcpRequest(url, method, reqId, params = {}, sessionId = null) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        const isHttps = urlObj.protocol === 'https:';
        const lib = isHttps ? require('https') : require('http');

        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream'
        };
        if (sessionId) {
            headers['mcp-session-id'] = sessionId;
        }

        const body = JSON.stringify({
            jsonrpc: '2.0',
            id: reqId,
            method: method,
            params: params
        });

        const options = {
            hostname: urlObj.hostname,
            port: urlObj.port || (isHttps ? 443 : 80),
            path: urlObj.pathname,
            method: 'POST',
            headers: headers
        };

        const startTime = Date.now();
        const req = lib.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const elapsed = Date.now() - startTime;
                const newSessionId = res.headers['mcp-session-id'];

                try {
                    const json = JSON.parse(data);
                    resolve({
                        success: true,
                        data: json,
                        elapsed,
                        status: res.statusCode,
                        sessionId: newSessionId
                    });
                } catch (e) {
                    resolve({
                        success: false,
                        error: e.message,
                        elapsed,
                        status: res.statusCode,
                        sessionId: newSessionId
                    });
                }
            });
        });

        req.on('error', (e) => {
            resolve({
                success: false,
                error: e.message,
                elapsed: Date.now() - startTime,
                status: 0
            });
        });

        req.write(body);
        req.end();
    });
}

// 解析命令行参数
const args = process.argv.slice(2);
let configName = '';
for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' || args[i] === '-c') {
        configName = args[i + 1];
    }
}

// 三档配置
const CONFIGS = {
    'A': { name: '保守', requestIntervalMs: 4000, detailIntervalMs: 6000, maxRetries: 2, maxConcurrency: 1, searchLimit: 5, detailLimit: 3 },
    'B': { name: '中档', requestIntervalMs: 2500, detailIntervalMs: 4000, maxRetries: 2, maxConcurrency: 1, searchLimit: 5, detailLimit: 3 },
    'C': { name: '快档', requestIntervalMs: 1500, detailIntervalMs: 2500, maxRetries: 2, maxConcurrency: 1, searchLimit: 5, detailLimit: 3 }
};

const CONFIG = CONFIGS[configName] || CONFIGS['B'];
const KEYWORD = '夏天油皮底妆';
const MCP_URL = 'http://localhost:18060/mcp';

// 结果记录
const result = {
    config: CONFIG,
    success: false,
    totalTime: 0,
    validResults: 0,
    errors: [],
    retries: 0,
    circuitBreaker: false,
    networkErrors: [],
    statusCodes: [],
    feeds: [],
    // 样本限制追踪
    searchLimit: 5,
    detailLimit: 3,
    searchResultCount: 0,
    detailRequestedCount: 0
};

let sessionId = null;

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTest() {
    const testStartTime = Date.now();
    console.log(`\n${'='.repeat(50)}`);
    console.log(`[测试] 档位 ${CONFIG.name}`);
    console.log(`参数: request=${CONFIG.requestIntervalMs}ms, detail=${CONFIG.detailIntervalMs}ms`);
    console.log(`${'='.repeat(50)}\n`);

    // Step 1: Initialize
    console.log('[1/4] Initialize...');
    const initResult = await mcpRequest(MCP_URL, 'initialize', 1, {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'xhs-speed-test', version: '1.0.0' }
    });

    if (!initResult.success) {
        console.log('[失败] Initialize 失败:', initResult.error);
        result.errors.push('Initialize failed');
        return result;
    }

    if (initResult.sessionId) {
        sessionId = initResult.sessionId;
    }
    console.log(`[OK] Session: ${sessionId ? '已获取' : '无'}`);

    // Step 2: Check login
    console.log('[2/4] Check login...');
    const loginResult = await mcpRequest(MCP_URL, 'tools/call', 2, {
        name: 'check_login_status',
        arguments: {}
    }, sessionId);

    if (!loginResult.success || !loginResult.data?.result?.content?.[0]?.text?.includes('✅')) {
        console.log('[失败] 未登录');
        result.errors.push('Not logged in');
        return result;
    }
    if (loginResult.sessionId && !sessionId) sessionId = loginResult.sessionId;
    console.log('[OK] 已登录');

    // Step 3: Search feeds (带请求间隔)
    console.log('[3/4] Search feeds (sample=3)...');
    let searchSuccess = false;
    for (let retry = 0; retry <= CONFIG.maxRetries; retry++) {
        if (retry > 0) {
            console.log(`  重试 ${retry}/${CONFIG.maxRetries}...`);
            result.retries++;
            await sleep(CONFIG.requestIntervalMs * 2);
        }

        const searchResult = await mcpRequest(MCP_URL, 'tools/call', 3, {
            name: 'search_feeds',
            arguments: { keyword: KEYWORD }
        }, sessionId);

        if (searchResult.sessionId && !sessionId) sessionId = searchResult.sessionId;
        result.statusCodes.push(searchResult.status);

        if (searchResult.success && searchResult.data?.result?.content) {
            const text = searchResult.data.result.content[0]?.text || '';
            try {
                const parsed = JSON.parse(text);
                result.feeds = parsed.feeds || [];
                result.searchResultCount = result.feeds.length;
                searchSuccess = true;
                console.log(`[OK] 搜索成功，获取 ${result.feeds.length} 条 (限制: ${result.searchLimit})`);
                break;
            } catch (e) {
                console.log(`[失败] 解析错误: ${e.message}`);
                result.errors.push('Parse error');
            }
        } else {
            console.log(`[失败] ${searchResult.error || 'HTTP ' + searchResult.status}`);
            if (searchResult.status === 403 || searchResult.status === 429) {
                result.networkErrors.push(`HTTP ${searchResult.status}`);
            }
            await sleep(CONFIG.requestIntervalMs);
        }
    }

    if (!searchSuccess) {
        console.log('[失败] 搜索失败');
        return result;
    }

    // 等待请求间隔
    await sleep(CONFIG.requestIntervalMs);

    // Step 4: Get feed detail (带间隔)
    console.log(`[4/4] Get feed details (limit=${CONFIG.detailLimit})...`);
    const sampleFeeds = result.feeds.slice(0, CONFIG.detailLimit);
    result.detailRequestedCount = sampleFeeds.length;
    const detailResults = [];

    for (let i = 0; i < sampleFeeds.length; i++) {
        const feed = sampleFeeds[i];
        const feedId = feed.id;
        const xsecToken = feed.xsecToken;

        console.log(`  [${i+1}/${sampleFeeds.length}] 获取 ${feedId}...`);

        let detailSuccess = false;
        for (let retry = 0; retry <= CONFIG.maxRetries; retry++) {
            if (retry > 0) {
                console.log(`    重试 ${retry}/${CONFIG.maxRetries}...`);
                result.retries++;
                await sleep(CONFIG.detailIntervalMs * 2);
            }

            const detailResult = await mcpRequest(MCP_URL, 'tools/call', 4 + i, {
                name: 'get_feed_detail',
                arguments: { feed_id: feedId, xsec_token: xsecToken }
            }, sessionId);

            if (detailResult.sessionId && !sessionId) sessionId = detailResult.sessionId;
            result.statusCodes.push(detailResult.status);

            if (detailResult.success && detailResult.data?.result?.content) {
                const text = detailResult.data.result.content[0]?.text || '';
                try {
                    const parsed = JSON.parse(text);
                    detailResults.push({ feedId, success: true, data: parsed });
                    detailSuccess = true;
                    console.log(`    [OK] 成功`);
                    break;
                } catch (e) {
                    console.log(`    [失败] 解析错误`);
                }
            } else {
                console.log(`    [失败] ${detailResult.error || 'HTTP ' + detailResult.status}`);
                if (detailResult.status === 403 || detailResult.status === 429) {
                    result.networkErrors.push(`HTTP ${detailResult.status}`);
                }
                await sleep(CONFIG.detailIntervalMs);
            }
        }

        if (!detailSuccess) {
            detailResults.push({ feedId, success: false });
        }

        // 请求间隔
        if (i < sampleFeeds.length - 1) {
            await sleep(CONFIG.detailIntervalMs);
        }
    }

    // 统计结果
    result.totalTime = Date.now() - testStartTime;
    result.success = searchSuccess && detailResults.filter(d => d.success).length > 0;
    result.validResults = detailResults.filter(d => d.success).length;
    result.detailSuccessCount = detailResults.filter(d => d.success).length;
    result.detailTotalCount = detailResults.length;

    // 输出结果
    console.log(`\n${'='.repeat(50)}`);
    console.log(`[结果] 档位 ${CONFIG.name}`);
    console.log(`${'='.repeat(50)}`);
    console.log(`是否成功: ${result.success ? '✅ 是' : '❌ 否'}`);
    console.log(`总耗时: ${(result.totalTime / 1000).toFixed(2)}s`);
    console.log(`有效结果: ${result.validResults}/${result.detailTotalCount} 条详情`);
    console.log(`样本限制: search_limit=${result.searchLimit}, detail_limit=${result.detailLimit}`);
    console.log(`实际返回: search_result=${result.searchResultCount}, detail_requested=${result.detailRequestedCount}`);
    console.log(`重试次数: ${result.retries}`);
    console.log(`状态码: ${JSON.stringify(result.statusCodes)}`);
    if (result.errors.length > 0) {
        console.log(`错误: ${JSON.stringify(result.errors.slice(0, 5))}`);
    }
    if (result.networkErrors.length > 0) {
        console.log(`网络错误: ${JSON.stringify(result.networkErrors)}`);
    }

    // 保存结果
    const outputPath = `D:/claude/xhs-auto/logs/speed_test_${CONFIG.name}_${Date.now()}.json`;
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf8');
    console.log(`\n详细结果: ${outputPath}`);

    return result;
}

// 运行测试
runTest().then(r => {
    console.log('\n[完成]');
    process.exit(0);
}).catch(err => {
    console.error('[错误]', err);
    process.exit(1);
});