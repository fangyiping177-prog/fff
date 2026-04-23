/**
 * 登录后保持浏览器，让用户确认
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const COOKIE_FILE = path.join(__dirname, 'data', 'db', 'xhs_cookies.json');

async function main() {
    console.log('===============================================');
    console.log('小红书登录助手');
    console.log('===============================================\n');

    const browser = await chromium.launch({
        headless: false,
        slowMo: 50
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    // 打开登录页面
    await page.goto('https://www.xiaohongshu.com/explore', {
        waitUntil: 'networkidle',
        timeout: 30000
    });

    console.log('浏览器已打开');
    console.log('');
    console.log('===============================================');
    console.log('请扫码登录，登录成功后告诉我');
    console.log('我会继续执行抓取');
    console.log('===============================================');
    console.log('');
    console.log('浏览器保持打开中...');

    // 等待用户输入确认
    // 这里暂停，等待用户完成登录后手动关闭浏览器或继续
    await new Promise(() => {});
}

main().catch(console.error);