# 工具函数
# 用于修复缺失字段

import re
from typing import Dict, Any, Optional
from .schema import NoteStats


def extract_xsec_token(url: str) -> str:
    """从 URL 中提取 xsec_token"""
    patterns = [
        r'xsec[_-]?token[=]([^&]+)',
        r'xsec_token[=]([^&]+)',
    ]

    for pattern in patterns:
        match = re.search(pattern, url, re.I)
        if match:
            return match.group(1)

    return ""


def extract_note_id(url: str) -> str:
    """从 URL 中提取 note_id"""
    patterns = [
        r'/explore/([a-zA-Z0-9]+)',
        r'note/([a-zA-Z0-9]+)',
        r'id=([a-zA-Z0-9]+)',
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)

    return ""


def map_interact_info_to_stats(interact_info: Any) -> NoteStats:
    """适配不同命名格式的 interactInfo 到 NoteStats"""
    stats = NoteStats()

    if not interact_info:
        return stats

    if isinstance(interact_info, dict):
        # likes / likedCount / liked_count / likeCount
        stats.likes = (
            interact_info.get("likedCount") or
            interact_info.get("liked_count") or
            interact_info.get("likeCount") or
            interact_info.get("likes") or
            interact_info.get("liked_count", 0)
        )
        if isinstance(stats.likes, str):
            stats.likes = int(stats.likes) if stats.likes.isdigit() else 0

        # collects / collectedCount / collected_count
        stats.collects = (
            interact_info.get("collectedCount") or
            interact_info.get("collected_count") or
            interact_info.get("collectCount") or
            interact_info.get("collects", 0)
        )
        if isinstance(stats.collects, str):
            stats.collects = int(stats.collects) if stats.collects.isdigit() else 0

        # comments / commentCount / comment_count
        stats.comments = (
            interact_info.get("commentCount") or
            interact_info.get("comment_count") or
            interact_info.get("comments", 0)
        )
        if isinstance(stats.comments, str):
            stats.comments = int(stats.comments) if stats.comments.isdigit() else 0

        # shares / shareCount / sharedCount / share_count
        stats.shares = (
            interact_info.get("shareCount") or
            interact_info.get("sharedCount") or
            interact_info.get("shared_count") or
            interact_info.get("shareNum") or
            interact_info.get("shares", 0)
        )
        if isinstance(stats.shares, str):
            stats.shares = int(stats.shares) if stats.shares.isdigit() else 0

    return stats


def extract_publish_time(data: Any) -> str:
    """从多种数据源提取发布时间"""
    if not data:
        return ""

    # 如果是字符串直接返回
    if isinstance(data, str):
        return data

    # 如果是 dict，尝试多个字段
    if isinstance(data, dict):
        # 尝试多个可能的字段名
        time_fields = [
            "time",
            "publishTime",
            "publish_time",
            "createdAt",
            "created_at",
            "updateTime",
            "update_time",
            "createTime",
        ]

        for field in time_fields:
            value = data.get(field)
            if value:
                return str(value)

        # 尝试从 note 对象中获取
        note = data.get("note", {})
        if note:
            for field in time_fields:
                value = note.get(field)
                if value:
                    return str(value)

    return ""


def normalize_url(url: str, note_id: str = "", xsec_token: str = "") -> str:
    """标准化 URL"""
    if not url:
        return ""

    # 如果已经有 note_id，直接构建
    if note_id:
        return f"xiaohongshu://note/{note_id}"

    # 从 URL 提取 note_id
    extracted_id = extract_note_id(url)
    if extracted_id:
        return f"xiaohongshu://note/{extracted_id}"

    return url


__all__ = [
    "extract_xsec_token",
    "extract_note_id",
    "map_interact_info_to_stats",
    "extract_publish_time",
    "normalize_url",
]