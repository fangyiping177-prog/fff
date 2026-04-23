# Cleaner 核心模块
# 包含所有清洗函数

import re
import json
import sys
import os
from typing import Optional, List, Dict, Any
from datetime import datetime
from dataclasses import asdict

# 处理导入
if __name__ == "__main__":
    # 直接运行时使用本地导入
    from schema import (
        CleanedNote,
        NoteStats,
        NoteAuthor,
        NoteImage,
        TextFeatures,
        CleanResult,
        NoiseType,
        CleanRule,
    )
else:
    # 作为模块导入时使用相对导入
    try:
        from .schema import (
            CleanedNote,
            NoteStats,
            NoteAuthor,
            NoteImage,
            TextFeatures,
            CleanResult,
            NoiseType,
            CleanRule,
        )
    except ImportError:
        from schema import (
            CleanedNote,
            NoteStats,
            NoteAuthor,
            NoteImage,
            TextFeatures,
            CleanResult,
            NoiseType,
            CleanRule,
        )


# ============================================================
# 字段映射统一
# ============================================================

def normalizeFields(raw_note: dict) -> dict:
    """
    字段映射统一
    将抓取模块输出的各种字段名称统一化
    """
    # 字段映射表
    field_map = {
        # ID 相关
        "note_id": ["noteId", "note_id", "feed_id", "id"],
        "url": ["url", "link", "normalized_url", "normalizedUrl"],

        # 标题
        "title": ["title", "Title", "note_title"],

        # 正文
        "content": ["content", "desc", "description", "Content", "text"],

        # 作者
        "author": ["author", "nickname", "user_nickname", "Author"],
        "user_id": ["user_id", "userId", "author_id"],

        # 统计
        "likes": ["likes", "likedCount", "like_count", "likeCount"],
        "comments": ["comments", "commentCount", "comment_count"],
        "collects": ["collects", "collectCount", "collect_count"],
        "shares": ["shares", "shareCount", "share_count"],

        # 标签
        "tags": ["tags", "tag_list", "note_tags"],

        # 图片
        "images": ["images", "image_list", "imageInfo"],

        # 时间
        "publish_time": ["publish_time", "publishTime", "time", "created_at"],
    }

    result = {}

    for target_field, source_fields in field_map.items():
        for source_field in source_fields:
            if source_field in raw_note:
                value = raw_note[source_field]
                if value is not None and value != "":
                    result[target_field] = value
                    break

    # 额外处理
    # 作者信息
    user = raw_note.get("user", {})
    if user:
        if isinstance(user, dict):
            result["user_id"] = result.get("user_id") or user.get("user_id") or user.get("userId", "")
            result["author"] = result.get("author") or user.get("nickname", "")

    # 图片信息结构
    image_info = raw_note.get("imageInfo", {})
    if image_info and isinstance(image_info, dict):
        images = image_info.get("images", [])
        if images:
            result["images"] = images

    # 统计信息
    stats = raw_note.get("stats", {})
    if stats and isinstance(stats, dict):
        result["likes"] = result.get("likes") or stats.get("likes", 0)
        result["comments"] = result.get("comments") or stats.get("comments", 0)
        result["collects"] = result.get("collects") or stats.get("collects", 0)
        result["shares"] = result.get("shares") or stats.get("shares", 0)

    return result


# ============================================================
# 文本去噪
# ============================================================

