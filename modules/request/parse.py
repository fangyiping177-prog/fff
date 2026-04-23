# 需求解析模块
# 功能：解析 post_request.txt，提取发布需求和关键词

import os
from pathlib import Path

# 配置路径
BASE_DIR = Path("D:/claude/xhs-auto")
POST_REQUEST_PATH = BASE_DIR / "content" / "post_request.txt"
POST_REQUEST_EXAMPLE_PATH = BASE_DIR / "content" / "post_request_example.txt"


def load_post_request(file_path: str = None) -> dict:
    """加载并解析 post_request.txt"""
    path = Path(file_path) if file_path else POST_REQUEST_PATH

    if not path.exists():
        raise FileNotFoundError(f"发布请求文件不存在: {path}")

    with open(path, "r", encoding="utf-8") as f:
        content = f.read()

    return parse_content(content)


def parse_content(content: str) -> dict:
    """解析内容，提取各字段"""
    result = {
        "topic": None,
        "title": None,
        "content": None,
        "keywords": [],
        "visibility": "public",
        "images": [],
        "is_original": False,
    }

    lines = content.strip().split("\n")
    current_key = None
    current_value = []

    for line in lines:
        line = line.strip()
        if not line:
            continue

        # 检查是否是键值对格式
        if ":" in line:
            key, value = line.split(":", 1)
            key = key.strip().lower()
            value = value.strip()

            # 保存前一个键的值
            if current_key and current_value:
                _save_value(result, current_key, "\n".join(current_value))
                current_value = []

            current_key = key
            current_value = [value] if value else []
        else:
            #  continuation
            if current_key:
                current_value.append(line)

    # 保存最后一个键的值
    if current_key and current_value:
        _save_value(result, current_key, "\n".join(current_value))

    return result


def _save_value(result: dict, key: str, value: str):
    """根据键名保存值"""
    if key in ["topic", "title", "content", "visibility"]:
        result[key] = value
    elif key == "keywords":
        # 逗号分隔的关键词
        result["keywords"] = [k.strip() for k in value.replace(",", "\n").split("\n") if k.strip()]
    elif key == "images":
        # 图片路径，每行一个
        result["images"] = [img.strip() for img in value.replace(",", "\n").split("\n") if img.strip()]
    elif key in ["is_original", "original"]:
        result["is_original"] = value.lower() in ["true", "1", "yes"]


def get_keywords(result: dict = None) -> list:
    """获取本次需要抓取的关键词"""
    if result is None:
        result = load_post_request()

    keywords = result.get("keywords", [])

    # 如果没有关键词，用 topic 作为关键词
    if not keywords and result.get("topic"):
        keywords = [result["topic"]]

    return keywords


def show_example():
    """显示示例格式"""
    if POST_REQUEST_EXAMPLE_PATH.exists():
        with open(POST_REQUEST_EXAMPLE_PATH, "r", encoding="utf-8") as f:
            print(f.read())
    else:
        print("""
# 示例格式：
topic: 夏天油皮底妆
title: 夏天油皮底妆必看！分享几个我用过的...
content: 省略...
keywords: 油皮底妆, 夏天底妆, 持妆
images: D:/claude/xhs-auto/assets/images/test1.jpg.png
visibility: public
        """.strip())


if __name__ == "__main__":
    # 测试
    try:
        req = load_post_request()
        print("解析结果:")
        for k, v in req.items():
            print(f"  {k}: {v}")
    except Exception as e:
        print(f"错误: {e}")
        show_example()