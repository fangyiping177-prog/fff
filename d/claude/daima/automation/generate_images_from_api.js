/**
 * APIMart 图片生成脚本
 * 使用 OpenAI SDK (OpenAI-compatible)
 *
 * 使用方法: node generate_images_from_api.js <主题>
 * 示例: node generate_images_from_api.js 夏天油皮底妆
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// 加载环境变量
function loadEnv() {
  const envPaths = [
    path.join(__dirname, '..', '.env'),
    path.join(__dirname, '..', '.env.txt'),
    path.join(process.cwd(), '.env'),
    path.join(process.cwd(), '.env.txt')
  ];

  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      console.log(`    读取配置文件: ${envPath}`);
      const envContent = fs.readFileSync(envPath, 'utf8');
      const envVars = {};
      envContent.split('\n').forEach(line => {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match && match[1].trim() && match[2].trim()) {
          envVars[match[1].trim()] = match[2].trim();
        }
      });
      return envVars;
    }
  }
  return {};
}

const envVars = loadEnv();

// 配置
const CONFIG = {
  IMAGE_API_KEY: envVars.IMAGE_API_KEY || process.env.IMAGE_API_KEY || '',
  IMAGE_API_BASE_URL: envVars.IMAGE_API_BASE_URL || process.env.IMAGE_API_BASE_URL || 'https://api.apimart.ai/v1',
  IMAGE_MODEL: envVars.IMAGE_MODEL || process.env.IMAGE_MODEL || 'gpt-4o-image',
  IMAGE_OUTPUT_DIR: envVars.IMAGE_OUTPUT_DIR || process.env.IMAGE_OUTPUT_DIR || path.join(__dirname, '..', 'assets', 'generated-images'),
  IMAGE_SIZE: envVars.IMAGE_SIZE || process.env.IMAGE_SIZE || '1024x1024',
  IMAGE_COUNT: parseInt(envVars.IMAGE_COUNT) || parseInt(process.env.IMAGE_COUNT) || 1,
  POLL_INTERVAL: 3000,
  MAX_RETRIES: 60
};

// 使用 OpenAI SDK
const { OpenAI } = require('openai');

const openai = new OpenAI({
  apiKey: CONFIG.IMAGE_API_KEY,
  baseURL: CONFIG.IMAGE_API_BASE_URL
});

// 读取提示词
function readImagePlan(theme) {
  const planPath = path.join(__dirname, '..', 'assets', 'image-prompts', `${theme}-AI出图提示词.md`);
  if (fs.existsSync(planPath)) {
    return fs.readFileSync(planPath, 'utf8');
  }
  return null;
}

// 轮询任务状态 (使用 OpenAI SDK 的 HTTP 请求)
async function pollTaskStatus(taskId) {
  console.log('\n[2/4] 等待图片生成中...');

  for (let i = 0; i < CONFIG.MAX_RETRIES; i++) {
    const pollUrl = `/tasks/${taskId}?language=en`;
    console.log(`    ====== 轮询 ${i + 1}/${CONFIG.MAX_RETRIES} ======`);
    console.log(`    URL: ${CONFIG.IMAGE_API_BASE_URL}${pollUrl}`);

    try {
      const response = await openai.request({
        method: 'GET',
        url: pollUrl
      });

      const data = response.data;
      const status = data?.status || 'unknown';
      const progress = data?.progress || 0;

      console.log(`    status: ${status}, progress: ${progress}%`);
      console.log(`    响应: ${JSON.stringify(data).substring(0, 200)}`);

      if (status === 'completed') {
        console.log('    ✅ 图片生成完成!');
        return data;
      } else if (status === 'failed') {
        throw new Error(`图片生成失败: ${data.error || 'Unknown error'}`);
      }

      await new Promise(resolve => setTimeout(resolve, CONFIG.POLL_INTERVAL));
    } catch (err) {
      console.error(`    轮询错误: ${err.message}`);
      await new Promise(resolve => setTimeout(resolve, CONFIG.POLL_INTERVAL));
    }
  }

  throw new Error('图片生成超时');
}

// 获取图片 URL
function getImageUrls(result) {
  const images = result?.result?.images;
  if (images && images.length > 0) {
    return images.map(img => img.url?.[0] || img.url);
  }
  return [];
}

// 下载图片
async function downloadImage(url, filename) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filename);
    const protocol = url.startsWith('https') ? https : http;

    protocol.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(filename);
      });
    }).on('error', (err) => {
      fs.unlink(filename, () => {});
      reject(err);
    });
  });
}

// 主函数
async function main() {
  const theme = process.argv[2] || '夏天油皮底妆';

  console.log('='.repeat(50));
  console.log('APIMart 图片生成工具 (OpenAI SDK)');
  console.log('='.repeat(50));
  console.log(`主题: ${theme}`);
  console.log(`API: ${CONFIG.IMAGE_API_BASE_URL}`);
  console.log(`模型: ${CONFIG.IMAGE_MODEL}`);
  console.log(`输出目录: ${CONFIG.IMAGE_OUTPUT_DIR}`);

  if (!CONFIG.IMAGE_API_KEY) {
    console.error('\n❌ 错误: 请在 .env 文件中设置 IMAGE_API_KEY');
    process.exit(1);
  }

  // 确保输出目录存在
  const outputDir = path.resolve(CONFIG.IMAGE_OUTPUT_DIR);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // 读取提示词
  const promptContent = readImagePlan(theme);
  if (!promptContent) {
    console.error(`\n❌ 错误: 找不到 ${theme} 的 AI 出图提示词`);
    console.log(`   请确保文件存在: assets/image-prompts/${theme}-AI出图提示词.md`);
    process.exit(1);
  }

  // 提取提示词
  const promptMatch = promptContent.match(/完整提示词示例[\s\S]*?```[\s\S]*?```/);
  let prompt = '';

  if (promptMatch) {
    const codeBlock = promptMatch[0];
    const promptLines = codeBlock.split('\n').filter(line => !line.startsWith('```') && !line.startsWith('完整提示词示例'));
    prompt = promptLines.join(' ').trim();
  }

  if (!prompt) {
    console.error('\n❌ 错误: 无法从提示词文件中提取有效提示词');
    process.exit(1);
  }

  console.log(`\n[0/4] 准备生成图片...`);
  console.log(`    提示词: ${prompt.substring(0, 100)}...`);

  try {
    // 生成图片 - 使用 OpenAI SDK
    console.log('\n[1/4] 请求生成图片...');
    console.log(`    URL: ${CONFIG.IMAGE_API_BASE_URL}/images/generations`);
    console.log(`    Model: ${CONFIG.IMAGE_MODEL}`);

    const response = await openai.images.generate({
      model: CONFIG.IMAGE_MODEL,
      prompt: prompt,
      n: CONFIG.IMAGE_COUNT,
      size: CONFIG.IMAGE_SIZE
    });

    console.log(`    响应: ${JSON.stringify(response).substring(0, 500)}`);

    let result;
    let imageUrls = [];

    // 检查是否返回 task_id (异步)
    if (response.data && response.data[0] && response.data[0].task_id) {
      const taskId = response.data[0].task_id;
      console.log(`    ✅ 获取到 task_id: ${taskId}`);

      // 轮询任务状态
      const taskResult = await pollTaskStatus(taskId);
      imageUrls = getImageUrls(taskResult);
    }
    // 检查是否直接返回 url (同步)
    else if (response.data && response.data[0] && response.data[0].url) {
      console.log(`    ✅ 同步返回图片`);
      imageUrls = response.data.map(img => img.url);
    }
    // 检查 revised_prompt (DALL-E 3 等)
    else if (response.data && response.data[0] && response.data[0].revised_prompt) {
      console.log(`    ✅ DALL-E 3 风格返回 (无直接URL)`);
      imageUrls = [];
    }
    else {
      console.error(`    ❌ 未知响应格式: ${JSON.stringify(response).substring(0, 500)}`);
      throw new Error('无法从响应中提取图片 URL');
    }

    // 获取图片 URL
    console.log('\n[3/4] 获取图片 URL...');
    console.log(`    图片 URLs: ${JSON.stringify(imageUrls)}`);

    if (imageUrls.length === 0) {
      console.log('    ⚠️ 没有返回可下载的图片 URL');
      console.log('    响应数据:', JSON.stringify(response, null, 2));
      return;
    }

    // 下载图片
    console.log('\n[4/4] 下载图片...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const savedFiles = [];

    for (let i = 0; i < imageUrls.length; i++) {
      const url = imageUrls[i];
      const ext = url.includes('.png') ? 'png' : 'jpg';
      const filename = path.join(outputDir, `${theme}_${timestamp}_${i + 1}.${ext}`);
      console.log(`    下载 ${i + 1}/${imageUrls.length}: ${url}`);
      console.log(`    保存到: ${filename}`);

      await downloadImage(url, filename);
      savedFiles.push(filename);
      console.log(`    ✅ 已保存`);
    }

    console.log('\n' + '='.repeat(50));
    console.log('✅ 完成! 生成的文件:');
    savedFiles.forEach(f => console.log(`   - ${f}`));
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    if (error.response) {
      console.error('    响应:', JSON.stringify(error.response).substring(0, 500));
    }
    process.exit(1);
  }
}

main();