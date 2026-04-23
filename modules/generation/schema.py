# Generation 数据结构定义

from typing import List, Optional
from dataclasses import dataclass, field, asdict


# 标题
@dataclass
class Title:
    """标题"""
    text: str = ""
    type: str = ""       # 痛点型/结果型/人群型/对比型/避坑型
    score: float = 0.0   # 质量分


# 首句钩子
@dataclass
class OpeningHook:
    """首句钩子"""
    text: str = ""
    type: str = ""       # 痛点型/结论前置型/情绪反差型
    score: float = 0.0


# 正文段落
@dataclass
class BodySection:
    """正文段落"""
    section: str = ""    # hook/pain_point/solution/recommendation/closing
    content: str = ""
    keywords: List[str] = field(default_factory=list)


# 配图方案
@dataclass
class ImagePlan:
    """配图方案"""
    image_index: int = 0
    purpose: str = ""    # 封面/痛点/效果/对比/步骤/总结
    suggested_content: str = ""
    related_section: str = ""  # 对应的正文段落
    template_type: str = ""   # before_after/demo/result/list/step


# 内容结构
@dataclass
class ContentStructure:
    """内容结构"""
    type: str = ""              # 教程步骤式/清单罗列式/对比式/避坑式
    sections: List[str] = field(default_factory=list)


