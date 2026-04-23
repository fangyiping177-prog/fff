# Obsidian 增强版发布操作说明

## 固定流程

1. **先读取 6 个 Obsidian 知识库文件**：

   **基础库（3个）**：
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\01-风格规则\风格规则.md`
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\02-选题池\选题池.md`
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\03-爆文拆解\爆文拆解.md`

   **热点素材库（3个）**：
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\04-热点素材库\热门标题\*.md`
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\04-热点素材库\评论痛点\*.md`
   - `D:\claude\xhs-auto\obsidian-sync\xhs-knowledge\04-热点素材库\对标笔记\*.md`

2. **再读取** `D:\claude\xhs-auto\content\post_request.txt`

3. **再读取** `D:\claude\xhs-auto\drafts\` 目录里的历史草稿

4. **按知识库规则生成新文案**：
   - 遵守风格规则（真实、口语化、实用、不像广告）
   - 参考选题池选角度
   - 参考爆文拆解写标题、开头、结构
   - **新增**：参考热门标题规律拟标题
   - **新增**：参考评论痛点写用户关心的内容
   - **新增**：参考对标笔记的优点，但不要照抄

5. **输出**：
   - 3个不同标题
   - 2个不同大纲
   - 1篇最终正文
   - 5个标签

6. **调用 publish_content 发布**：
   - 图片路径从 post_request.txt 读取
   - visibility 从 post_request.txt 读取
   - is_original: false

7. **发布完成后汇报**：
   - 最终采用的标题
   - 采用的角度
   - 最终的5个标签

---

## 文件结构

```
D:\claude\xhs-auto\
├── content\
│   ├── post_request.txt          # 本次发布需求
│   └── post_request_example.txt  # 示例
├── prompts\
│   └── xhs_nonrepeat_system.md
├── drafts\                       # 历史草稿
├── obsidian-sync\
│   └── xhs-knowledge\            # 知识库
│       ├── 01-风格规则\          # 风格规则
│       ├── 02-选题池\            # 选题池
│       ├── 03-爆文拆解\          # 爆文拆解
│       └── 04-热点素材库\        # 新增：热点素材库
│           ├── 热门标题\
│           ├── 评论痛点\
│           └── 对标笔记\
└── scripts\
    ├── publish_obsidian_enhanced.md
    └── publish_obsidian_enhanced_prompt.txt
```