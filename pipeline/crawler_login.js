/**
 * 小红书扫码登录脚本
 * 使用Playwright打开浏览器，让你扫码登录，然后保存登录状态
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const COOKIE_FILE = path.join(__dirname, 'data', 'db', 'xhs_cookies.json');

async function loginAndSaveCookies() {
    console.log('===============================================');
    console.log('小红书扫码登录');
    console.log('===============================================');
    console.log('');
    console.log('步骤1: 将打开Chrome浏览器');
    console.log('步骤2: 请用手机扫码登录小红书');
    console.log('步骤3: 登录成功后，浏览器会自动关闭');
    console.log('步骤4: 登录状态已保存');
    console.log('');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 100
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // 打开小红书登录页面
    console.log('正在打开小红书登录页面...');
    await page.goto('https://www.xiaohongshu.com/explore', {
        waitUntil: 'networkidle',
        timeout: 30000
    });

    // 等待扫码登录
    console.log('');
    console.log('===============================================');
    console.log('请用小红书APP扫码登录...');
    console.log('===============================================');

    try {
        // 等待用户登录成功（检测到登录状态变化）
        await page.waitForFunction(() => {
            const userInfo = document.querySelector('.user-info');
            return userInfo || document.cookie.includes('a1=');
        }, { timeout: 120000 }); // 2分钟超时

        console.log('登录成功！正在保存登录状态...');

        // 保存cookies
        const cookies = await context.cookies();
        const localStorage = await page.evaluate(() => JSON.stringify(localStorage));

        const saveData = {
            cookies: cookies,
            localStorage: localStorage,
            timestamp: Date.now()
        };

        // 确保目录存在
        const dir = path.dirname(COOKIE_FILE);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(COOKIE_FILE, JSON.stringify(saveData, null, 2));
        console.log(`登录状态已保存到: ${COOKIE_FILE}`);

        await browser.close();
        console.log('');
        console.log('===============================================');
        console.log('登录完成！可以继续执行抓取任务。');
        console.log('===============================================');

    } catch (e) {
        console.error('登录超时或失败:', e.message);
        await browser.close();
    }
}

loginAndSaveCookies().catch(console.error);