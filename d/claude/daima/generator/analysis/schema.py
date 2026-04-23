# Analysis 数据结构定义

from typing import List, Optional
from dataclasses import dataclass, field, asdict


# 内容类型
class ContentType:
    """内容类型"""
    RECOMMEND = "推荐"      # 推荐类
    REVIEW = "测评"       # 测评类
    WARNING = "避坑"      # 避坑类
    TUTORIAL = "教程"     # 教程类
    LIST = "清单"         # 清单类
    COMPARISON = "对比"    # 对比类
    STORY = "故事"       # 故事类
    QUESTION = "问答"     # 问答类
    UNKNOWN = "未知"      # 未知


# 切入角度
@dataclass
class Angle:
    """切入角度"""
    name: str = ""           # 角度名称
    description: str = ""  # 角度描述
    confidence: float = 0.0  # 置信度 0-1


# 正文结构
@dataclass
class NoteStructure:
    """正文结构"""
    type: str = ""              # 结构类型
    sections: List[str] = field(default_factory=list)  # 段落类型列表


# 痛点信息
@dataclass
class PainPointInfo:
    """痛点信息"""
    text: str = ""           # 痛点描述
    keywords: List[str] = field(default_factory=list)  # 关键词


# 卖点信息
@dataclass
class SellingPointInfo:
    """卖点信息"""
    text: str = ""           # 卖点描述
    keywords: List[str] = field(default_factory=list)  # 关键词


# 钩子句
@dataclass
class HookSentence:
    """钩子句"""
    text: str = ""           # 句子内容
    position: int = 0       # 位置（段落索引）
    type: str = ""           # 钩子类型


# 推荐句
@dataclass
class RecommendationSentence:
    """推荐句"""
    text: str = ""           # 句子内容
    position: int = 0       # 位置（段落索引）
    strength: str = ""       # 推荐强度: strong/medium/weak


# 分析结果
@dataclass
class AnalysisResult:
    """分析结果"""
    note_id: str = ""

    # 内容分析
    content_type: str = ""
    content_type_confidence: float = 0.0

    # 角度
    angles: List[Angle] = field(default_factory=list)

    # 结构
    structure: NoteStructure = field(default_factory=NoteStructure)

    # 痛点
    pain_points: List[PainPointInfo] = field(default_factory=list)

    # 卖点
    selling_points: List[SellingPointInfo] = field(default_factory=list)

    # 钩子句
    hook_sentences: List[HookSentence] = field(default_factory=list)

    # 推荐句
    recommendation_sentences: List[RecommendationSentence] = field(default_factory=list)

    # 摘要
    summary: str = ""

    # 状态
    is_valid: bool = True
    issues: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        """转换为字典"""
        data = asdict(self)
        # 处理嵌套对象
        data["angles"] = [asdict(a) for a in self.angles]
        data["structure"] = asdict(self.structure)
        data["pain_points"] = [asdict(p) for p in self.pain_points]
        data["selling_points"] = [asdict(s) for s in self.selling_points]
        data["hook_sentences"] = [asdict(h) for h in self.hook_sentences]
        data["recommendation_sentences"] = [asdict(r) for r in self.recommendation_sentences]
        return data

    def get_summary(self) -> dict:
        """获取摘要"""
        return {
            "note_id": self.note_id,
            "content_type": self.content_type,
            "angles_count": len(self.angles),
            "pain_points_count": len(self.pain_points),
            "selling_points_count": len(self.selling_points),
            "hook_count": len(self.hook_sentences),
            "recommendation_count": len(self.recommendation_sentences),
            "is_valid": self.is_valid,
        }


# 内容类型识别规则
CONTENT_TYPE_PATTERNS = {
    ContentType.RECOMMEND: [
        "推荐", "必入", "必买", "必收", "超爱", "爱了", "太香了",
        "亲测", "真实分享", "自用", "回购", "无限回购",
    ],
    ContentType.REVIEW: [
        "测评", "测评", "对比", "横评", "红黑榜", "避坑",
        "真实测评", "使用感受", "体验感", "效果",
    ],
    ContentType.WARNING: [
        "避坑", "踩雷", "雷区", "别买", "千万别", "不要买",
        "拔草", "黑榜", "失败的", "不推荐",
    ],
    ContentType.TUTORIAL: [
        "教程", "教学", "步骤", "技巧", "方法", "怎么画",
        "怎么化", "手法", "顺序", "手法", "配方",
    ],
    ContentType.LIST: [
        "清单", "合集", "必备", "list", "Top", "单品",
        "爱用物", "年度", "回购", "分享",
    ],
    ContentType.COMPARISON: [
        "对比", "测评", "区别", "哪个好", "怎么选",
        "平替", "替代", "vs", "VERSUS",
    ],
    ContentType.STORY: [
        "经历", "故事", "变化", "前后", "对比图",
        "逆袭", "蜕变", "打卡", "记录",
    ],
    ContentType.QUESTION: [
        "?", "？", "怎么样", "可以吗", "求问",
        "想问", "求助", "有人知道吗",
    ],
}


# 角度关键词映射
ANGLE_KEYWORDS = {
    "油皮": ["油皮", "混油", "大油田", "出油", "油光"],
    "干皮": ["干皮", "混干", "沙漠皮", "紧绷", "缺水"],
    "敏感肌": ["敏感肌", "过敏", "红血丝", "屏障"],
    "痘肌": ["痘肌", "长痘", "痘痘", "闭口", "痘印"],
    "黄黑皮": ["黄黑皮", "暗沉", "提亮", "美白"],
    "毛孔": ["毛孔", "粗大", "毛孔粗", "黑头"],
    "色斑": ["色斑", "斑点", "瑕疵", "雀斑"],
    "抗老": ["抗老", "紧致", "下垂", "皱纹", "细纹"],
    "学生党": ["学生党", "学生", "平价", "性价比"],
    "上班族": ["上班族", "通勤", "早八", "赶时间"],
    "新手": ["新手", "小白", "第一次", "入门"],
    "孕期": ["孕期", "孕妇", "哺乳", "产后"],
}


# 痛点关键词
PAIN_POINT_KEYWORDS = [
    "脱妆", "斑驳", "浮粉", "卡粉", "起皮",
    "暗沉", "发黄", "氧化", "变黄",
    "闷痘", "长痘", "过敏", "刺激",
    "干", "紧绷", "缺水", "起皮",
    "油", "出油", "油光", "脱妆",
    "贵", "性价比低", "不值", "冤大头",
    "难用", "鸡肋", "踩雷", "翻车",
    "不适合", "驾驭不了", "hold不住",
]


# 卖点关键词
SELLING_POINT_KEYWORDS = [
    "持久", "待机", "扛氧化", "不脱妆",
    "清透", "轻薄", "透气", "自然",
    "遮瑕", "覆盖", "隐形", "痘印",
    "保湿", "滋润", "补水", "不干",
    "控油", "清爽", "哑光", "干爽",
    "养肤", "护肤", "成分", "精华",
    "便携", "方便", "快速", "省时",
    "平价", "性价比", "便宜", "值",
    "好看", "美", "精致", "氛围",
]