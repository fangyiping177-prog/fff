# Generation v2 数据结构定义

from typing import List, Optional, Dict, Any
from dataclasses import dataclass, field, asdict


# ============================================================
# 标题相关
# ============================================================

@dataclass
class TitleCandidate:
    """标题候选"""
    text: str = ""
    family: str = ""       # 标题家族
    intent: str = ""      # 标题意图
    score: float = 0.0   # 总分

    # 细分分数
    diversity_score: float = 0.0
    info_density_score: float = 0.0
    angle_match_score: float = 0.0
    readability_score: float = 0.0

    # 惩罚项
    cliché_penalty: float = 0.0
    prefix_penalty: float = 0.0
    semantic_penalty: float = 0.0


# ============================================================
# 首句相关
# ============================================================

@dataclass
class HookCandidate:
    """首句候选"""
    text: str = ""
    hook_type: str = ""      # hook类型
    score: float = 0.0

    # 细分分数
    novelty_score: float = 0.0
    hook_strength_score: float = 0.0
    angle_match_score: float = 0.0
    non_template_score: float = 0.0


# ============================================================
# 正文段落
# ============================================================

@dataclass
class BodySection:
    """正文段落"""
    section_type: str = ""     # hook/problem/solution/recommendation等
    content: str = ""
    source: str = ""          # 来自哪里
    length_hint: int = 0       # 预期长度
    angle_bind: str = ""         # 绑定的角度


@dataclass
class StructurePlan:
    """结构规划"""
    structure_type: str = ""
    sections: List[Dict] = field(default_factory=list)  # section 规划


# ============================================================
# 图片方案
# ============================================================

@dataclass
class ImageCandidate:
    """单张图片"""
    image_index: int = 0
    role: str = ""
    template_type: str = ""
    template_pack: str = ""      # 所属的图片pack
    purpose: str = ""
    related_section: str = ""
    suggested_visual: str = ""
    text_overlay: str = ""
    must_show: List[str] = field(default_factory=list)


# ============================================================
# 角度
# ============================================================

@dataclass
class AngleResult:
    """角度选择结果"""
    primary_angle: str = ""
    secondary_angle: str = ""
    target_audience: str = ""
    confidence: float = 0.0
    reason: str = ""

    # 评分
    clarity_score: float = 0.0
    specificity_score: float = 0.0
    usability_score: float = 0.0
    titleability_score: float = 0.0


# ============================================================
# 评分分解
# ============================================================

@dataclass
class ScoreBreakdown:
    """评分分解"""
    title_score: float = 0.0
    hook_score: float = 0.0
    body_score: float = 0.0
    image_score: float = 0.0
    diversity_score: float = 0.0
    compliance_score: float = 0.0

    total: float = 0.0


# ============================================================
# 生成结果 (扩展版)
# ============================================================

