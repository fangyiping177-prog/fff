# 知识库流水线 - Run Pipeline
# 串起抓取 -> 清洗 -> 入库 三个步骤

param(
    [Parameter(Mandatory=$false)]
    [string]$Keyword = "夏天油皮底妆",
    [Parameter(Mandatory=$false)]
    [switch]$SkipCrawl,
    [Parameter(Mandatory=$false)]
    [switch]$SkipNormalize,
    [Parameter(Mandatory=$false)]
    [switch]$SkipWrite
)

$ErrorActionPreference = "Continue"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

function Get-StageValue {
    param(
        [Parameter(Mandatory=$true)]
        [array]$Lines,
        [Parameter(Mandatory=$true)]
        [string]$Prefix
    )

    foreach ($line in ($Lines | Select-Object -Reverse)) {
        $text = "$line"
        if ($text.StartsWith($Prefix)) {
            return $text.Substring($Prefix.Length).Trim()
        }
    }

    return $null
}

function Get-LatestStageFile {
    param(
        [Parameter(Mandatory=$true)]
        [string]$Dir,
        [Parameter(Mandatory=$true)]
        [string]$Suffix,
        [Parameter(Mandatory=$false)]
        [string]$Keyword = ""
    )

    if (-not (Test-Path -LiteralPath $Dir)) {
        return $null
    }

    $keywordPrefix = if ($Keyword) { ($Keyword -replace '[<>:"/\\|?*]', '_') -replace '\s+', '_' } else { '' }

    $files = Get-ChildItem -LiteralPath $Dir -File -ErrorAction SilentlyContinue |
        Where-Object {
            $_.Name.EndsWith($Suffix) -and
            ([string]::IsNullOrEmpty($keywordPrefix) -or $_.Name.Contains($keywordPrefix))
        } |
        Sort-Object LastWriteTime -Descending

    return $files[0].FullName
}

Write-Host "=" * 60
Write-Host "[Pipeline] 知识库流水线"
Write-Host "=" * 60
Write-Host ""

$startTime = Get-Date
$crawlRawFile = $null
$normalizedFile = $null

# 步骤1: 抓取
if (-not $SkipCrawl) {
    Write-Host "[Step 1/3] 开始抓取数据..." -ForegroundColor Cyan

    $crawlResult = & node "$ScriptDir\crawl_xhs_sources.js" --keyword $Keyword 2>&1

    if ($LASTEXITCODE -ne 0) {
        Write-Host "[Error] 抓取失败" -ForegroundColor Red
        Write-Host $crawlResult
        exit 1
    }

    $crawlRawFile = Get-StageValue -Lines $crawlResult -Prefix "- 原始文件: "
    if (-not $crawlRawFile) {
        Write-Host "[Error] 抓取输出中未找到 raw 文件路径" -ForegroundColor Red
        Write-Host $crawlResult
        exit 1
    }

    Write-Host "[OK] 抓取完成" -ForegroundColor Green
    Write-Host "[Pipeline] 本轮 raw 文件: $crawlRawFile"
    Write-Host ""
} else {
    Write-Host "[Skip] 跳过抓取步骤" -ForegroundColor Yellow
    $crawlRawFile = Get-LatestStageFile -Dir "$ScriptDir\knowledge-output\raw" -Suffix ".raw.json" -Keyword $Keyword
    if ($crawlRawFile) {
        Write-Host "[Pipeline] 使用已有 raw 文件: $crawlRawFile"
    } elseif (-not $SkipNormalize) {
        Write-Host "[Error] 跳过抓取时未找到可用的 raw 文件，已停止以避免误用 mock" -ForegroundColor Red
        exit 1
    }
}

# 步骤2: 清洗
if (-not $SkipNormalize) {
    Write-Host "[Step 2/3] 开始清洗数据..." -ForegroundColor Cyan

    $normalizeArgs = @("$ScriptDir\normalize_xhs_knowledge.js", "--keyword", $Keyword)
    if ($crawlRawFile) {
        $normalizeArgs += @("--input", $crawlRawFile)
    }

    $normalizeResult = & node @normalizeArgs 2>&1

    if ($LASTEXITCODE -ne 0) {
        Write-Host "[Error] 清洗失败" -ForegroundColor Red
        Write-Host $normalizeResult
        exit 1
    }

    $normalizedFile = Get-StageValue -Lines $normalizeResult -Prefix "[输出] "
    if (-not $normalizedFile) {
        Write-Host "[Error] 清洗输出中未找到 normalized 文件路径" -ForegroundColor Red
        Write-Host $normalizeResult
        exit 1
    }

    Write-Host "[OK] 清洗完成" -ForegroundColor Green
    Write-Host "[Pipeline] 本轮 normalized 文件: $normalizedFile"
    Write-Host ""
} else {
    Write-Host "[Skip] 跳过清洗步骤" -ForegroundColor Yellow
    $normalizedFile = Get-LatestStageFile -Dir "$ScriptDir\knowledge-output\normalized" -Suffix ".normalized.json" -Keyword $Keyword
    if ($normalizedFile) {
        Write-Host "[Pipeline] 使用已有 normalized 文件: $normalizedFile"
    } elseif (-not $SkipWrite) {
        Write-Host "[Error] 跳过清洗时未找到可用的 normalized 文件，已停止以避免误用 mock" -ForegroundColor Red
        exit 1
    }
}

# 步骤3: 写入
if (-not $SkipWrite) {
    Write-Host "[Step 3/3] 开始写入知识库..." -ForegroundColor Cyan

    $writeArgs = @("$ScriptDir\write_obsidian_knowledge.js", "--keyword", $Keyword)
    if ($normalizedFile) {
        $writeArgs += @("--input", $normalizedFile)
    }

    $writeResult = & node @writeArgs 2>&1

    if ($LASTEXITCODE -ne 0) {
        Write-Host "[Error] 写入失败" -ForegroundColor Red
        Write-Host $writeResult
        exit 1
    }

    Write-Host "[OK] 写入完成" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[Skip] 跳过写入步骤" -ForegroundColor Yellow
}

$endTime = Get-Date
$duration = ($endTime - $startTime).TotalSeconds

Write-Host "=" * 60
Write-Host "[Pipeline] 流水线执行完成" -ForegroundColor Green
Write-Host "=" * 60
Write-Host ""
Write-Host "[统计]"
Write-Host "  - 关键词: $Keyword"
Write-Host "  - 耗时: $duration 秒"
Write-Host ""

# 输出知识库路径
$kbPath = "$ScriptDir\..\obsidian-sync\xhs-knowledge"
Write-Host "[知识库路径] $kbPath" -ForegroundColor Cyan
Write-Host ""

# 列出写入的文件
Write-Host "[写入的文件]"
$keywordForSearch = $Keyword -replace '\s+', '_'

Get-ChildItem -Path "$kbPath\04-热点素材库" -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.Name -match $keywordForSearch) {
        Write-Host "  - $($_.FullName)"
    }
}
Get-ChildItem -Path "$kbPath\03-爆文拆解" -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.Name -match $keywordForSearch) {
        Write-Host "  - $($_.FullName)"
    }
}
Get-ChildItem -Path "$kbPath\05-图片策略库" -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.Name -match $keywordForSearch) {
        Write-Host "  - $($_.FullName)"
    }
}

Write-Host ""
Write-Host "[提示]" -ForegroundColor Yellow
Write-Host "  如需重新运行: .\run_knowledge_pipeline.ps1 -Keyword '$Keyword'"
Write-Host "  仅重跑写入: .\run_knowledge_pipeline.ps1 -Keyword '$Keyword' -SkipCrawl -SkipNormalize"
