# 抓取工作流
# 整合所有提取器、评分器、重试逻辑

from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field
from pathlib import Path

from .schema import ExtractionResult, ErrorCode, NoteStats
from .extractors import EXTRACTORS
from .scorer import score_extraction_result, select_best_result, ErrorStats
from .retry import RetryConfig, calculate_delay, create_navigation_sequence
from .storage import save_raw_evidence


@dataclass
class CrawlConfig:
    """抓取配置"""
    max_retries: int = 2
    timeout: int = 15000
    save_raw: bool = True
    save_dir: str = "outputs/raw"

    def get_save_dir(self) -> Path:
        return Path(self.save_dir)


@dataclass
class CrawlContext:
    """抓取上下文"""
    url: str = ""
    html: str = ""
    page_state: str = ""
    network_response: str = ""
    screenshot: str = ""
    error_code: str = ""
    error_message: str = ""


class CrawlWorkflow:
    """抓取工作流"""

    def __init__(self, config: CrawlConfig = None):
        self.config = config or CrawlConfig()
        self.error_stats = ErrorStats()

    def crawl(self, url: str, context: CrawlContext = None) -> ExtractionResult:
        """执行抓取"""
        if context is None:
            context = CrawlContext(url=url)

        # 验证 URL
        if not self._validate_url(url):
            self.error_stats.add(ErrorCode.INVALID_URL)
            return self._create_error_result(url, ErrorCode.INVALID_URL, "Invalid URL")

        # 执行 4 层提取
        partials = self._extract_all(context)

        # 选择最佳结果
        result = select_best_result(partials, url)

        # 保存原始证据
        if self.config.save_raw and result.note_id:
            save_raw_evidence(
                note_id=result.note_id,
                html=context.html,
                page_state_json=context.page_state,
                network_response=context.network_response,
                screenshot=context.screenshot,
                base_dir=str(self.config.get_save_dir())
            )

        # 统计错误
        if result.error_code:
            self.error_stats.add(result.error_code)
        else:
            self.error_stats.add(ErrorCode.SUCCESS)

        return result

    def _validate_url(self, url: str) -> bool:
        """验证 URL 格式"""
        if not url:
            return False

        # 支持的域名
        valid_domains = [
            "xiaohongshu.com",
            "xhsc.cn",
            "xhsm.cn"
        ]

        return any(domain in url for domain in valid_domains)

    def _extract_all(self, context: CrawlContext) -> List[ExtractionResult]:
        """执行所有提取器"""
        # 构建上下文字典
        ctx = {
            "html": context.html,
            "page_state": context.page_state,
            "network_response": context.network_response,
            "url": context.url
        }

        partials = []

        # 按优先级执行提取器
        for extractor in EXTRACTORS:
            if extractor.can_extract(ctx):
                partial = extractor.extract(ctx)
                partials.append(partial)

        return partials

    def _create_error_result(
        self,
        url: str,
        error_code: str,
        message: str
    ) -> ExtractionResult:
        """创建错误结果"""
        return ExtractionResult(
            input_url=url,
            error_code=error_code,
            error_message=message,
            source_used=ErrorCode.UNKNOWN,
            quality_score=0.0,
            missing_fields=["all"]
        )

    def get_stats(self) -> dict:
        """获取错误统计"""
        return self.error_stats.get_stats()

    def print_stats(self):
        """打印统计"""
        self.error_stats.print_report()

    def create_navigation_sequence(self, url: str) -> list:
        """创建导航序列"""
        return create_navigation_sequence(url)


def crawl_url(url: str, **kwargs) -> ExtractionResult:
    """便捷抓取函数"""
    config = CrawlConfig(**kwargs)
    workflow = CrawlWorkflow(config)

    context = CrawlContext(url=url)

    return workflow.crawl(url, context)


__all__ = [
    "CrawlConfig",
    "CrawlContext",
    "CrawlWorkflow",
    "crawl_url",
]