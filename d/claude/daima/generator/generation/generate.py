# 文案生成模块
# 功能：生成标题、大纲、正文、标签

from pathlib import Path
from typing import List, Dict
import sys

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from modules import knowledge
except ImportError:
    from modules03_knowledge import knowledge


def generate_titles(keyword: str, style_rules: str = "", hot_titles: List[str] = None, count: int = 3) -> List[str]:
    """生成标题"""
    # 这个函数应该被 prompt 调用，这里提供基础结构
    # 实际生成由 Claude 根据知识库规则完成

    # 基础标题模板（供 fallback 使用）
    templates = [
        f"{keyword}必看！分享几个我用过的...",
        f"亲测有效！{keyword}的正确方式...",
        f"关于 {keyword}，我想说...",
    ]

    return templates[:count]


def generate_outline(keyword: str, topic: str = "", count: int = 2) -> List[str]:
    """生成大纲"""
    # 实际生成由 Claude 根据知识库规则完成
    outlines = [
        f"# {keyword}\n\n## 一、问题背景\n\n## 二、解决方案\n\n## 三、总结",
        f"# {keyword}\n\n## 痛点分析\n\n## 实用技巧\n\n## 产品推荐",
    ]

    return outlines[:count]


def generate_content(keyword: str, title: str, outline: str, style_rules: str = "", pain_points: List[str] = None) -> str:
    """生成正文"""
    # 实际生成由 Claude 根据知识库规则完成
    # 这里返回提示信息
    return ""


def generate_tags(keyword: str, count: int = 5) -> List[str]:
    """生成标签"""
    # 实际生成由 Claude 完成
    base_tags = [
        keyword,
        f"{keyword}分享",
        "护肤",
        "好物推荐",
        "真实分享"
    ]

    return base_tags[:count]


def deduplicate(new_titles: List[str], history_drafts: List[Dict]) -> List[str]:
    """去重检测"""
    # 获取历史标题
    history_titles = []
    for draft in history_drafts:
        content = draft.get("content", "")
        # 简单提取第一行作为标题
        lines = content.split("\n")
        if lines:
            title = lines[0].strip().strip("#").strip()
            if title:
                history_titles.append(title)

    # 过滤相似标题
    unique_titles = []
    for title in new_titles:
        is_duplicate = False
        for history in history_titles:
            # 简单相似度检测
            if title[:5] == history[:5]:  # 前5个字符相同
                is_duplicate = True
                break

        if not is_duplicate:
            unique_titles.append(title)

    return unique_titles


def generate_prompt(keyword: str, request: Dict) -> str:
    """生成完整的文案生成 prompt"""
    # 加载知识库
    style = knowledge.load_style_rules()
    topics = knowledge.load_topics()
    viral = knowledge.load_viral_analysis()
    hot_titles = knowledge.load_hot_titles(keyword)
    pain_points = knowledge.load_pain_points(keyword)
    benchmarks = knowledge.load_benchmarks(keyword)
    drafts = knowledge.load_drafts()

    prompt = f"""请帮我完成以下任务：

## 读取知识库
1. 风格规则：{len(style)} 字符
2. 选题池：{len(topics)} 字符
3. 爆文拆解：{len(viral)} 字符
4. 热门标题：{len(hot_titles)} 条
5. 评论痛点：{len(pain_points)} 条
6. 对标笔记：{len(benchmarks)} 篇
7. 历史草稿：{len(drafts)} 篇

## 本次需求
- 关键词：{keyword}
- 主题：{request.get('topic', '')}
- 内容：{request.get('content', '')}

## 生成要求
1. 遵守风格规则（真实、口语化、实用、不像广告）
2. 参考选题池选角度
3. 参考爆文拆解写标题、开头、结构
4. 参考热门标题规律拟标题（但不要照抄）
5. 参考评论痛点写用户关心的内容（用用户原声表达）
6. 参考对标笔记的优点（但不要照抄，要自己重新组织）
7. 不要重复历史草稿的标题、开头、结构、标签

## 输出格式
- 3个不同标题
- 2个不同大纲
- 1篇最终正文
- 5个标签
"""
    return prompt


__all__ = [
    "generate_titles",
    "generate_outline",
    "generate_content",
    "generate_tags",
    "deduplicate",
    "generate_prompt",
]