/**
 * 重新扫码登录并抓取
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const COOKIE_FILE = path.join(__dirname, 'data', 'db', 'xhs_cookies.json');

async function loginAndCrawl() {
    console.log('===============================================');
    console.log('小红书登录 + 抓取');
    console.log('===============================================\n');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 100
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // 打开小红书
    console.log('打开小红书...');
    await page.goto('https://www.xiaohongshu.com/explore', {
        waitUntil: 'networkidle',
        timeout: 60000
    });

    console.log('');
    console.log('===============================================');
    console.log('请扫码登录！');
    console.log('===============================================');

    // 等待用户登录
    await page.waitForFunction(() => {
        // 检查是否显示用户头像或昵称
        const html = document.body.innerHTML;
        return !html.includes('登录后查看') || html.includes('userNick') || html.includes('nickname');
    }, { timeout: 120000 });

    console.log('登录成功！');

    // 保存cookies
    const cookies = await context.cookies();
    const localStorage = await page.evaluate(() => JSON.stringify(localStorage));

    const saveData = {
        cookies: cookies,
        localStorage: localStorage,
        timestamp: Date.now()
    };

    fs.writeFileSync(COOKIE_FILE, JSON.stringify(saveData, null, 2));
    console.log('✓ 登录状态已保存');

    // 搜索
    const keyword = '油皮底妆';
    console.log(`\n搜索: ${keyword}`);

    await page.goto(`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}&type=51`, {
        waitUntil: 'networkidle',
        timeout: 60000
    });

    await page.waitForTimeout(5000);

    // 提取笔记
    const notes = await page.evaluate(() => {
        const results = [];

        // 获取页面中所有文本内容，找到搜索结果
        const bodyText = document.body.innerText;

        // 按换行分割，查找包含标题和点赞数的行
        const lines = bodyText.split('\n').filter(line => line.trim());

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            // 找包含赞的行
            if (line.includes('赞') && line.length > 10 && line.length < 100) {
                // 提取标题（去掉结尾的赞xxx）
                const title = line.replace(/\d+[\.wW万]*赞.*$/, '').trim();
                const likeMatch = line.match(/(\d+[\.wW万]*)/);
                const likes = likeMatch ? likeMatch[0] + '赞' : '0';

                if (title.length > 5 && !title.includes('登录')) {
                    results.push({ title, likes });
                }
            }
        }

        return results;
    });

    console.log(`\n找到 ${notes.length} 条笔记:`);
    notes.slice(0, 10).forEach((note, i) => {
        console.log(`${i+1}. ${note.title.substring(0, 35)} - ${note.likes}`);
    });

    // 保存
    if (notes.length > 0) {
        fs.writeFileSync('data/db/raw_master.json', JSON.stringify(notes, null, 2));
        console.log('\n✓ 已保存到 data/db/raw_master.json');
    }

    await browser.close();
    console.log('\n完成！');
}

loginAndCrawl().catch(console.error);