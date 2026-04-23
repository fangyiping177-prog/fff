# Cleaner 数据结构定义

from typing import Optional, List, Dict, Any
from dataclasses import dataclass, field, asdict
from datetime import datetime


@dataclass
class NoteStats:
    """笔记统计数据"""
    likes: int = 0
    comments: int = 0
    collects: int = 0
    shares: int = 0


@dataclass
class NoteAuthor:
    """笔记作者信息"""
    user_id: str = ""
    nickname: str = ""
    avatar: str = ""


@dataclass
class NoteImage:
    """图片信息"""
    url: str = ""
    width: int = 0
    height: int = 0
    is_cover: bool = False


@dataclass
class TextFeatures:
    """文本特征"""
    char_count: int = 0
    word_count: int = 0
    paragraph_count: int = 0
    avg_paragraph_length: int = 0
    has_emoji: bool = False
    emoji_count: int = 0
    has_hashtag: bool = False
    hashtag_count: int = 0
    has_mention: bool = False
    mention_count: int = 0
    has_link: bool = False
    link_count: int = 0
    has_phone: bool = False
    read_time_seconds: int = 0


@dataclass
class CleanResult:
    """清洗结果"""
    is_valid: bool = True
    issues: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)


# 清洗后的笔记数据结构
@dataclass
class CleanedNote:
    """清洗后的笔记数据"""
    # ID 和 URL
    note_id: str = ""
    url: str = ""

    # 标题
    title: str = ""
    title_clean: str = ""

    # 正文
    content_raw: str = ""
    content_clean: str = ""
    paragraphs: List[str] = field(default_factory=list)
    plain_text: str = ""

    # 作者
    author: str = ""
    author_info: NoteAuthor = field(default_factory=NoteAuthor)

    # 统计
    stats: NoteStats = field(default_factory=NoteStats)

    # 标签
    tags: List[str] = field(default_factory=list)

    # 图片
    images: List[NoteImage] = field(default_factory=list)

    # 时间
    publish_time: str = ""
    publish_time_normalized: Optional[datetime] = None

    # 文本特征
    text_features: TextFeatures = field(default_factory=TextFeatures)

    # 清洗结果
    clean_result: CleanResult = field(default_factory=CleanResult)

    # 可分析性
    is_usable_for_analysis: bool = True

    # 原始数据（保留引用）
    raw_data: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict:
        """转换为字典"""
        data = asdict(self)
        # 处理嵌套对象
        data["author_info"] = asdict(self.author_info)
        data["stats"] = asdict(self.stats)
        data["images"] = [asdict(img) for img in self.images]
        data["text_features"] = asdict(self.text_features)
        data["clean_result"] = asdict(self.clean_result)
        # 处理 datetime
        if self.publish_time_normalized:
            data["publish_time_normalized"] = self.publish_time_normalized.isoformat()
        else:
            data["publish_time_normalized"] = None
        return data

    def get_summary(self) -> dict:
        """获取摘要"""
        return {
            "note_id": self.note_id,
            "title": self.title_clean[:50] if self.title_clean else "",
            "char_count": self.text_features.char_count,
            "paragraph_count": self.text_features.paragraph_count,
            "tag_count": len(self.tags),
            "image_count": len(self.images),
            "is_usable": self.is_usable_for_analysis,
            "issue_count": len(self.clean_result.issues),
            "warning_count": len(self.clean_result.warnings),
        }


# 噪音类型常量
class NoiseType:
    """噪音类型"""
    FULL_TEXT = "full_text"           # 展开全文
    EDIT_BY = "edit_by"               # 编辑于
    IP_LOCATION = "ip_location"       # IP 属地
    XHS_BRAND = "xhs_brand"          # 小红书品牌词
    OPEN_LINK = "open_link"           # 打开看看
    HTML_TAG = "html_tag"             # HTML 标签
    ZERO_WIDTH = "zero_width"        # 零宽字符
    WHITESPACE = "whitespace"        # 连续空格/换行
    EMOJI_REPEAT = "emoji_repeat"    # 重复表情
    EMPTY_PARAGRAPH = "empty_paragraph"  # 空段落


# 清洗规则常量
class CleanRule:
    """清洗规则"""
    # 文本替换映射
    TEXT_REPLACEMENTS = [
        # 展开全文相关
        (r"全文\s*[:：]?\s*", ""),
        (r"点击?展开\s*全文", ""),
        (r"\[收起\]", ""),
        # 编辑于
        (r"编辑于\s*[\d年月日时分\s:]+", ""),
        (r"编辑于\s*\S+", ""),
        # IP 属地
        (r"IP属地[:：]?\s*\S+", ""),
        (r"来自\s*[\d.]+\.\d+", ""),
        # 小红书品牌词
        (r"小红书", ""),
        (r"xhs://[^\s]+", ""),
        (r"@小红书", ""),
        # 打开看看
        (r"打开看看", ""),
        (r"→\s*打开看看", ""),
        # 零宽字符
        (r"[\u200b-\u200f\u2028-\u202f\ufeff]", ""),
        # 多余空白
        (r"[ \t]+", " "),
        (r"\n{3,}", "\n\n"),
    ]

    # 需要移除的模式
    PATTERNS_TO_REMOVE = [
        r"## 相关笔记",
        r"## 推荐",
        r"#热门笔记",
        r"#小红书",
        r"#抖音",
        r"#快手",
    ]


def create_empty_cleaned_note() -> CleanedNote:
    """创建空的清洗后笔记"""
    return CleanedNote()


def create_from_raw(raw_note: dict) -> CleanedNote:
    """从原始笔记创建清洗后笔记"""
    from .core import cleanNote
    return cleanNote(raw_note)