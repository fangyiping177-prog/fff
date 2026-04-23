# Raw 证据保存
# 保存原始 HTML、页面状态、网络响应、截图

from pathlib import Path
from typing import Dict, Any, Optional
import json
import base64
from datetime import datetime


def get_raw_dir(note_id: str, base_dir=None) -> Path:
    """获取 raw 证据目录"""
    if base_dir is None:
        base_dir = Path("D:/claude/xhs-auto/outputs/raw")
    elif isinstance(base_dir, str):
        base_dir = Path(base_dir)

    raw_dir = base_dir / note_id
    raw_dir.mkdir(parents=True, exist_ok=True)

    return raw_dir


def save_raw_evidence(
    note_id: str,
    html: str = "",
    page_state_json: str = "",
    network_response: str = "",
    screenshot: str = "",  # base64 encoded
    base_dir: str = None
):
    """保存原始证据"""
    raw_dir = get_raw_dir(note_id, base_dir)

    # 保存 HTML
    if html:
        html_file = raw_dir / "page.html"
        with open(html_file, "w", encoding="utf-8") as f:
            f.write(html)

    # 保存页面状态
    if page_state_json:
        state_file = raw_dir / "page_state.json"
        with open(state_file, "w", encoding="utf-8") as f:
            f.write(page_state_json)

    # 保存网络响应
    if network_response:
        network_file = raw_dir / "network_response.json"
        with open(network_file, "w", encoding="utf-8") as f:
            f.write(network_response)

    # 保存截图
    if screenshot:
        screenshot_file = raw_dir / "screenshot.png"
        try:
            img_data = base64.b64decode(screenshot)
            with open(screenshot_file, "wb") as f:
                f.write(img_data)
        except Exception as e:
            print(f"Failed to save screenshot: {e}")

    # 保存元数据
    meta = {
        "note_id": note_id,
        "saved_at": datetime.now().isoformat(),
        "files": {
            "html": bool(html),
            "page_state": bool(page_state_json),
            "network_response": bool(network_response),
            "screenshot": bool(screenshot)
        }
    }

    meta_file = raw_dir / "meta.json"
    with open(meta_file, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)


def load_raw_evidence(note_id: str, base_dir: str = None) -> Dict[str, Any]:
    """加载原始证据"""
    if base_dir is None:
        base_dir = Path("D:/claude/xhs-auto/outputs/raw")

    raw_dir = base_dir / note_id

    if not raw_dir.exists():
        return {}

    result = {}

    # 加载 HTML
    html_file = raw_dir / "page.html"
    if html_file.exists():
        with open(html_file, "r", encoding="utf-8") as f:
            result["html"] = f.read()

    # 加载页面状态
    state_file = raw_dir / "page_state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            result["page_state_json"] = f.read()

    # 加载网络响应
    network_file = raw_dir / "network_response.json"
    if network_file.exists():
        with open(network_file, "r", encoding="utf-8") as f:
            result["network_response"] = f.read()

    # 加载截图
    screenshot_file = raw_dir / "screenshot.png"
    if screenshot_file.exists():
        with open(screenshot_file, "rb") as f:
            result["screenshot"] = base64.b64encode(f.read()).decode()

    # 加载元数据
    meta_file = raw_dir / "meta.json"
    if meta_file.exists():
        with open(meta_file, "r", encoding="utf-8") as f:
            result["meta"] = json.load(f)

    return result


def list_saved_notes(base_dir: str = None) -> list:
    """列出已保存的笔记"""
    if base_dir is None:
        base_dir = Path("D:/claude/xhs-auto/outputs/raw")

    if not base_dir.exists():
        return []

    notes = []
    for note_dir in base_dir.iterdir():
        if note_dir.is_dir():
            meta_file = note_dir / "meta.json"
            if meta_file.exists():
                with open(meta_file, "r", encoding="utf-8") as f:
                    meta = json.load(f)
                    notes.append(meta)

    return notes


if __name__ == "__main__":
    # 测试
    test_note_id = "test123"

    # 保存测试
    save_raw_evidence(
        note_id=test_note_id,
        html="<html><body>Test</body></html>",
        page_state_json='{"note": {"id": "123"}}',
        network_response='{"data": {"note": {}}}',
    )

    # 加载测试
    evidence = load_raw_evidence(test_note_id)
    print(f"Loaded evidence keys: {evidence.keys()}")

    # 列出测试
    notes = list_saved_notes()
    print(f"Saved notes: {notes}")