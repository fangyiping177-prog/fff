# 配置模块
# 功能：加载和管理路径配置

import json
from pathlib import Path
from typing import Optional

_config = None


def load_config() -> dict:
    """加载配置"""
    global _config
    if _config is None:
        config_path = Path(__file__).parent / "paths.json"
        if config_path.exists():
            with open(config_path, "r", encoding="utf-8") as f:
                _config = json.load(f)
        else:
            # 默认配置
            _config = get_default_config()
    return _config


def get_default_config() -> dict:
    """获取默认配置"""
    base = Path("D:/claude/xhs-auto")
    return {
        "base_dir": str(base),
        "content_dir": str(base / "content"),
        "drafts_dir": str(base / "drafts"),
        "logs_dir": str(base / "logs"),
        "automation_dir": str(base / "automation"),
        "scripts_dir": str(base / "scripts"),
        "assets_dir": str(base / "assets"),
        "knowledge_dir": str(base / "obsidian-sync" / "xhs-knowledge"),
        "knowledge_subdirs": {
            "style": "01-风格规则",
            "topics": "02-选题池",
            "viral": "03-爆文拆解",
            "hot": "04-热点素材库"
        },
        "mcp": {
            "tool_dir": str(base / "tools" / "xiaohongshu-mcp" / "release"),
            "exe": "xiaohongshu-mcp-windows-amd64.exe",
            "port": 18060
        },
        "post_request": str(base / "content" / "post_request.txt")
    }


# 便捷访问
def get_path(key: str, subkey: str = None) -> str:
    """获取路径"""
    config = load_config()
    if subkey:
        return config.get(key, {}).get(subkey, "")
    return config.get(key, "")


def get_base_dir() -> Path:
    return Path(get_path("base_dir"))


def get_content_dir() -> Path:
    return Path(get_path("content_dir"))


def get_drafts_dir() -> Path:
    return Path(get_path("drafts_dir"))


def get_knowledge_dir() -> Path:
    return Path(get_path("knowledge_dir"))


def get_mcp_dir() -> Path:
    return Path(get_path("mcp", "tool_dir"))


# 别名（供其他模块使用）
paths = type("Paths", (), {
    "BASE_DIR": get_base_dir(),
    "CONTENT_DIR": get_content_dir(),
    "DRAFTS_DIR": get_drafts_dir(),
    "KNOWLEDGE_DIR": get_knowledge_dir(),
    "MCP_DIR": get_mcp_dir(),
    "load_config": load_config,
    "get_path": get_path,
})()


if __name__ == "__main__":
    print("当前配置:")
    config = load_config()
    for k, v in config.items():
        print(f"  {k}: {v}")