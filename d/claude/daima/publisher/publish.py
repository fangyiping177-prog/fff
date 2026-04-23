# 发布功能
# 功能：调用 MCP 发布内容

from pathlib import Path
from typing import Dict, Optional
import sys

sys.path.insert(0, str(Path(__file__).parent.parent.parent.parent.parent))

# MCP 发布接口占位
# 实际调用由 Claude 执行


def call_publish(params: Dict) -> Dict:
    """调用 publish_content 发布内容"""
    # 这个函数应该被 prompt 调用
    # MCP 工具调用格式：
    # publish_content(
    #     title=...,
    #     content=...,
    #     images=[...],
    #     tags=[...],
    #     visibility="public",
    #     is_original=False
    # )

    # 返回模拟结果
    return {
        "status": "success",
        "title": params.get("title", ""),
        "content": params.get("content", "")[:100] + "...",
        "tags": params.get("tags", []),
        "url": "",  # 发布后获取
        "feed_id": "",  # 发布后获取
    }


def check_publish_params(params: Dict) -> tuple:
    """检查发布参数是否完整"""
    errors = []

    if not params.get("title"):
        errors.append("缺少标题")
    if not params.get("content"):
        errors.append("缺少正文")
    if not params.get("images"):
        errors.append("缺少图片")
    if not params.get("tags"):
        errors.append("缺少标签")

    if errors:
        return False, errors

    return True, []


__all__ = ["call_publish", "check_publish_params"]