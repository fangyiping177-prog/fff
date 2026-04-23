# XHS Knowledge Write to Obsidian Module
# Writes normalized data to Obsidian markdown files

param(
    [string]$InputFile = ""
)

$ErrorActionPreference = "Stop"

$dateStr = Get-Date -Format "yyyyMMdd"
$root = Split-Path $PSScriptRoot -Parent

# Obsidian knowledge base directory
$obsidianDir = Join-Path $root "obsidian-sync\xhs-knowledge"
$hotTitlesDir = Join-Path $obsidianDir "04-热点素材库\热门标题"
$painPointsDir = Join-Path $obsidianDir "04-热点素材库\评论痛点"
$benchmarkDir = Join-Path $obsidianDir "04-热点素材库\对标笔记"

# Ensure directories exist
@($hotTitlesDir, $painPointsDir, $benchmarkDir) | ForEach-Object {
    if (-not (Test-Path $_)) {
        New-Item -ItemType Directory -Path $_ -Force | Out-Null
    }
}

# If no input file provided, find the latest normalized file
if (-not $InputFile) {
    $normalizedDir = Join-Path $root "data\normalized"
    if (Test-Path $normalizedDir) {
        $normalizedFiles = Get-ChildItem $normalizedDir -Filter "normalized_*.json" | Sort-Object LastWriteTime -Descending
        if ($normalizedFiles.Count -gt 0) {
            $InputFile = $normalizedFiles[0].FullName
        }
    }
}

if (-not $InputFile -or -not (Test-Path $InputFile)) {
    throw "No input file found. Please run normalize_xhs_knowledge.ps1 first."
}

Write-Host "=================================================="
Write-Host "XHS Knowledge Write to Obsidian"
Write-Host "=================================================="
Write-Host "Input: $InputFile"
Write-Host "Obsidian: $obsidianDir"
Write-Host ""

# Read normalized JSON
$normalizedData = Get-Content $InputFile -Raw | ConvertFrom-Json

# Write hot titles
$hotTitlesContent = @"
# $($normalizedData.keyword) - 热门标题

采集时间：$($normalizedData.collected_at)

## 热门标题列表

"@

foreach ($title in $normalizedData.hot_titles) {
    $hotTitlesContent += "- $($title.title) (赞: $($title.likes), 收藏: $($title.collected))`n"
}

$hotTitlesFile = Join-Path $hotTitlesDir "$($normalizedData.keyword)-热门标题.md"
$hotTitlesContent | Out-File -FilePath $hotTitlesFile -Encoding UTF8
Write-Host "Written: $hotTitlesFile"

# Write pain points
$painPointsContent = @"
# $($normalizedData.keyword) - 评论痛点

采集时间：$($normalizedData.collected_at)

## 用户痛点

"@

foreach ($point in $normalizedData.pain_points) {
    $painPointsContent += "- $point`n"
}

$painPointsContent += @"

## 评论摘要

主要关注点：$($normalizedData.comments_summary.main_concerns -join ", ")

用户情绪：$($normalizedData.comments_summary.emotions -join ", ")

"@

$painPointsFile = Join-Path $painPointsDir "$($normalizedData.keyword)-评论痛点.md"
$painPointsContent | Out-File -FilePath $painPointsFile -Encoding UTF8
Write-Host "Written: $painPointsFile"

# Write benchmark note
$benchmarkContent = @"
# $($normalizedData.keyword) - 对标笔记

采集时间：$normalizedData.collected_at

## 对标信息

- **标题**: $($normalizedData.title)
- **作者**: $($normalizedData.benchmark_notes[0].author)
- **来源**: $($normalizedData.source_url)
- **点赞**: $($normalizedData.benchmark_notes[0].likes)

## 结构分析

- **开头 hook**: $($normalizedData.opening_hook)
- **Hook 类型**: $($normalizedData.hook_type)
- **内容结构**: $($normalizedData.structure)

## 图片配置

- **图片数量**: $($normalizedData.image_count)
- **图片角色**: $($normalizedData.image_roles -join " -> ")

## 可复用表达

$(($normalizedData.reusable_phrases | ForEach-Object { "- $_" }) -join "`n")

## 热门标题参考

$(($normalizedData.hot_titles | Select-Object -First 5 | ForEach-Object { "- $($_.title)" }) -join "`n")

"@

$benchmarkFile = Join-Path $benchmarkDir "$($normalizedData.keyword)-对标笔记.md"
$benchmarkContent | Out-File -FilePath $benchmarkFile -Encoding UTF8
Write-Host "Written: $benchmarkFile"

Write-Host ""
Write-Host "Write complete!" -ForegroundColor Green
Write-Host "Files written:"
Write-Host "  1. $hotTitlesFile"
Write-Host "  2. $painPointsFile"
Write-Host "  3. $benchmarkFile"

return @{
    files_written = @($hotTitlesFile, $painPointsFile, $benchmarkFile)
    keyword = $normalizedData.keyword
}