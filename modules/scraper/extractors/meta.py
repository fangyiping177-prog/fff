# Meta 提取器
# 从 meta 标签中提取数据（优先级最低，作为 fallback）

from typing import Dict, Any
import re

from .base import BaseExtractor, PartialResult, EXTRACTOR_REQUIRED_FIELDS, ExtractorPriority


class MetaExtractor(BaseExtractor):
    """Meta 提取器 - 从 meta 标签中提取"""

    def __init__(self, timeout: int = 5000):
        super().__init__(timeout)
        self.name = "meta"
        self.priority = ExtractorPriority.META

    def can_extract(self, context: Dict[str, Any]) -> bool:
        """检查是否有 HTML 数据"""
        return "html" in context and context["html"]

    def extract(self, context: Dict[str, Any]) -> PartialResult:
        """从 meta 标签中提取"""
        html = context.get("html", "")

        if not html:
            return PartialResult(
                source=self.name,
                data={},
                score=0.0,
                missing_fields=EXTRACTOR_REQUIRED_FIELDS,
                warnings=["No HTML data for meta extraction"]
            )

        try:
            extracted = self._extract_from_meta(html)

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

    def _extract_from_meta(self, html: str) -> Dict[str, Any]:
        """从 meta 标签中提取"""
        result = {}

        # 提取 Open Graph / Twitter Card meta
        # title
        og_title = re.search(r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if og_title:
            result["title"] = og_title.group(1)
        else:
            twitter_title = re.search(r'<meta[^>]+name=["\']twitter:title["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
            result["title"] = twitter_title.group(1) if twitter_title else ""

        # description
        og_desc = re.search(r'<meta[^>]+property=["\']og:description["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if og_desc:
            result["content"] = og_desc.group(1)
            result["desc"] = og_desc.group(1)
        else:
            meta_desc = re.search(r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
            result["content"] = meta_desc.group(1) if meta_desc else ""
            result["desc"] = result["content"]

        # image
        og_image = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if og_image:
            result["images"] = [og_image.group(1)]
        else:
            twitter_image = re.search(r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
            result["images"] = [twitter_image.group(1)] if twitter_image else []

        # url (用于提取 note_id)
        og_url = re.search(r'<meta[^>]+property=["\']og:url["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if og_url:
            url = og_url.group(1)
            # 从 URL 提取 note_id
            note_id_match = re.search(r'/explore/([a-zA-Z0-9]+)', url)
            result["note_id"] = note_id_match.group(1) if note_id_match else ""
            result["normalized_url"] = f"xiaohongshu://note/{result['note_id']}" if result["note_id"] else url

        # type
        og_type = re.search(r'<meta[^>]+property=["\']og:type["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if og_type:
            result["type"] = og_type.group(1)

        # note_id 在 url 没有时，从页面尝试
        if not result.get("note_id"):
            note_id_match = re.search(r'note[_-]?id["\s:=]+([a-zA-Z0-9]+)', html, re.I)
            if note_id_match:
                result["note_id"] = note_id_match.group(1)

        # xsec_token (通常在 URL 参数中)
        xsec_match = re.search(r'xsec[_-]?token["\s:=]+([a-zA-Z0-9]+)', html, re.I)
        result["xsec_token"] = xsec_match.group(1) if xsec_match else ""

        # 作者和时间通常不在 meta 中
        result["author"] = ""
        result["publish_time"] = ""

        # 统计数据不在 meta 中
        result["likes"] = 0
        result["comments"] = 0
        result["collects"] = 0
        result["shares"] = 0

        # 没有标签
        result["tags"] = []

        return result

    def _get_warnings(self, data: dict) -> list:
        """获取警告"""
        warnings = []
        if not data.get("note_id"):
            warnings.append("Could not extract note_id from meta")
        if not data.get("title"):
            warnings.append("Could not extract title from meta")
        return warnings