# XHS Knowledge Normalize Module
# Normalizes raw crawl data into unified JSON structure

param(
    [string]$InputFile = ""
)

$ErrorActionPreference = "Stop"

$dateStr = Get-Date -Format "yyyyMMdd_HHmmss"
$root = Split-Path $PSScriptRoot -Parent

# Output directory
$outputDir = Join-Path $root "data\normalized"
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}

# If no input file provided, find the latest raw file
if (-not $InputFile) {
    $rawDir = Join-Path $root "data\raw"
    if (Test-Path $rawDir) {
        $rawFiles = Get-ChildItem $rawDir -Filter "raw_crawl_*.json" | Sort-Object LastWriteTime -Descending
        if ($rawFiles.Count -gt 0) {
            $InputFile = $rawFiles[0].FullName
        }
    }
}

if (-not $InputFile -or -not (Test-Path $InputFile)) {
    throw "No input file found. Please run crawl_xhs_sources.ps1 first."
}

Write-Host "=================================================="
Write-Host "XHS Knowledge Normalize"
Write-Host "=================================================="
Write-Host "Input: $InputFile"
Write-Host "Output: $outputDir"
Write-Host ""

# Read raw JSON
$rawContent = Get-Content $InputFile -Raw | ConvertFrom-Json

# Normalize to unified structure
$normalizedData = @{
    keyword = $rawContent.keyword
    topic = $rawContent.keyword
    angle = "油皮底妆"
    title = $rawContent.hot_titles[0].title
    source_type = "xiaohongshu"
    source_url = $rawContent.benchmark_notes[0].url
    opening_hook = $rawContent.benchmark_notes[0].opening_hook
    hook_type = "question"
    pain_points = $rawContent.pain_points
    image_count = $rawContent.benchmark_notes[0].image_count
    image_roles = $rawContent.benchmark_notes[0].image_roles
    structure = $rawContent.benchmark_notes[0].structure
    reusable_phrases = @(
        "油皮姐妹",
        "脱妆",
        "控油",
        "底妆",
        "定妆"
    )
    comments_summary = @{
        main_concerns = @("产品推荐", "效果疑问", "方法分享")
        emotions = @("frustrated", "curious", "hopeful", "need", "happy")
    }
    collected_at = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

    # Additional normalized fields
    hot_titles = $rawContent.hot_titles
    benchmark_notes = $rawContent.benchmark_notes
    raw_data = $rawContent
}

# Clean empty fields
$normalizedData.PSObject.Properties | ForEach-Object {
    if ($null -eq $_.Value -or $_.Value -eq "" -or ($_.Value -is [Array] -and $_.Value.Count -eq 0)) {
        $normalizedData.PSObject.Properties.Remove($_.Name)
    }
}

# Save normalized JSON
$normalizedFile = Join-Path $outputDir "normalized_$($rawContent.keyword)_$dateStr.json"
$normalizedData | ConvertTo-Json -Depth 15 | Out-File -FilePath $normalizedFile -Encoding UTF8

Write-Host "Normalized data saved to: $normalizedFile"
Write-Host ""
Write-Host "Key fields:"
Write-Host "  keyword: $($normalizedData.keyword)"
Write-Host "  title: $($normalizedData.title)"
Write-Host "  opening_hook: $($normalizedData.opening_hook)"
Write-Host "  hook_type: $($normalizedData.hook_type)"
Write-Host "  image_count: $($normalizedData.image_count)"
Write-Host "  image_roles: $($normalizedData.image_roles -join ', ')"
Write-Host ""
Write-Host "Normalize complete!" -ForegroundColor Green

return @{
    output_path = $normalizedFile
    keyword = $normalizedData.keyword
    data = $normalizedData
}