def cleanText(text: str, remove_noise: bool = True) -> str:
    """
    文本去噪

    支持去除的噪音类型:
    - 展开全文标记
    - 编辑于
    - IP属地
    - 小红书品牌词
    - 打开看看
    - 多余HTML标签
    - 零宽字符
    - 连续空格/连续换行
    - 无意义重复表情
    """
    if not text:
        return ""

    result = text

    if remove_noise:
        # 1. 零宽字符
        result = re.sub(r"[\u200b-\u200f\u2028-\u202f\ufeff]", "", result)

        # 2. 展开全文相关
        result = re.sub(r"全文\s*[:：]?\s*", "", result)
        result = re.sub(r"点击?展开\s*全文", "", result)
        result = re.sub(r"\[收起\]", "", result)

        # 3. 编辑于
        result = re.sub(r"编辑于\s*[\d年月日时分\s:]+", "", result)
        result = re.sub(r"编辑于\s*\S+", "", result)

        # 4. IP属地
        result = re.sub(r"IP属地[:：]?\s*\S+", "", result)

        # 5. 小红书/品牌词
        result = re.sub(r"小红书", "", result)
        result = re.sub(r"xhs://[^\s]+", "", result)
        result = re.sub(r"@小红书", "", result)

        # 6. 打开看看
        result = re.sub(r"打开看看", "", result)
        result = re.sub(r"→\s*打开看看", "", result)

        # 7. HTML标签
        result = re.sub(r"<[^>]+>", "", result)

        # 8. 连续空格
        result = re.sub(r"[ \t]+", " ", result)

        # 9. 连续换行（最多2个）
        result = re.sub(r"\n{3,}", "\n\n", result)

        # 10. 行首行尾空白
        result = re.sub(r"^[ \t]+", "", result)
        result = re.sub(r"[ \t]+$", "", result)

        # 11. 去除多余空行
        lines = result.split("\n")
        cleaned_lines = []
        prev_empty = False
        for line in lines:
            is_empty = not line.strip()
            if is_empty and prev_empty:
                continue
            cleaned_lines.append(line)
            prev_empty = is_empty
        result = "\n".join(cleaned_lines)

        # 12. 去除首尾空行
        result = result.strip()

    return result


# ============================================================
# 正文结构化
# ============================================================

def cleanContent(content: str) -> dict:
    """
    正文结构化

    返回:
    - content_raw: 原始正文
    - content_clean: 清洗后正文
    - plain_text: 纯文本（去所有格式）
    """
    if not content:
        return {
            "content_raw": "",
            "content_clean": "",
            "plain_text": "",
        }

    # 保留原始
    content_raw = content

    # 清洗
    content_clean = cleanText(content, remove_noise=True)

    # 纯文本（进一步去除 emoji 和特殊字符）
    plain_text = content_clean
    # 去除 emoji（简单方法：保留可见 ASCII 和中文）
    plain_text = re.sub(r"[^\u0000-\u007f\u4e00-\u9fff\s\d，。、！？：；""''【】（）·]", "", plain_text)
    plain_text = re.sub(r"[ \t]+", " ", plain_text)
    plain_text = plain_text.strip()

    return {
        "content_raw": content_raw,
        "content_clean": content_clean,
        "plain_text": plain_text,
    }


def splitParagraphs(text: str) -> List[str]:
    """
    分段

    按换行符分割为段落数组
    过滤空段落
    """
    if not text:
        return []

    # 按换行分割
    paragraphs = text.split("\n")

    # 过滤空段落并去除首尾空白
    result = []
    for p in paragraphs:
        p = p.strip()
        if p:
            result.append(p)

    return result


# ============================================================
# 数字字段标准化
# ============================================================

def parseNumber(value: Any) -> Optional[int]:
    """
    解析数字字段

    支持格式:
    - 1.2万 / 1.2w
    - 3.4W
    - 345
    - --
    - 空字符串
    - None

    返回 None 表示无效或缺失，返回 int 表示有效
    """
    # 明确检查无效值
    if value is None:
        return None

    value_str = str(value).strip()

    if value_str == "" or value_str == "--":
        return None

    # 如果已经是数字类型
    if isinstance(value, (int, float)):
        # 0 是有效值
        return int(value)

    # 处理 "万" / "w" / "W"
    value_str = value_str.lower()
    multiplier = 1

    if "万" in value_str or "w" in value_str:
        multiplier = 10000
        value_str = value_str.replace("万", "").replace("w", "")

    # 去除逗号
    value_str = value_str.replace(",", "").replace("，", "")

    try:
        return int(float(value_str) * multiplier)
    except (ValueError, TypeError):
        return None


