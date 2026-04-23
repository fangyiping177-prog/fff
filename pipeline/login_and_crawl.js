/**
 * 扫码登录 - 只打开页面等待扫码
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const COOKIE_FILE = path.join(__dirname, 'data', 'db', 'xhs_cookies.json');

async function main() {
    console.log('===============================================');
    console.log('小红书扫码登录');
    console.log('===============================================');
    console.log('');
    console.log('请扫码登录，登录成功后浏览器会自动保存登录态');
    console.log('');

    // 使用用户Chrome配置
    const userDataDir = 'C:/Users/jiahao/AppData/Local/Google/Chrome/User Data/Default';

    try {
        const browser = await chromium.launchPersistentContext(
            userDataDir,
            {
                headless: false,
                slowMo: 100,
                args: ['--disable-blink-features=AutomationControlled']
            }
        );

        const pages = browser.pages();
        let page = pages[0];

        if (!page) {
            page = await browser.newPage();
        }

        // 打开小红书
        console.log('打开小红书...');
        await page.goto('https://www.xiaohongshu.com/explore', {
            waitUntil: 'networkidle',
            timeout: 60000
        });

        // 等待用户登录，检测登录成功
        console.log('');
        console.log('===============================================');
        console.log('请扫码登录...');
        console.log('===============================================');

        // 等待登录成功
        await page.waitForFunction(() => {
            const text = document.body.innerText;
            return !text.includes('登录后查看') || text.includes('创作中心');
        }, { timeout: 180000 });

        console.log('登录成功！');

        // 保存登录态
        const context = browser.contexts()[0];
        const cookies = await context.cookies();

        const saveData = {
            cookies: cookies,
            timestamp: Date.now()
        };

        fs.writeFileSync(COOKIE_FILE, JSON.stringify(saveData, null, 2));
        console.log('✓ 登录态已保存');

        // 开始抓取
        console.log('');
        console.log('开始抓取...');

        await page.goto('https://www.xiaohongshu.com/search_result?keyword=桃木剑&type=51', {
            waitUntil: 'networkidle'
        });

        await page.waitForTimeout(5000);

        const result = await page.evaluate(() => document.body.innerText);

        if (result.length > 2000) {
            const lines = result.split('\n').filter(l => l.trim().length > 5);
            const notes = [];
            lines.forEach(l => {
                if (l.includes('赞') && !l.includes('登录') && l.length < 60 && l.length > 10) {
                    const title = l.trim().replace(/\d+[\.wW万]*赞/, '').trim();
                    if (title.length > 3) notes.push(title);
                }
            });

            console.log(`\n找到 ${notes.length} 条笔记:`);
            notes.slice(0, 10).forEach((n, i) => {
                console.log(`${i + 1}. ${n}`);
            });

            // 保存
            fs.writeFileSync('data/db/raw_master.json', JSON.stringify(notes.map(t => ({ title: t })), null, 2));
            console.log('\n✓ 已保存到 data/db/raw_master.json');
        } else {
            console.log('未找到足够内容');
        }

        await browser.close();

    } catch (e) {
        console.error('错误:', e.message);
    }
}

main();