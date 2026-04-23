# 发布与日志模块
# 功能：调用 MCP 发布内容、记录日志

from pathlib import Path
from typing import Dict, List, Optional
from datetime import datetime
import sys

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from config import paths
except ImportError:
    from config import paths as paths_module
    paths = paths_module.paths


def get_logs_dir() -> Path:
    """获取日志目录"""
    try:
        return paths.LOGS_DIR
    except:
        return Path("D:/claude/xhs-auto/logs")


def get_log_file(date: str = None) -> Path:
    """获取日志文件路径"""
    logs_dir = get_logs_dir()
    if date is None:
        date = datetime.now().strftime("%Y%m%d")
    return logs_dir / f"openclaw_{date}.log"


def log_message(message: str, level: str = "INFO"):
    """记录日志消息"""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    log_line = f"[{timestamp}] [{level}] {message}\n"

    log_file = get_log_file()
    with open(log_file, "a", encoding="utf-8") as f:
        f.write(log_line)

    return log_line.strip()


def log_task_start(keyword: str):
    """记录任务开始"""
    return log_message(f"任务开始 - 关键词: {keyword}", "INFO")


def log_task_result(result: Dict):
    """记录任务结果"""
    status = result.get("status", "unknown")
    title = result.get("title", "")
    tags = result.get("tags", [])

    if status == "success":
        return log_message(f"发布成功 - 标题: {title} - 标签: {', '.join(tags)}", "INFO")
    else:
        error = result.get("error", "")
        return log_message(f"发布失败 - 错误: {error}", "ERROR")


def log_task_end(status: str = "success"):
    """记录任务结束"""
    return log_message(f"任务结束 - 状态: {status}", "INFO")


def read_log(date: str = None) -> str:
    """读取日志"""
    log_file = get_log_file(date)
    if not log_file.exists():
        return ""

    with open(log_file, "r", encoding="utf-8") as f:
        return f.read()


# ---- 发布相关 ----


def build_publish_params(request: Dict, content: Dict) -> Dict:
    """构建发布参数"""
    params = {
        "title": content.get("title", ""),
        "content": content.get("content", ""),
        "images": request.get("images", []),
        "tags": content.get("tags", []),
        "visibility": request.get("visibility", "public"),
        "is_original": request.get("is_original", False),
    }

    return params


def publish_result_to_report(result: Dict) -> str:
    """生成执行报告"""
    lines = [
        "=" * 30,
        "发布执行报告",
        "=" * 30,
        f"状态: {result.get('status', 'unknown')}",
    ]

    if result.get("status") == "success":
        lines.extend([
            f"标题: {result.get('title', '')}",
            f"角度: {result.get('angle', '')}",
            f"标签: {', '.join(result.get('tags', []))}",
            f"链接: {result.get('url', '')}",
        ])
    else:
        lines.append(f"错误: {result.get('error', '')}")

    lines.append("=" * 30)

    return "\n".join(lines)


__all__ = [
    "get_logs_dir",
    "get_log_file",
    "log_message",
    "log_task_start",
    "log_task_result",
    "log_task_end",
    "read_log",
    "build_publish_params",
    "publish_result_to_report",
]