def cleanStats(raw_stats: dict) -> NoteStats:
    """
    清洗统计字段
    """
    return NoteStats(
        likes=parseNumber(raw_stats.get("likes")),
        comments=parseNumber(raw_stats.get("comments")),
        collects=parseNumber(raw_stats.get("collects")),
        shares=parseNumber(raw_stats.get("shares")),
    )


# ============================================================
# 时间标准化
# ============================================================

def normalizePublishTime(time_str: str) -> Optional[datetime]:
    """
    时间标准化

    支持格式:
    - 2024-01-20T10:30:00+08:00
    - 2024-01-20 10:30:00
    - 2024/01/20
    - 1小时前
    - 昨天
    - 05-20
    """
    if not time_str:
        return None

    now = datetime.now()

    # 尝试解析 ISO 格式
    try:
        return datetime.fromisoformat(time_str.replace("+08:00", ""))
    except:
        pass

    # 尝试解析常见格式
    formats = [
        "%Y-%m-%d %H:%M:%S",
        "%Y-%m-%dT%H:%M:%S",
        "%Y/%m/%d %H:%M:%S",
        "%Y/%m/%d",
        "%m-%d",
    ]

    for fmt in formats:
        try:
            # 如果只有月日，补当年
            if "%d" in fmt and "%Y" not in fmt:
                parsed = datetime.strptime(time_str, fmt)
                return parsed.replace(year=now.year)
            return datetime.strptime(time_str, fmt)
        except ValueError:
            continue

    # 相对时间
    relative_patterns = [
        (r"(\d+)\s*秒前", lambda m: now),
        (r"(\d+)\s*分钟前", lambda m: now),
        (r"(\d+)\s*小时前", lambda m: now),
        (r"(\d+)\s*天前", lambda m: now),
        (r"(\d+)\s*天前", lambda m: now),
    ]

    for pattern, handler in relative_patterns:
        match = re.search(pattern, time_str)
        if match:
            # 简化处理：返回当前时间（实际应计算时间差）
            return now

    return None


# ============================================================
# 标签清洗
# ============================================================

def cleanTags(tags: List[Any]) -> List[str]:
    """
    标签清洗

    - 去重
    - 去空
    - 去掉开头 #
    """
    if not tags:
        return []

    result = []
    seen = set()

    for tag in tags:
        if tag is None:
            continue

        tag_str = str(tag).strip()

        if not tag_str:
            continue

        # 去掉开头 #
        tag_str = tag_str.lstrip("#")

        # 再次检查
        if not tag_str or tag_str in seen:
            continue

        seen.add(tag_str)
        result.append(tag_str)

    return result


# ============================================================
# 图片清洗
# ============================================================

def cleanImages(images: List[Any]) -> List[NoteImage]:
    """
    图片清洗

    - 统一成数组对象结构
    - 去重、去空链接
    """
    if not images:
        return []

    result = []
    seen_urls = set()

    for img in images:
        if not img:
            continue

        # 支持多种输入格式
        if isinstance(img, str):
            url = img.strip()
            width = 0
            height = 0
        elif isinstance(img, dict):
            url = img.get("url", "") or img.get("src", "")
            width = img.get("width", 0) or 0
            height = img.get("height", 0) or 0
        else:
            continue

        if not url or url in seen_urls:
            continue

        # 简单URL验证
        if not url.startswith(("http://", "https://", "//")):
            continue

        # 清洗 URL
        url = url.replace("http://", "https://")
        if url.startswith("//"):
            url = "https:" + url

        seen_urls.add(url)

        result.append(NoteImage(
            url=url,
            width=int(width),
            height=int(height),
            is_cover=(len(result) == 0)  # 第一张默认为封面
        ))

    return result


# ============================================================
# 文本特征提取
# ============================================================

