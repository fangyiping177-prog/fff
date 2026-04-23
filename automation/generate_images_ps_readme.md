# PowerShell 图片生成脚本使用说明

## 快速开始

### 1. 运行脚本

```powershell
cd D:\claude\xhs-auto\automation
.\generate_images_from_api.ps1 -Theme "夏天油皮底妆"
```

### 2. 生成好的图片存哪里

`D:\claude\xhs-auto\assets\generated-images\`

文件名格式：
- `20260419_01_cover.png` - 封面图
- `20260419_02_method.png` - 方法展示图
- `20260419_03_result.png` - 效果展示图

### 3. 如果我要换主题，改哪个文件

修改提示词文件：
`D:\claude\xhs-auto\assets\image-prompts\{主题}-AI出图提示词.md`

例如换成"职场通勤防晒"：
1. 确保存在 `assets\image-prompts\职场通勤防晒-AI出图提示词.md`
2. 运行：`.\generate_images_from_api.ps1 -Theme "职场通勤防晒"`

---

## 依赖

- PowerShell 5.1+
- .env 文件中已配置 IMAGE_API_KEY

---

## 输出说明

脚本会自动：
1. 读取 .env 配置
2. 从提示词文件提取 3 个提示词（封面、方法、效果）
3. 提交 3 个图片生成任务
4. 轮询等待完成
5. 下载图片到 generated-images 目录