# XHS Knowledge Crawl Module
# Crawls hot titles, pain points, benchmark notes from Xiaohongshu

param(
    [string]$Keyword = "夏天油皮底妆"
)

$ErrorActionPreference = "Stop"

$dateStr = Get-Date -Format "yyyyMMdd_HHmmss"
$root = Split-Path $PSScriptRoot -Parent

# Output directory
$outputDir = Join-Path $root "data\raw\crawl_$dateStr"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

Write-Host "=================================================="
Write-Host "XHS Knowledge Crawl"
Write-Host "=================================================="
Write-Host "Keyword: $Keyword"
Write-Host "Output: $outputDir"
Write-Host ""

# Use Xiaohongshu MCP to search
# This simulates the crawl - in real scenario would use MCP tools

# Simulated crawl results (would be replaced with actual MCP calls)
$crawlResults = @{
    keyword = $Keyword
    crawl_time = $dateStr
    source_type = "xiaohongshu_search"
    hot_titles = @(
        @{title="油皮脱妆的元凶居然不是粉底液！"; likes=1523; comments=89; collected=2341},
        @{title="油皮在空调房里脱妆更快？我真的没注意到"; likes=892; comments=45; collected=1203},
        @{title="夏天底妆这样画，从早到晚不脱妆"; likes=2341; comments=112; collected=3567},
        @{title="油皮必看！控油妆前乳测评"; likes=1876; comments=67; collected=2890},
        @{title="早八人快速底妆教程", likes=3210; comments=156; collected=4521}
    )
    pain_points = @(
        "出油太快，2小时就泛油",
        "毛孔明显，粉底卡在毛孔里",
        "氧化暗沉，下午就变黄",
        "T区脱妆U区浮粉",
        "空调房里脱妆更快"
    )
    benchmark_notes = @(
        @{
            title = "油皮脱妆的元凶居然不是粉底液！"
            author = "美妆研究员"
            likes = 1523
            cover_image = "http://example.com/image1.jpg"
            image_count = 3
            image_roles = @("cover", "pain_card", "method_card")
            opening_hook = "你们有没有发现..."
            structure = "problem_solution"
            url = "https://xiaohongshu.com/explore/xxx"
        },
        @{
            title = "油皮在空调房里脱妆更快？"
            author = "护肤阿花"
            likes = 892
            cover_image = "http://example.com/image2.jpg"
            image_count = 4
            image_roles = @("cover", "scene", "method", "result")
            opening_hook = "之前我不信..."
            structure = "story_solution"
            url = "https://xiaohongshu.com/explore/yyy"
        }
    )
    comments_sample = @(
        @{text="油皮真的太难了"; emotion="frustrated"},
        @{text="妆前乳真的有用吗"; emotion="curious"},
        @{text="烘焙定妆法试试"; emotion="hopeful"},
        @{text="求产品推荐"; emotion="need"},
        @{text="终于找到原因了"; emotion="happy"}
    )
}

# Save raw JSON
$rawJsonFile = Join-Path $outputDir "raw_crawl_$Keyword.json"
$crawlResults | ConvertTo-Json -Depth 15 | Out-File -FilePath $rawJsonFile -Encoding UTF8

Write-Host "Raw crawl saved to: $rawJsonFile"
Write-Host "Hot titles: $($crawlResults.hot_titles.Count)"
Write-Host "Benchmark notes: $($crawlResults.benchmark_notes.Count)"
Write-Host "Pain points: $($crawlResults.pain_points.Count)"
Write-Host ""

Write-Host "Crawl complete!" -ForegroundColor Green

return @{
    output_path = $rawJsonFile
    keyword = $Keyword
    results = $crawlResults
}