def extractTextFeatures(text: str) -> TextFeatures:
    """
    文本特征提取
    """
    if not text:
        return TextFeatures()

    # 字符数
    char_count = len(text)

    # 词数（简单按字符分割）
    words = text.split()
    word_count = len(words)

    # 段落数
    paragraphs = splitParagraphs(text)
    paragraph_count = len(paragraphs)

    # 平均段落长度
    avg_paragraph_length = int(char_count / paragraph_count) if paragraph_count > 0 else 0

    # Emoji 检测
    emoji_pattern = re.compile(
        "[\U0001F600-\U0001F64F"
        "\U0001F300-\U0001F5FF"
        "\U0001F680-\U0001F6FF"
        "\U0001F1E0-\U0001F1FF"
        "\U00002702-\U000027B0"
        "\U000024C2-\U0001F251]"
    )
    emojis = emoji_pattern.findall(text)
    has_emoji = len(emojis) > 0
    emoji_count = len(emojis)

    # 话题标签 #
    hashtag_matches = re.findall(r"#\S+", text)
    has_hashtag = len(hashtag_matches) > 0
    hashtag_count = len(hashtag_matches)

    # @提及
    mention_matches = re.findall(r"@\S+", text)
    has_mention = len(mention_matches) > 0
    mention_count = len(mention_matches)

    # 链接
    link_matches = re.findall(r"https?://[^\s]+", text)
    has_link = len(link_matches) > 0
    link_count = len(link_matches)

    # 电话号码（简单检测）
    phone_pattern = r"1[3-9]\d{9}"
    has_phone = bool(re.search(phone_pattern, text))

    # 阅读时间（按每分钟300字计算）
    read_time_seconds = int(char_count / 300 * 60)

    return TextFeatures(
        char_count=char_count,
        word_count=word_count,
        paragraph_count=paragraph_count,
        avg_paragraph_length=avg_paragraph_length,
        has_emoji=has_emoji,
        emoji_count=emoji_count,
        has_hashtag=has_hashtag,
        hashtag_count=hashtag_count,
        has_mention=has_mention,
        mention_count=mention_count,
        has_link=has_link,
        link_count=link_count,
        has_phone=has_phone,
        read_time_seconds=read_time_seconds,
    )


# ============================================================
# 可分析性判断
# ============================================================

def validateNote(note: CleanedNote) -> CleanResult:
    """
    验证笔记是否适合分析

    检查:
    - 必填字段
    - 内容长度
    - 数据完整性
    """
    issues = []
    warnings = []

    # 1. 必填字段检查
    if not note.note_id:
        issues.append("缺失 note_id")

    if not note.title_clean and not note.content_clean:
        issues.append("标题和正文均为空")

    # 2. 内容长度检查
    if note.text_features.char_count < 10:
        warnings.append("内容过短（<10字符）")

    if note.text_features.paragraph_count < 1:
        warnings.append("无可用段落")

    # 3. 数据完整性
    if note.stats.likes is None and note.stats.comments is None:
        warnings.append("无统计数据")

    # 4. 清洗结果检查
    if len(note.clean_result.issues) > 0:
        warnings.extend([f"清洗问题: {i}" for i in note.clean_result.issues])

    # 判断是否可用
    is_valid = len(issues) == 0

    return CleanResult(
        is_valid=is_valid,
        issues=issues,
        warnings=warnings,
    )


# ============================================================
# 主入口：清洗笔记
# ============================================================

