# 图片生成模块
# 功能：生成封面图、配图

from pathlib import Path
from typing import List, Dict, Optional
import sys

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

try:
    from config import paths
except ImportError:
    from config import paths as paths_module
    paths = paths_module.paths


def get_assets_dir() -> Path:
    """获取素材目录"""
    try:
        return paths.ASSETS_DIR
    except:
        return Path("D:/claude/xhs-auto/assets")


def get_generated_images_dir() -> Path:
    """获取生成的图片目录"""
    assets = get_assets_dir()
    return assets / "generated-images"


def get_reference_covers_dir() -> Path:
    """获取参考封面目录"""
    assets = get_assets_dir()
    return assets / "reference-covers"


def get_image_plans_dir() -> Path:
    """获取图片方案目录"""
    assets = get_assets_dir()
    return assets / "image-plans"


def load_image_plan(keyword: str) -> str:
    """加载图片方案"""
    plans_dir = get_image_plans_dir()
    plan_file = plans_dir / f"{keyword}-图片方案.md"

    if not plan_file.exists():
        return ""

    with open(plan_file, "r", encoding="utf-8") as f:
        return f.read()


def generate_cover_prompt(keyword: str, style: str = "real") -> str:
    """生成封面 prompt"""
    # 基础 prompt 模板
    base_prompt = f"""A {keyword} product photo, real photography style, natural lighting, soft studio light, shallow depth of field, not overly polished, not commercial, skin-friendly atmosphere, in-frame subject, high quality, 4k"""

    if style == "minimal":
        base_prompt = f"A clean {keyword} flat lay, minimalist style, pastel background, natural light"
    elif style == "lifestyle":
        base_prompt = f"A {keyword} in daily use, lifestyle photography, warm tone, cozy atmosphere"

    return base_prompt


def generate_card_prompts(keyword: str, count: int = 4) -> List[str]:
    """生成信息卡 prompt"""
    prompts = [
        f"{keyword} tip 1: product recommendation, clean design, white background",
        f"{keyword} tip 2: step by step, numbered list, clean design",
        f"{keyword} tip 3: common mistakes, warning style, red accent",
        f"{keyword} tip 4: final result, before after comparison",
    ]

    return prompts[:count]


def select_reference_images(keyword: str, count: int = 3) -> List[Path]:
    """选择参考图片"""
    ref_dir = get_reference_covers_dir()
    if not ref_dir.exists():
        return []

    images = list(ref_dir.glob("*.webp")) + list(ref_dir.glob("*.jpg")) + list(ref_dir.glob("*.png"))
    return images[:count]


def save_image_request(keyword: str, prompts: List[str], output_dir: Path = None):
    """保存图片请求"""
    if output_dir is None:
        output_dir = get_image_plans_dir()

    output_dir.mkdir(parents=True, exist_ok=True)

    content = f"# {keyword} - 图片请求\n\n"
    for i, prompt in enumerate(prompts, 1):
        content += f"## 图片 {i}\n\n{prompt}\n\n"

    request_file = output_dir / f"{keyword}-图片请求.md"
    with open(request_file, "w", encoding="utf-8") as f:
        f.write(content)


__all__ = [
    "get_assets_dir",
    "get_generated_images_dir",
    "get_reference_covers_dir",
    "get_image_plans_dir",
    "load_image_plan",
    "generate_cover_prompt",
    "generate_card_prompts",
    "select_reference_images",
    "save_image_request",
]