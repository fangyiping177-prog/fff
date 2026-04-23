# Network 提取器
# 从网络响应中提取数据（优先级最高）

from typing import Dict, Any
import json
import re

from .base import BaseExtractor, PartialResult, EXTRACTOR_REQUIRED_FIELDS, ExtractorPriority

# 重新导出
from ..schema import ExtractionResult, ErrorCode

# 导入工具函数
from ..utils import (
    map_interact_info_to_stats,
    extract_publish_time,
    extract_xsec_token,
)


class NetworkExtractor(BaseExtractor):
    """Network 提取器 - 从网络响应中提取"""

    def __init__(self, timeout: int = 5000):
        super().__init__(timeout)
        self.name = "network"
        self.priority = ExtractorPriority.NETWORK

    def can_extract(self, context: Dict[str, Any]) -> bool:
        """检查是否有网络响应数据"""
        return "network_response" in context and context["network_response"]

    def extract(self, context: Dict[str, Any]) -> PartialResult:
        """从网络响应中提取"""
        network_data = context.get("network_response", "")
        url = context.get("url", "")

        if not network_data:
            return PartialResult(
                source=self.name,
                data={},
                score=0.0,
                missing_fields=EXTRACTOR_REQUIRED_FIELDS,
                warnings=["No network response data"]
            )

        try:
            # 尝试解析 JSON
            if isinstance(network_data, str):
                data = json.loads(network_data)
            else:
                data = network_data

            # 提取数据
            extracted = self._extract_from_response(data, url)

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

    def _extract_from_response(self, data: dict, url: str = "") -> Dict[str, Any]:
        """从响应数据中提取"""
        result = {}

        # 小红书 API 响应格式
        # 查找 note 数据
        note_data = None

        # 尝试多种路径
        if "data" in data:
            if "note" in data["data"]:
                note_data = data["data"]["note"]
            elif "items" in data["data"]:
                items = data["data"]["items"]
                if items:
                    note_data = items[0]

        if not note_data:
            note_data = data

        # 提取字段
        result["note_id"] = note_data.get("note_id", "")
        result["title"] = note_data.get("title", "")
        result["content"] = note_data.get("content", "")
        result["desc"] = note_data.get("desc", "")

        # 作者信息
        user = note_data.get("user", {})
        result["user_id"] = user.get("user_id", "")
        result["author"] = user.get("nickname", "")

        # 统计数据 - 使用新的适配函数
        interact = note_data.get("interact_info", {})
        if not interact:
            # 尝试从 noteCard 获取（MCP 搜索结果格式）
            interact = data.get("noteCard", {}).get("interactInfo", {})

        stats = map_interact_info_to_stats(interact)
        result["likes"] = stats.likes
        result["comments"] = stats.comments
        result["collects"] = stats.collects
        result["shares"] = stats.shares

        # 标签
        tag_list = note_data.get("tag_list", [])
        result["tags"] = [t.get("name", "") for t in tag_list if t.get("name")]

        # 图片
        images = note_data.get("image_list", [])
        result["images"] = [img.get("url", "") for img in images if img.get("url")]

        # 视频
        video = note_data.get("video", {})
        result["video"] = video.get("url", "") if video else ""

        # 发布时间 - 使用新的提取函数
        result["publish_time"] = extract_publish_time(note_data)

        # xsec_token - 从 URL 中提取
        result["xsec_token"] = extract_xsec_token(url)

        # 原始响应保存
        result["network_response"] = json.dumps(data, ensure_ascii=False)[:5000]

        # 归一化 URL
        if result["note_id"]:
            result["normalized_url"] = f"xiaohongshu://note/{result['note_id']}"

        return result

    def _get_warnings(self, data: dict) -> list:
        """获取警告"""
        warnings = []
        if not data.get("note_id"):
            warnings.append("Missing note_id in network response")
        if not data.get("title"):
            warnings.append("Missing title in network response")
        return warnings