def cleanNote(raw_note: dict) -> CleanedNote:
    """
    清洗笔记主入口

    接收抓取模块的原始输出，返回清洗后的标准数据
    """
    # 1. 字段映射
    normalized = normalizeFields(raw_note)

    # 2. 正文结构化
    content_dict = cleanContent(normalized.get("content", ""))

    # 3. 标题清洗
    title = normalized.get("title", "")
    title_clean = cleanText(title, remove_noise=True) if title else ""

    # 4. 分段
    paragraphs = splitParagraphs(content_dict["content_clean"])

    # 5. 统计清洗
    raw_stats = {
        "likes": normalized.get("likes", 0),
        "comments": normalized.get("comments", 0),
        "collects": normalized.get("collects", 0),
        "shares": normalized.get("shares", 0),
    }
    stats = cleanStats(raw_stats)

    # 6. 标签清洗
    raw_tags = normalized.get("tags", [])
    if isinstance(raw_tags, list):
        tags = cleanTags(raw_tags)
    else:
        tags = []

    # 7. 图片清洗
    raw_images = normalized.get("images", [])
    if isinstance(raw_images, list):
        images = cleanImages(raw_images)
    else:
        images = []

    # 8. 时间标准化
    time_str = normalized.get("publish_time", "")
    publish_time_normalized = normalizePublishTime(time_str)

    # 9. 文本特征
    full_text = title_clean + "\n" + content_dict["plain_text"]
    text_features = extractTextFeatures(full_text)

    # 10. 作者信息
    author_info = NoteAuthor(
        user_id=normalized.get("user_id", ""),
        nickname=normalized.get("author", ""),
        avatar=raw_note.get("avatar", ""),
    )

    # 11. 生成 URL
    note_id = normalized.get("note_id", "")
    url = f"https://www.xiaohongshu.com/explore/{note_id}" if note_id else ""

    # 12. 创建清洗后的笔记
    cleaned_note = CleanedNote(
        note_id=note_id,
        url=url,
        title=title,
        title_clean=title_clean,
        content_raw=content_dict["content_raw"],
        content_clean=content_dict["content_clean"],
        paragraphs=paragraphs,
        plain_text=content_dict["plain_text"],
        author=normalized.get("author", ""),
        author_info=author_info,
        stats=stats,
        tags=tags,
        images=images,
        publish_time=time_str,
        publish_time_normalized=publish_time_normalized,
        text_features=text_features,
        raw_data=raw_note,
    )

    # 13. 验证
    clean_result = validateNote(cleaned_note)
    cleaned_note.clean_result = clean_result

    # 14. 可分析性判断
    is_usable = (
        clean_result.is_valid and
        text_features.char_count >= 10 and
        len(paragraphs) >= 1
    )
    cleaned_note.is_usable_for_analysis = is_usable

    return cleaned_note


# ============================================================
# 批量清洗
# ============================================================

def cleanNotes(raw_notes: List[dict]) -> List[CleanedNote]:
    """
    批量清洗笔记
    """
    return [cleanNote(note) for note in raw_notes]


# ============================================================
# 测试辅助
# ============================================================

def compareBeforeAfter(raw_note: dict, cleaned_note: CleanedNote) -> dict:
    """
    清洗前后对比
    """
    return {
        "note_id": cleaned_note.note_id,
        "title": {
            "before": raw_note.get("title", ""),
            "after": cleaned_note.title_clean,
        },
        "content": {
            "before": raw_note.get("content", ""),
            "after": cleaned_note.content_clean,
            "paragraphs": cleaned_note.paragraphs,
        },
        "stats": {
            "before": raw_note.get("likes", ""),
            "after": cleaned_note.stats.likes,
        },
        "tags": {
            "before": raw_note.get("tags", []),
            "after": cleaned_note.tags,
        },
        "is_usable": cleaned_note.is_usable_for_analysis,
        "issues": cleaned_note.clean_result.issues,
        "warnings": cleaned_note.clean_result.warnings,
    }


if __name__ == "__main__":
    # 简单测试
    test_raw = {
        "note_id": "123456",
        "title": "测试标题",
        "content": "这是测试内容\n\n\n\n展开全文\n\n第二段内容",
        "likes": "1.2万",
        "comments": 100,
        "tags": ["#测试", "#标签", "#测试"],
        "images": ["https://example.com/1.jpg", "https://example.com/2.jpg"],
    }

    cleaned = cleanNote(test_raw)
    print("清洗结果:")
    print(f"  note_id: {cleaned.note_id}")
    print(f"  title_clean: {cleaned.title_clean}")
    print(f"  content_clean: {cleaned.content_clean}")
    print(f"  paragraphs: {cleaned.paragraphs}")
    print(f"  stats.likes: {cleaned.stats.likes}")
    print(f"  tags: {cleaned.tags}")
    print(f"  images: {len(cleaned.images)}")
    print(f"  is_usable: {cleaned.is_usable_for_analysis}")
    print(f"  issues: {cleaned.clean_result.issues}")
    print(f"  warnings: {cleaned.clean_result.warnings}")