@dataclass
class GenerationResultV2:
    """生成结果v2"""
    note_id: str = ""

    # 选题
    target_topic: str = ""
    target_audience: str = ""

    # 角度
    primary_angle: str = ""
    secondary_angle: str = ""
    angle_result: AngleResult = None

    # 结构
    selected_structure: str = ""
    structure_plan: StructurePlan = None

    # 标题
    title_candidates: List[TitleCandidate] = field(default_factory=list)
    final_titles: List[str] = field(default_factory=list)

    # 首句
    hook_candidates: List[HookCandidate] = field(default_factory=list)
    final_hooks: List[str] = field(default_factory=list)

    # 正文
    body_sections: List[BodySection] = field(default_factory=list)

    # 结尾
    closing_lines: List[str] = field(default_factory=list)

    # 封面
    cover_text: str = ""

    # 图片
    image_plan: List[ImageCandidate] = field(default_factory=list)

    # 标签
    tags_suggested: List[str] = field(default_factory=list)

    # 风险警告
    risk_warnings: List[str] = field(default_factory=list)

    # 评分
    score_breakdown: ScoreBreakdown = None
    generation_score: float = 0.0

    # 审查
    review_notes: str = ""
    reroll_count: int = 0

    # 状态
    is_valid: bool = True
    issues: List[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        data = asdict(self)
        # 处理嵌套对象
        if self.angle_result:
            data["angle_result"] = asdict(self.angle_result)
        if self.structure_plan:
            data["structure_plan"] = asdict(self.structure_plan)
        data["title_candidates"] = [asdict(t) for t in self.title_candidates]
        data["hook_candidates"] = [asdict(h) for h in self.hook_candidates]
        data["body_sections"] = [asdict(b) for b in self.body_sections]
        data["image_plan"] = [asdict(i) for i in self.image_plan]
        if self.score_breakdown:
            data["score_breakdown"] = asdict(self.score_breakdown)
        return data


# ============================================================
# 模板系统
# ============================================================

# 标题家族模板
TITLE_FAMILIES = {
    "pain_direct": [  # 痛点直击型
        "{audience}的{痛点}还有救吗？",
        "{audience}真的别再这样了！",
        "求救！{audience}的{痛点}怎么办？",
        "{audience}必看！{痛点}克星来了",
        "{audience}别慌！{痛点}解决方法",
    ],
    "result_first": [  # 结果前置型
        "终于搞定！{audience}的{痛点}没了",
        "实测有效！{audience}都给我学",
        "{audience}亲测！{结果}真的香",
        "意外收获！{audience}get{结果}",
        "学会了！{audience}{结果}太简单",
    ],
    "crowd_targeted": [  # 人群定向型
        "{audience}必入！年度好物",
        "{audience}必看！不看后悔",
        "{audience}福音！这个真的绝",
        "只有{audience} 才懂的痛...",
        "{audience}专属！错过等一年",
    ],
    "comparison_conclusion": [  # 对比结论型
        "{audience}A vs B到底该选哪个",
        "3款热门测评！{audience}红黑榜",
        "花了3个月！这就是差距",
        "{audience}对比！看完不再纠结",
        "{audience}横评！数据说话",
    ],
    "avoid_warning": [  # 避坑提醒型
        "{audience}必避！这些智商税",
        "拔草！{audience}真的达咩",
        "后悔没早告诉{audience}的",
        "{audience}别踩！这些坑不要",
        "{audience}避雷！用了真的后悔",
    ],
    "budget_focus": [  # 低预算型
        "{audience}平价替代！不到一半钱",
        "学生党狂喜！{audience}低成本",
        "穷鬼{audience}快乐膜！",
        "{audience}性价比之王！才两位数",
        "{audience}平替！效果一样价格",
    ],
    "scenario_in": [  # 场景代入型
        "早八{audience}通勤妆！5分钟",
        "约会{audience}小心机！",
        "拍照{audience}必备！出片神器",
        "面试{audience}加分妆容！",
        "海边{audience}不脱妆指南",
    ],
    "counter常识": [  # 反常识型
        "{audience}竟然都做错了？",
        "90%的{audience}都搞反了",
        "千万别再{audience}了！",
        "{audience}的真相是这个！",
        "原来{audience}一直错在这",
    ],
}

# 标题家族禁用起手
TITLE_BANNED_STARTS = [
    "姐妹们", "我不允许", "真的会谢", "答应我",
    "谁懂啊", "救命", "给我冲", "真的绝了",
    "全都给我去看", "都给我学", "不允许你不知道",
]

# 首句类型模板
HOOK_TEMPLATES = {
    "pain_open": [  # 痛点开门
        "谁懂啊！{audience}的{痛点}真的太难了...",
        "姐妹们！{audience}的{痛点}终于有救了！",
        "救命！{audience}的{痛点}快把我逼疯了！",
        "求问！有没有人知道{audience}的{痛点}怎么办？",
    ],
    "conclusion_first": [  # 结论前置
        "姐妹们！直接说结论：{结论}",
        "先说重点：{audience}选这个就对了！",
        "亲测结论：{结果}真的绝！",
        "作为一个{audience}，我直接说：{结论}",
    ],
    "contrast_conflict": [  # 反差冲突
        "从{before}到{after}，我只用了{time}！",
        "震惊！{audience}竟然能这样？",
        "太意外了！{结果}惊艳到我了！",
        "姐妹们！这件事真的刷新认知！",
    ],
    "scenario_in": [  # 场景代入
        "早上赶时间？{audience}必看这个！",
        "约会前急救？{audience}看过来！",
        "五一出行？{audience}必带！",
        "面试前？{audience}急救包！",
    ],
    "mistake_correct": [  # 误区纠偏
        "90%的{audience}都搞错了！",
        "别再{错误做法}了！正确方法是...",
        "{audience}一直错在这！",
        "{audience}的误区：{错误}",
    ],
    "result_compare": [  # 结果对照
        "左边是之前，右边是之后，对比也太大了！",
        "用之前 vs 用之后，闺蜜都惊了！",
        " Before vs After，这真的是同一个人？",
        "之前vs现在，我闺蜜以为换头了！",
    ],
}


# 图片模板Pack
IMAGE_TEMPLATE_PACKS = {
    "tutorial_steps_pack": {
        "name": "教程步骤包",
        "structure": "教程步骤式",
        "images": [
            {"role": "cover", "template": "before_after", "must_show": ["前后对比"]},
            {"role": "step1", "template": "demo", "must_show": ["手法演示"]},
            {"role": "step2", "template": "demo", "must_show": ["产品展示"]},
            {"role": "result", "template": "result", "must_show": ["最终效果"]},
        ]
    },
    "comparison_pack": {
        "name": "对比包",
        "structure": "对比式",
        "images": [
            {"role": "cover", "template": "comparison_intro", "must_show": ["对比主题"]},
            {"role": "option_a", "template": "product_shot", "must_show": ["A产品"]},
            {"role": "option_b", "template": "product_shot", "must_show": ["B产品"]},
            {"role": "chart", "template": "comparison_chart", "must_show": ["参数对比"]},
        ]
    },
    "checklist_pack": {
        "name": "清单包",
        "structure": "清单罗列式",
        "images": [
            {"role": "cover", "template": "list_intro", "must_show": ["清单列表"]},
            {"role": "item1", "template": "product_card", "must_show": ["单品1"]},
            {"role": "item2", "template": "product_card", "must_show": ["单品2"]},
            {"role": "summary", "template": "summary_card", "must_show": ["总结"]},
        ]
    },
    "avoid_mistake_pack": {
        "name": "避坑包",
        "structure": "避坑式",
        "images": [
            {"role": "cover", "template": "warning_intro", "must_show": ["避坑主题"]},
            {"role": "mistake1", "template": "warning_shot", "must_show": ["错误示范"]},
            {"role": "correct", "template": "correct_shot", "must_show": ["正确做法"]},
            {"role": "tip", "template": "tip_card", "must_show": ["建议"]},
        ]
    },
    "before_after_pack": {
        "name": "前后对比包",
        "structure": "故事式",
        "images": [
            {"role": "before", "template": "before_photo", "must_show": ["before状态"]},
            {"role": "process", "template": "process_photo", "must_show": ["过程"]},
            {"role": "after", "template": "after_photo", "must_show": ["after状态"]},
            {"role": "closeup", "template": "detail_shot", "must_show": ["细节"]},
        ]
    },
    "scenario_pack": {
        "name": "场景代入包",
        "structure": "场景式",
        "images": [
            {"role": "cover", "template": "scene_intro", "must_show": ["场景"]},
            {"role": "product", "template": "product_in_scene", "must_show": ["场景产品"]},
            {"role": "detail", "template": "detail_shot", "must_show": ["细节"]},
            {"role": "summary", "template": "result", "must_show": ["结果"]},
        ]
    },
    "decision_tree_pack": {
        "name": "决策树包",
        "structure": "问答式",
        "images": [
            {"role": "question", "template": "question_card", "must_show": ["问题"]},
            {"role": "option1", "template": "option_card", "must_show": ["选项1"]},
            {"role": "option2", "template": "option_card", "must_show": ["选项2"]},
            {"role": "recommendation", "template": "result", "must_show": ["推荐"]},
        ]
    },
    "summary_card_pack": {
        "name": "总结卡包",
        "structure": "经验总结式",
        "images": [
            {"role": "cover", "template": "summary_intro", "must_show": ["总结"]},
            {"role": "key1", "template": "point_card", "must_show": ["要点1"]},
            {"role": "key2", "template": "point_card", "must_show": ["要点2"]},
            {"role": "cta", "template": "result", "must_show": ["行动号召"]},
        ]
    },
    "faq_pack": {
        "name": "问答包",
        "structure": "问答式",
        "images": [
            {"role": "q1", "template": "question_card", "must_show": ["问题1"]},
            {"role": "a1", "template": "answer_card", "must_show": ["回答1"]},
            {"role": "q2", "template": "question_card", "must_show": ["问题2"]},
            {"role": "a2", "template": "answer_card", "must_show": ["回答2"]},
        ]
    },
    "ranking_pack": {
        "name": "排行包",
        "structure": "清单式",
        "images": [
            {"role": "cover", "template": "ranking_intro", "must_show": ["排行"]},
            {"role": "rank1", "template": "rank_card", "must_show": ["第1名"]},
            {"role": "rank2", "template": "rank_card", "must_show": ["第2名"]},
            {"role": "rank3", "template": "rank_card", "must_show": ["第3名"]},
        ]
    },
}


# 结构骨架定义
STRUCTURE_SKELETONS = {
    "教程步骤式": {
        "required_sections": [
            {"type": "hook", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "problem", "source": "pain_points", "min_len": 30, "max_len": 80},
            {"type": "step_1", "source": "selling_points", "min_len": 40, "max_len": 100},
            {"type": "step_2", "source": "selling_points", "min_len": 40, "max_len": 100},
            {"type": "step_3", "source": "selling_points", "min_len": 40, "max_len": 100},
            {"type": "caution", "source": "pain_points", "min_len": 20, "max_len": 50},
            {"type": "recommendation", "source": "selling_points", "min_len": 30, "max_len": 80},
            {"type": "closing", "source": "templates", "min_len": 15, "max_len": 30},
        ],
        "image_pack": "tutorial_steps_pack"
    },
    "清单罗列式": {
        "required_sections": [
            {"type": "hook", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "quick_conclusion", "source": "selling_points", "min_len": 30, "max_len": 60},
            {"type": "item_1", "source": "selling_points", "min_len": 50, "max_len": 120},
            {"type": "item_2", "source": "selling_points", "min_len": 50, "max_len": 120},
            {"type": "item_3", "source": "selling_points", "min_len": 50, "max_len": 120},
            {"type": "suitable_for", "source": "angles", "min_len": 20, "max_len": 50},
            {"type": "closing", "source": "templates", "min_len": 15, "max_len": 30},
        ],
        "image_pack": "checklist_pack"
    },
    "对比式": {
        "required_sections": [
            {"type": "hook", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "compare_target", "source": "title_clean", "min_len": 30, "max_len": 60},
            {"type": "dimension_1", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "dimension_2", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "dimension_3", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "who_choose_which", "source": "angles", "min_len": 30, "max_len": 80},
            {"type": "final_recommendation", "source": "selling_points", "min_len": 30, "max_len": 80},
        ],
        "image_pack": "comparison_pack"
    },
    "避坑式": {
        "required_sections": [
            {"type": "hook", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "common_mistake", "source": "pain_points", "min_len": 40, "max_len": 80},
            {"type": "why_wrong", "source": "pain_points", "min_len": 30, "max_len": 60},
            {"type": "correct_way", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "who_should_avoid", "source": "angles", "min_len": 20, "max_len": 50},
            {"type": "final_tip", "source": "selling_points", "min_len": 30, "max_len": 60},
        ],
        "image_pack": "avoid_mistake_pack"
    },
    "经验总结式": {
        "required_sections": [
            {"type": "hook", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "experience_intro", "source": "summary", "min_len": 40, "max_len": 80},
            {"type": "key_point_1", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "key_point_2", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "key_point_3", "source": "selling_points", "min_len": 50, "max_len": 100},
            {"type": "closing", "source": "templates", "min_len": 15, "max_len": 30},
        ],
        "image_pack": "summary_card_pack"
    },
    "问答式": {
        "required_sections": [
            {"type": "Q1", "source": "hooks", "min_len": 20, "max_len": 50},
            {"type": "A1", "source": "selling_points", "min_len": 40, "max_len": 100},
            {"type": "Q2", "source": "pain_points", "min_len": 20, "max_len": 50},
            {"type": "A2", "source": "selling_points", "min_len": 40, "max_len": 100},
            {"type": "closing", "source": "templates", "min_len": 15, "max_len": 30},
        ],
        "image_pack": "faq_pack"
    },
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


# 人群映射
AUDIENCE_MAPPING = {
    "油皮": "油皮姐妹", "干皮": "干皮姐妹", "敏感肌": "敏感肌姐妹",
    "痘肌": "痘肌姐妹", "学生党": "学生党", "上班族": "上班族",
    "新手": "新手小白", "孕期": "孕期妈妈", "黄黑皮": "黄黑皮姐妹",
}