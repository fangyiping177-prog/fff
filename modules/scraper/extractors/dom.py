# DOM 提取器
# 从 HTML DOM 中提取数据（优先级第三）

from typing import Dict, Any, Optional
import re

from .base import BaseExtractor, PartialResult, EXTRACTOR_REQUIRED_FIELDS, ExtractorPriority


class DOMExtractor(BaseExtractor):
    """DOM 提取器 - 从 HTML 中提取"""

    def __init__(self, timeout: int = 5000):
        super().__init__(timeout)
        self.name = "dom"
        self.priority = ExtractorPriority.DOM

    def can_extract(self, context: Dict[str, Any]) -> bool:
        """检查是否有 HTML 数据"""
        return "html" in context and context["html"]

    def extract(self, context: Dict[str, Any]) -> PartialResult:
        """从 HTML 中提取"""
        html = context.get("html", "")

        if not html:
            return PartialResult(
                source=self.name,
                data={},
                score=0.0,
                missing_fields=EXTRACTOR_REQUIRED_FIELDS,
                warnings=["No HTML data"]
            )

        try:
            # 提取数据
            extracted = self._extract_from_html(html)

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

    def _extract_from_html(self, html: str) -> Dict[str, Any]:
        """从 HTML 中提取"""
        result = {}

        # 提取 note_id
        note_id_match = re.search(r'note[_-]?id["\s:=]+([a-zA-Z0-9]+)', html, re.I)
        if not note_id_match:
            note_id_match = re.search(r'/explore/([a-zA-Z0-9]+)', html)
        result["note_id"] = note_id_match.group(1) if note_id_match else ""

        # 提取标题
        title_match = re.search(r'<title>([^<]+)</title>', html, re.I)
        if title_match:
            result["title"] = title_match.group(1).strip()
        else:
            # 尝试其他方式
            h1_match = re.search(r'<h1[^>]*>([^<]+)</h1>', html, re.I)
            result["title"] = h1_match.group(1).strip() if h1_match else ""

        # 提取内容（从 meta 或 body）
        content_match = re.search(r'<meta[^>]+name=["\']description["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if content_match:
            result["content"] = content_match.group(1)
        else:
            # 尝试从 JSON 数据中提取
            json_match = re.search(r'"content"\s*:\s*"([^"]+)"', html)
            if json_match:
                result["content"] = json_match.group(1)

        # 提取作者
        author_match = re.search(r'<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']+)["\']', html, re.I)
        if author_match:
            # 通常格式是 "昵称 的小红书"
            title_content = author_match.group(1)
            if "的小红书" in title_content:
                result["author"] = title_content.split("的小红书")[0]
            else:
                result["author"] = title_content[:20]

        # 尝试从 JSON LD 中提取作者
        author_json_match = re.search(r'"author"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"', html)
        if author_json_match:
            result["author"] = author_json_match.group(1)

        # 提取统计（从 JSON 数据）
        likes_match = re.search(r'"likedCount"\s*:\s*(\d+)', html)
        comments_match = re.search(r'"commentCount"\s*:\s*(\d+)', html)
        collects_match = re.search(r'"collectCount"\s*:\s*(\d+)', html)

        result["likes"] = int(likes_match.group(1)) if likes_match else 0
        result["comments"] = int(comments_match.group(1)) if comments_match else 0
        result["collects"] = int(collects_match.group(1)) if collects_match else 0
        result["shares"] = 0

        # 提取标签
        tag_matches = re.findall(r'#(\w+)', html)
        result["tags"] = list(set(tag_matches))[:10]  # 去重，最多10个

        # 提取图片
        img_matches = re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', html)
        result["images"] = [img for img in img_matches if "http" in img][:9]

        # 提取视频
        video_match = re.search(r'<video[^>]+src=["\']([^"\']+)["\']', html)
        result["video"] = video_match.group(1) if video_match else ""

        # 提取发布时间
        time_match = re.search(r'(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2})', html)
        result["publish_time"] = time_match.group(1) if time_match else ""

        # 保存原始 HTML（截取）
        result["html"] = html[:10000]

        # 归一化 URL
        if result["note_id"]:
            result["normalized_url"] = f"xiaohongshu://note/{result['note_id']}"

        return result

    def _get_warnings(self, data: dict) -> list:
        """获取警告"""
        warnings = []
        if not data.get("note_id"):
            warnings.append("Could not extract note_id from HTML")
        if not data.get("author"):
            warnings.append("Could not extract author from HTML")
        return warnings