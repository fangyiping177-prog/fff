# 回归测试
# 10 条固定样本的回归测试

from typing import Dict, List
from dataclasses import dataclass

from .schema import ExtractionResult, ErrorCode
from .workflow import CrawlContext
from .scorer import select_best_result
from .extractors.base import PartialResult


@dataclass
class TestCase:
    """测试用例"""
    name: str
    url: str
    context: Dict
    expected_source: str
    min_score: float
    expect_error: str = ""


# 固定测试样本
FIXED_TEST_CASES = [
    TestCase(
        name="正常笔记-完整数据",
        url="https://www.xiaohongshu.com/explore/123456789",
        context={
            "html": '<html><title>测试标题</title><div class="author">用户A</div></html>',
            "page_state": '{"note": {"noteId": "123", "title": "标题", "user": {"nickname": "用户"}}}',
            "network_response": '{"data": {"note": {"note_id": "123", "title": "标题", "user": {"nickname": "用户"}}}'
        },
        expected_source="network",
        min_score=0.8
    ),
    TestCase(
        name="正常笔记-DOM数据",
        url="https://www.xiaohongshu.com/explore/456789012",
        context={
            "html": '<title>DOM标题</title><div class="author">用户B</div>',
            "page_state": "",
            "network_response": ""
        },
        expected_source="dom",
        min_score=0.5
    ),
    TestCase(
        name="仅有meta数据",
        url="https://www.xiaohongshu.com/explore/789012345",
        context={
            "html": '<meta property="og:title" content="Meta标题"><meta property="og:url" content="/explore/meta123">',
            "page_state": "",
            "network_response": ""
        },
        expected_source="meta",
        min_score=0.3
    ),
    TestCase(
        name="无效URL",
        url="https://example.com/bad",
        context={},
        expected_source="none",
        min_score=0.0,
        expect_error="INVALID_URL"
    ),
    TestCase(
        name="空数据",
        url="https://www.xiaohongshu.com/explore/empty",
        context={
            "html": "",
            "page_state": "",
            "network_response": ""
        },
        expected_source="none",
        min_score=0.0,
        expect_error="PARTIAL_RESULT"
    ),
    TestCase(
        name="部分数据-network",
        url="https://www.xiaohongshu.com/explore/partial1",
        context={
            "html": "",
            "page_state": "",
            "network_response": '{"data": {"note_id": "p1"}}'
        },
        expected_source="network",
        min_score=0.3
    ),
    TestCase(
        name="部分数据-page_state",
        url="https://www.xiaohongshu.com/explore/partial2",
        context={
            "html": "",
            "page_state": '{"note": {"title": "PS标题"}}',
            "network_response": ""
        },
        expected_source="page_state",
        min_score=0.3
    ),
    TestCase(
        name="仅有HTML-无note_id",
        url="https://www.xiaohongshu.com/explore/noid",
        context={
            "html": "<title>无ID的标题</title>",
            "page_state": "",
            "network_response": ""
        },
        expected_source="dom",
        min_score=0.2,
        expect_error="PARTIAL_RESULT"
    ),
    TestCase(
        name="JSON解析失败",
        url="https://www.xiaohongshu.com/explore/badjson",
        context={
            "html": "",
            "page_state": "not valid json{{{",
            "network_response": "also bad"
        },
        expected_source="none",
        min_score=0.0,
        expect_error="PARTIAL_RESULT"
    ),
    TestCase(
        name="所有层都有数据-network优先",
        url="https://www.xiaohongshu.com/explore/all",
        context={
            "html": "<title>完整标题</title>",
            "page_state": '{"note": {"title": "PS标题"}}',
            "network_response": '{"data": {"note": {"title": "网络标题"}}}'
        },
        expected_source="network",
        min_score=0.8
    ),
]


def run_test_case(tc: TestCase) -> Dict:
    """运行单个测试用例"""
    from .scorer import select_best_result
    from .extractors import EXTRACTORS
    from .extractors.base import PartialResult

    # 构建上下文字典
    ctx = {
        "html": tc.context.get("html", ""),
        "page_state": tc.context.get("page_state", ""),
        "network_response": tc.context.get("network_response", ""),
        "url": tc.url
    }

    # 执行提取
    partials = []
    for extractor in EXTRACTORS:
        if extractor.can_extract(ctx):
            partial = extractor.extract(ctx)
            partials.append(partial)

    # 选择最佳结果
    result = select_best_result(partials, tc.url)

    # 验证
    success = True
    error_msg = ""

    if tc.expect_error:
        if result.error_code != tc.expect_error:
            success = False
            error_msg = f"Expected {tc.expect_error}, got {result.error_code}"

    if tc.min_score > 0 and result.quality_score < tc.min_score:
        success = False
        error_msg = f"Score {result.quality_score:.2f} < {tc.min_score}"

    return {
        "name": tc.name,
        "success": success,
        "source_used": result.source_used,
        "quality_score": result.quality_score,
        "missing_fields": result.missing_fields,
        "error_code": result.error_code,
        "error": error_msg
    }


def run_all_tests() -> List[Dict]:
    """运行所有测试"""
    results = []

    for tc in FIXED_TEST_CASES:
        print(f"Running: {tc.name}...", end=" ")
        result = run_test_case(tc)
        results.append(result)

        if result["success"]:
            print(f"[OK] (score: {result['quality_score']:.2f}, source: {result['source_used']})")
        else:
            print(f"[FAIL] {result['error']}")

    # 统计
    success_count = sum(1 for r in results if r["success"])
    print(f"\n{'='*40}")
    print(f"通过: {success_count}/{len(results)}")

    return results


def get_test_summary(results: List[Dict]) -> Dict:
    """获取测试总结"""
    sources = {}
    scores = []

    for r in results:
        source = r["source_used"]
        if source not in sources:
            sources[source] = 0
        sources[source] += 1

        scores.append(r["quality_score"])

    return {
        "total": len(results),
        "success": sum(1 for r in results if r["success"]),
        "by_source": sources,
        "avg_score": sum(scores) / len(scores) if scores else 0
    }


if __name__ == "__main__":
    results = run_all_tests()
    summary = get_test_summary(results)

    print(f"\n总结:")
    print(f"  按来源统计: {summary['by_source']}")
    print(f"  平均分数: {summary['avg_score']:.2f}")