# 生成结果
@dataclass
class GenerationResult:
    """生成结果"""
    note_id: str = ""

    # 选题
    target_topic: str = ""
    target_audience: str = ""
    selected_angle: str = ""
    angle_reason: str = ""

    # 结构
    selected_structure: str = ""

    # 标题
    titles: List[Title] = field(default_factory=list)

    # 首句
    opening_hooks: List[OpeningHook] = field(default_factory=list)

    # 正文
    body_sections: List[BodySection] = field(default_factory=list)

    # 结尾
    closing_lines: List[str] = field(default_factory=list)

    # 封面文案
    cover_text: str = ""

    # 配图方案
    image_plan: List[ImagePlan] = field(default_factory=list)

    # 标签建议
    tags_suggested: List[str] = field(default_factory=list)

    # 风险警告
    risk_warnings: List[str] = field(default_factory=list)

    # 质量分
    generation_score: float = 0.0

    # 状态
    is_valid: bool = True
    issues: List[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        """转换为字典"""
        data = asdict(self)
        data["titles"] = [asdict(t) for t in self.titles]
        data["opening_hooks"] = [asdict(h) for h in self.opening_hooks]
        data["body_sections"] = [asdict(s) for s in self.body_sections]
        data["image_plan"] = [asdict(i) for i in self.image_plan]
        return data

    def get_summary(self) -> dict:
        """获取摘要"""
        return {
            "note_id": self.note_id,
            "target_audience": self.target_audience,
            "selected_angle": self.selected_angle,
            "titles_count": len(self.titles),
            "hooks_count": len(self.opening_hooks),
            "body_sections_count": len(self.body_sections),
            "image_plan_count": len(self.image_plan),
            "generation_score": self.generation_score,
            "is_valid": self.is_valid,
        }


# ============================================================
# 模板配置
# ============================================================

# 结构模板
STRUCTURE_TEMPLATES = {
    "教程步骤式": {
        "sections": ["引入", "步骤1", "步骤2", "步骤3", "总结"],
        "image_type": "step",
    },
    "清单罗列式": {
        "sections": ["引入", "清单项1", "清单项2", "清单项3", "总结"],
        "image_type": "list",
    },
    "对比式": {
        "sections": ["引入", "A面", "B面", "对比", "结论"],
        "image_type": "comparison",
    },
    "避坑式": {
        "sections": ["引入", "坑点1", "坑点2", "避坑方法", "总结"],
        "image_type": "warning",
    },
    "总分式": {
        "sections": ["引入", "观点1", "观点2", "结论"],
        "image_type": "general",
    },
}


# 标题模板
TITLE_TEMPLATES = {
    "痛点型": [
        "{audience}必看！{pain_point}终于有救了",
        "{audience}的{痛点}到底怎么办？",
        "求救！{audience}的{痛点}真的太难了",
        "{audience}姐妹进！{痛点}问题解决方法",
    ],
    "结果型": [
        "学会了！{audience}的{痛点}终于搞定",
        "实测有效！{audience}一定要知道",
        "{audience}亲测！{效果}也太香了吧",
        "意外收获！{audience}的{效果}惊到我了",
    ],
    "人群型": [
        "{audience}必入！年度好物分享",
        "{audience}必看！不看后悔系列",
        "{audience}必收！这些你值得拥有",
        "{audience}福音！这些产品真的绝了",
    ],
    "对比型": [
        "{audience}必看！A vs B 到底该选哪个",
        "{audience}测评！3款产品横评对比",
        "花了3个月！这才是{audience}该选的产品",
        "{audience}红黑榜！这些千万别买",
    ],
    "避坑型": [
        "{audience}必看！这些雷千万别踩",
        "{audience}拔草！这些产品真的不行",
        "后悔没早知道！{audience}避坑指南",
        "{audience}必避！这些智商税别再交了",
    ],
}


# 首句模板
HOOK_TEMPLATES = {
    "痛点型": [
        "谁懂啊！{audience}的{痛点}真的太难了...",
        "姐妹们！{audience}的{痛点}终于有救了！",
        "求问！有没有人知道{audience}的{痛点}怎么办？",
        "救命！{audience}的{痛点}快把我逼疯了！",
    ],
    "结论前置型": [
        "姐妹们！直接说结论：{结论}",
        "先说重点：{audience}选这个就对了！",
        "亲测结论：{效果}真的绝！",
        "作为一个{audience}，我直接说：{结论}",
    ],
    "情绪反差型": [
        "从{before}到{after}，我只用了{时间}！",
        "震惊！{audience}竟然能这样？",
        "太意外了！{效果}惊艳到我了！",
        "姐妹们！这件事真的刷新我的认知！",
    ],
}


# 结尾模板
CLOSING_TEMPLATES = [
    "姐妹们有问题评论区见！",
    "喜欢的话点个赞再走呀~",
    "你们还有什么问题？评论区告诉我！",
    "持续更新，喜欢的话关注我呀~",
    "码字不易，求点赞收藏！",
    "有问题评论区见，都会回复的~",
    "觉得有用的话点个赞支持一下吧！",
]


# 图片模板
IMAGE_TEMPLATES = {
    "tutorial": [
        {"purpose": "封面", "template": "before_after"},
        {"purpose": "步骤1", "template": "demo"},
        {"purpose": "步骤2", "template": "demo"},
        {"purpose": "步骤3", "template": "result"},
    ],
    "list": [
        {"purpose": "封面", "template": "list_intro"},
        {"purpose": "单品1", "template": "product_shot"},
        {"purpose": "单品2", "template": "product_shot"},
        {"purpose": "总结", "template": "result"},
    ],
    "comparison": [
        {"purpose": "封面", "template": "comparison_intro"},
        {"purpose": "A面", "template": "product_shot"},
        {"purpose": "B面", "template": "product_shot"},
        {"purpose": "对比", "template": "comparison_chart"},
    ],
    "warning": [
        {"purpose": "封面", "template": "warning_intro"},
        {"purpose": "坑点1", "template": "warning_shot"},
        {"purpose": "坑点2", "template": "warning_shot"},
        {"purpose": "建议", "template": "result"},
    ],
    "general": [
        {"purpose": "封面", "template": "result"},
        {"purpose": "观点1", "template": "demo"},
        {"purpose": "观点2", "template": "demo"},
        {"purpose": "总结", "template": "result"},
    ],
}


# 人群映射
AUDIENCE_MAPPING = {
    "油皮": "油皮姐妹",
    "干皮": "干皮姐妹",
    "敏感肌": "敏感肌姐妹",
    "痘肌": "痘肌姐妹",
    "学生党": "学生党",
    "上班族": "上班族",
    "新手": "新手小白",
    "孕期": "孕期妈妈",
}