# 重试与退避逻辑
# 指数退避 + Retry-After 支持

import time
from typing import Optional, Callable, Any
from dataclasses import dataclass


@dataclass
class RetryConfig:
    """重试配置"""
    max_retries: int = 3
    base_delay: float = 1.0  # 基础延迟秒数
    max_delay: float = 30.0  # 最大延迟
    exponential_base: float = 2.0  # 指数退避基数
    respect_retry_after: bool = True  # 优先遵守 Retry-After


@dataclass
class RetryResult:
    """重试结果"""
    success: bool = False
    result: Any = None
    attempts: int = 0
    error: str = ""
    sources_used: list = None

    def __post_init__(self):
        if self.sources_used is None:
            self.sources_used = []


def parse_retry_after(retry_after: str) -> float:
    """解析 Retry-After 头"""
    if not retry_after:
        return 0

    # 可能是秒数
    try:
        return float(retry_after)
    except ValueError:
        pass

    # 可能是 HTTP 日期，不处理
    return 0


def calculate_delay(
    attempt: int,
    config: RetryConfig,
    retry_after: Optional[float] = None
) -> float:
    """计算延迟时间"""
    # 优先使用 Retry-After
    if retry_after and retry_after > 0:
        return min(retry_after, config.max_delay)

    # 指数退避
    delay = config.base_delay * (config.exponential_base ** attempt)
    return min(delay, config.max_delay)


def retry_with_backoff(
    func: Callable,
    *args,
    config: RetryConfig = None,
    **kwargs
) -> RetryResult:
    """带退避的重试"""
    if config is None:
        config = RetryConfig()

    last_error = ""
    sources_used = []

    for attempt in range(config.max_retries + 1):
        try:
            # 执行函数
            result = func(*args, **kwargs)

            # 检查是否成功
            if result and hasattr(result, "success"):
                if result.success:
                    return RetryResult(
                        success=True,
                        result=result,
                        attempts=attempt + 1,
                        sources_used=sources_used
                    )
                last_error = getattr(result, "error", "Unknown")

            # 检查是否有成功的部分结果
            if result and hasattr(result, "quality_score"):
                if result.quality_score > 0.5:
                    return RetryResult(
                        success=True,
                        result=result,
                        attempts=attempt + 1,
                        sources_used=sources_used
                    )

            # 记录使用的源
            if hasattr(result, "source_used"):
                sources_used.append(result.source_used)

        except Exception as e:
            last_error = str(e)

        # 检查是否有 Retry-After
        retry_after = kwargs.get("retry_after", 0)

        # 等待后重试
        if attempt < config.max_retries:
            delay = calculate_delay(attempt, config, retry_after)
            time.sleep(delay)

    return RetryResult(
        success=False,
        attempts=config.max_retries + 1,
        error=last_error,
        sources_used=sources_used
    )


# 等待策略
class WaitStrategy:
    """等待策略"""

    @staticmethod
    def wait_for_network(network_matcher: str, timeout: int = 5000) -> dict:
        """等待网络命中"""
        return {
            "type": "network",
            "matcher": network_matcher,
            "timeout": timeout
        }

    @staticmethod
    def wait_for_state(state_key: str, timeout: int = 5000) -> dict:
        """等待页面状态"""
        return {
            "type": "page_state",
            "key": state_key,
            "timeout": timeout
        }

    @staticmethod
    def wait_for_dom(selector: str, timeout: int = 5000) -> dict:
        """等待 DOM 出现"""
        return {
            "type": "dom",
            "selector": selector,
            "timeout": timeout
        }

    @staticmethod
    def wait_for_timeout(timeout: int) -> dict:
        """简单超时等待（不推荐）"""
        return {
            "type": "timeout",
            "timeout": timeout
        }


def create_navigation_sequence(url: str) -> list:
    """创建优化的导航序列"""
    return [
        # 1. 启动网络监听
        {"action": "network_listen", "url": url},

        # 2. 导航到 URL
        {"action": "goto", "url": url},

        # 3. 等待网络响应（最高优先级）
        {"action": "wait", **WaitStrategy.wait_for_network(url, 5000)},

        # 4. 等待页面状态
        {"action": "wait", **WaitStrategy.wait_for_state("note", 3000)},

        # 5. 等待核心 DOM
        {"action": "wait", **WaitStrategy.wait_for_dom(".note-content", 2000)},
    ]


if __name__ == "__main__":
    # 测试延迟计算
    config = RetryConfig(max_retries=3, base_delay=1.0)
    for i in range(4):
        delay = calculate_delay(i, config)
        print(f"Attempt {i}: delay = {delay}s")