# Page State 提取器
# 从页面状态中提取数据（优先级第二）

from typing import Dict, Any
import json

from .base import BaseExtractor, PartialResult, EXTRACTOR_REQUIRED_FIELDS, ExtractorPriority

# 重新导出
from ..schema import ExtractionResult, ErrorCode

# 导入工具函数
from ..utils import (
    map_interact_info_to_stats,
    extract_publish_time,
    extract_xsec_token,
)


class PageStateExtractor(BaseExtractor):
    """Page State 提取器 - 从页面状态中提取"""

    def __init__(self, timeout: int = 5000):
        super().__init__(timeout)
        self.name = "page_state"
        self.priority = ExtractorPriority.PAGE_STATE

    def can_extract(self, context: Dict[str, Any]) -> bool:
        """检查是否有页面状态数据"""
        return "page_state" in context and context["page_state"]

    def extract(self, context: Dict[str, Any]) -> PartialResult:
        """从页面状态中提取"""
        page_state = context.get("page_state", "")
        url = context.get("url", "")

        if not page_state:
            return PartialResult(
                source=self.name,
                data={},
                score=0.0,
                missing_fields=EXTRACTOR_REQUIRED_FIELDS,
                warnings=["No page state data"]
            )

        try:
            # 尝试解析 JSON
            if isinstance(page_state, str):
                data = json.loads(page_state)
            else:
                data = page_state

            # 提取数据
            extracted = self._extract_from_state(data, url)

            score = self.calculate_score(extracted, EXTRACTOR_REQUIRED_FIELDS)
            missing = self.get_missing_fields(extracted, EXTRACTOR_REQUIRED_FIELDS)

            return PartialResult(
                source=self.name,
                data=extracted,
                score=score,
                missing_fields=missing,
                warnings=self._get_warnings(extracted)
            )

        except Exception as e:
            return PartialResult(
                source=self.name,
                data={},
                score=0.0,
                missing_fields=EXTRACTOR_REQUIRED_FIELDS,
                warnings=[f"Parse error: {str(e)}"]
            )

    def _extract_from_state(self, data: dict, url: str = "") -> Dict[str, Any]:
        """从页面状态中提取"""
        result = {}

        # 查找 note 数据
        note_data = data

        # 小红书页面状态通常包含 note 对象
        if "note" in data:
            note_data = data["note"]
        elif "item" in data:
            note_data = data["item"]

        result["note_id"] = note_data.get("noteId") or note_data.get("note_id", "")
        result["title"] = note_data.get("title", "")
        result["content"] = note_data.get("desc", "")
        result["desc"] = note_data.get("desc", "")

        # 作者
        user = note_data.get("user", {})
        result["user_id"] = user.get("userId") or user.get("user_id", "")
        result["author"] = user.get("nickname", "")

        # 统计 - 使用新的适配函数
        stats = map_interact_info_to_stats(note_data.get("interactInfo", {}))
        if stats.likes == 0:
            # 尝试其他字段
            stats.likes = note_data.get("likedCount", 0)
            stats.comments = note_data.get("commentCount", 0)
            stats.collects = note_data.get("collectCount", 0)
            stats.shares = note_data.get("shareCount", 0)

        result["likes"] = stats.likes
        result["comments"] = stats.comments
        result["collects"] = stats.collects
        result["shares"] = stats.shares

        # 标签
        tags = note_data.get("tags", [])
        result["tags"] = [t.get("name", "") for t in tags] if isinstance(tags, list) else []

        # 图片
        images = note_data.get("imageInfo", {}).get("images", [])
        result["images"] = [img.get("url", "") for img in images]

        # 视频
        video = note_data.get("video", {})
        result["video"] = note_data.get("videoUrl", "") or video.get("url", "")

        # 时间 - 使用新的提取函数
        result["publish_time"] = extract_publish_time(note_data)

        # xsec_token - 从 URL 中获取
        result["xsec_token"] = extract_xsec_token(url)

        # 保存原始状态
        result["page_state_json"] = json.dumps(data, ensure_ascii=False)[:5000]

        # 归一化 URL
        if result["note_id"]:
            result["normalized_url"] = f"xiaohongshu://note/{result['note_id']}"

        return result

    def _get_warnings(self, data: dict) -> list:
        """获取警告"""
        warnings = []
        if not data.get("note_id"):
            warnings.append("Missing note_id in page state")
        return warnings