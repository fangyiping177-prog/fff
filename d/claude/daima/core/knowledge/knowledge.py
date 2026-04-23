# 知识库管理模块
# 功能：存储和管理抓取的内容到 Obsidian

from pathlib import Path
from typing import List, Dict, Optional
import sys

# 添加父目录到路径
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from config import paths
except ImportError:
    from config import paths as paths_module
    paths = paths_module.paths


def get_knowledge_dir(subdir: str = None) -> Path:
    """获取知识库目录"""
    try:
        if subdir:
            return paths.KNOWLEDGE_DIR / subdir
        return paths.KNOWLEDGE_DIR
    except:
        base = Path("D:/claude/xhs-auto")
        knowledge_dir = base / "obsidian-sync" / "xhs-knowledge"
        return knowledge_dir / subdir if subdir else knowledge_dir


def load_file(file_path: Path) -> str:
    """读取文件内容"""
    if not file_path.exists():
        return ""

    with open(file_path, "r", encoding="utf-8") as f:
        return f.read()


def save_file(file_path: Path, content: str):
    """保存文件内容"""
    file_path.parent.mkdir(parents=True, exist_ok=True)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)


# ---- 热门标题 ----


def load_hot_titles(keyword: str = None) -> List[str]:
    """加载热门标题"""
    dir_path = get_knowledge_dir("04-热点素材库/热门标题")

    if not dir_path.exists():
        return []

    titles = []

    if keyword:
        file_path = dir_path / f"{keyword}-热门标题.md"
        if file_path.exists():
            content = load_file(file_path)
            titles = [line.strip() for line in content.split("\n") if line.strip() and not line.startswith("#")]
    else:
        # 加载所有
        for file_path in dir_path.glob("*.md"):
            content = load_file(file_path)
            titles.extend([line.strip() for line in content.split("\n") if line.strip() and not line.startswith("#")])

    return titles


def save_hot_titles(keyword: str, titles: List[str]):
    """保存热门标题"""
    dir_path = get_knowledge_dir("04-热点素材库/热门标题")
    file_path = dir_path / f"{keyword}-热门标题.md"

    content = f"# {keyword} - 热门标题\n\n" + "\n".join(f"- {t}" for t in titles)
    save_file(file_path, content)


# ---- 评论痛点 ----


def load_pain_points(keyword: str = None) -> List[str]:
    """加载评论痛点"""
    dir_path = get_knowledge_dir("04-热点素材库/评论痛点")

    if not dir_path.exists():
        return []

    points = []

    if keyword:
        file_path = dir_path / f"{keyword}-评论痛点.md"
        if file_path.exists():
            content = load_file(file_path)
            points = [line.strip() for line in content.split("\n") if line.strip() and not line.startswith("#")]
    else:
        for file_path in dir_path.glob("*.md"):
            content = load_file(file_path)
            points.extend([line.strip() for line in content.split("\n") if line.strip() and not line.startswith("#")])

    return points


def save_pain_points(keyword: str, pain_points: List[str]):
    """保存评论痛点"""
    dir_path = get_knowledge_dir("04-热点素材库/评论痛点")
    file_path = dir_path / f"{keyword}-评论痛点.md"

    content = f"# {keyword} - 评论痛点\n\n" + "\n".join(f"- {p}" for p in pain_points)
    save_file(file_path, content)


# ---- 对标笔记 ----


def load_benchmarks(keyword: str = None) -> List[Dict]:
    """加载对标笔记"""
    dir_path = get_knowledge_dir("04-热点素材库/对标素材")

    if not dir_path.exists():
        return []

    benchmarks = []

    if keyword:
        file_path = dir_path / f"{keyword}-对标笔记.md"
        if file_path.exists():
            content = load_file(file_path)
            benchmarks.append(content)
    else:
        for file_path in dir_path.glob("*.md"):
            content = load_file(file_path)
            benchmarks.append(content)

    return benchmarks


def save_benchmark(keyword: str, content: str):
    """保存对标笔记"""
    dir_path = get_knowledge_dir("04-热点素材库/对标素材")
    file_path = dir_path / f"{keyword}-对标笔记.md"

    save_file(file_path, content)


# ---- 风格规则 ----


def load_style_rules() -> str:
    """加载风格规则"""
    file_path = get_knowledge_dir("01-风格规则/风格规则.md")
    return load_file(file_path)


def load_topics() -> str:
    """加载选题池"""
    file_path = get_knowledge_dir("02-选题池/选题池.md")
    return load_file(file_path)


def load_viral_analysis() -> str:
    """加载爆文拆解"""
    file_path = get_knowledge_dir("03-爆文拆解/爆文拆解.md")
    return load_file(file_path)


# ---- 历史草稿 ----


def load_drafts() -> List[str]:
    """加载历史草稿"""
    try:
        drafts_dir = paths.DRAFTS_DIR
    except:
        drafts_dir = Path("D:/claude/xhs-auto/drafts")

    if not drafts_dir.exists():
        return []

    drafts = []
    for file_path in drafts_dir.glob("*.md"):
        content = load_file(file_path)
        drafts.append({
            "filename": file_path.name,
            "content": content
        })

    return drafts


if __name__ == "__main__":
    # 测试
    print("知识库目录:")
    print(f"  {get_knowledge_dir()}")
    print(f"\n风格规则长度: {len(load_style_rules())}")
    print(f"选题池长度: {len(load_topics())}")
    print(f"历史草稿数量: {len(load_drafts())}")