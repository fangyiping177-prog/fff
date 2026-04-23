# 图片生成脚本使用说明

## 快速开始

### 1. 配置 API Key

在 `D:\claude\xhs-auto\.env` 文件中添加：

```
IMAGE_API_KEY=你的APIMart_API_Key
IMAGE_API_BASE_URL=https://api.apimart.ai/v1
IMAGE_MODEL=gpt-4o-image
IMAGE_OUTPUT_DIR=D:\claude\xhs-auto\assets\generated-images
IMAGE_SIZE=2:3
IMAGE_COUNT=1
```

### 2. 运行脚本

```bash
cd D:\claude\xhs-auto\automation
node generate_images_from_api.js 夏天油皮底妆
```

---

## 使用方法

### 命令格式

```
node generate_images_from_api.js <主题>
```

### 参数说明

| 参数 | 说明 | 示例 |
|------|------|------|
| 主题 | 对应 assets/image-prompts 下的提示词文件 | 夏天油皮底妆 |

### 示例

```bash
# 生成夏天油皮底妆主题的图片
node generate_images_from_api.js 夏天油皮底妆

# 生成其他主题的图片（需要先有对应的提示词文件）
node generate_images_from_api.js 职场通勤防晒
```

---

## 工作流程

脚本会：

1. **读取提示词** - 从 `assets/image-prompts/{主题}-AI出图提示词.md` 读取
2. **请求生成** - 调用 APIMart API
3. **轮询状态** - 等待图片生成完成（异步任务）
4. **下载保存** - 下载图片到 `assets/generated-images/`

---

## 输出结果

图片会保存到：`D:\claude\xhs-auto\assets\generated-images\`

文件名格式：`{主题}_{时间戳}_{序号}.jpg`

---

## 文件结构

```
D:\claude\xhs-auto\
├── .env                      # 配置文件（需要你填写 API Key）
├── .env.example              # 配置示例
├── automation\
│   └── generate_images_from_api.js   # 主脚本
└── assets\
    ├── image-prompts\        # AI 提示词
    │   └── 夏天油皮底妆-AI出图提示词.md
    └── generated-images\     # 生成的图片输出目录
```

---

## 常见问题

### Q: 提示词文件不存在
A: 需要先用 `generate_image_plan_prompt.txt` 生成图片方案和提示词

### Q: API 返回错误
A: 检查 `.env` 中的 `IMAGE_API_KEY` 是否正确

### Q: 图片生成超时
A: 增加脚本中的 `MAX_RETRIES` 或 `POLL_INTERVAL`

---

## 下一步

1. 填写 `.env` 文件中的 `IMAGE_API_KEY`
2. 运行 `node generate_images_from_api.js 夏天油皮底妆`
3. 查看 `assets/generated-images` 目录下的图片