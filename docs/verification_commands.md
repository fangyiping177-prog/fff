# 最小验证命令说明

## 1. 生成 1 篇待发布样稿

```bash
cd D:\claude\xhs-auto\automation
node test_angle_driven_content.js
```

**预期输出**: 3 套文案结果，每套包含标题、首句、正文

**通过标准**:
- 标题检查: PASS
- 首句检查: PASS
- 正文检查: PASS

---

## 2. 生成 5 篇 A/B 样稿

```bash
cd D:\claude\xhs-auto\automation
node run_mainline_ab_test.js
```

**预期输出**: 5 篇样稿 + 批次去重结果

**通过标准**:
- 5 篇全部检查 PASS
- 标题前缀重复: 0 对
- 首句前缀重复: 0 对

---

## 3. 检查 images 数组

运行主线后检查输出的 JSON:

```bash
cat assets/final-post-images/{timestamp}/post_data.json
```

**通过标准**:
- `image_count` = 3
- `images` 数组包含 3 个 PNG 文件路径

---

## 4. 检查标题/首句批次去重

在运行 `run_mainline_ab_test.js` 后查看输出:

```
批次去重结果:
  标题前缀重复: X 对
  首句前缀重复: X 对
```

**通过标准**:
- 两者都为 0 对

---

## 快速验证脚本

如果只需要快速验证文案链，可以直接运行：

```bash
cd D:\claude\xhs-auto\automation
node test_angle_driven_content.js
```

如果需要完整验证（包括图片生成），运行主线脚本：

```powershell
cd D:\claude\xhs-auto\automation
.\run_mainline_production_v1.ps1
```

**注意**: 主线脚本不会真正发布，只会生成待发布数据。