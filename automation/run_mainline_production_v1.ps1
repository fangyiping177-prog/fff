param(
    [string]$Keyword = "",
    [string]$NormalizedInput = ""
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

function Load-EnvFile {
    param([string]$Path)

    $cfg = @{}
    if (-not (Test-Path -LiteralPath $Path)) {
        return $cfg
    }

    Get-Content -LiteralPath $Path -Encoding UTF8 | ForEach-Object {
        $line = $_.Trim()
        if ($line -eq "" -or $line.StartsWith("#")) { return }

        $parts = $line.Split("=", 2)
        if ($parts.Count -eq 2) {
            $cfg[$parts[0].Trim()] = $parts[1].Trim()
        }
    }

    return $cfg
}

function Assert-FileExists {
    param(
        [string]$Path,
        [string]$Label
    )

    if (-not (Test-Path -LiteralPath $Path)) {
        throw "$Label not found: $Path"
    }
}

function Assert-NativeSuccess {
    param(
        [int]$ExitCode,
        [string]$Context
    )

    if ($ExitCode -ne 0) {
        throw "$Context failed with exit code $ExitCode"
    }
}

function Write-Utf8BomFile {
    param(
        [string]$Path,
        [string]$Content
    )

    $utf8Bom = New-Object System.Text.UTF8Encoding $true
    [System.IO.File]::WriteAllText($Path, $Content, $utf8Bom)
}

Write-Host "==================================================" 
Write-Host "Mainline Production V1 - Angle-Driven" 
Write-Host "==================================================" 
Write-Host ""

$root = Split-Path $PSScriptRoot -Parent
$automationDir = $PSScriptRoot

$envPath1 = Join-Path $root ".env"
$envPath2 = Join-Path $root ".env.txt"
if (Test-Path -LiteralPath $envPath1) {
    $cfg = Load-EnvFile $envPath1
} elseif (Test-Path -LiteralPath $envPath2) {
    $cfg = Load-EnvFile $envPath2
} else {
    throw "No .env or .env.txt found"
}

$apiKey = $cfg["IMAGE_API_KEY"]
$baseUrl = $cfg["IMAGE_API_BASE_URL"]
$model = $cfg["IMAGE_MODEL"]
$size = $cfg["IMAGE_SIZE"]

if (-not $apiKey) { throw "Missing IMAGE_API_KEY" }
if (-not $baseUrl) { throw "Missing IMAGE_API_BASE_URL" }
if (-not $model) { throw "Missing IMAGE_MODEL" }

$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) { throw "Node.js not found" }

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$runOutputDir = Join-Path $root "assets\final-post-images\$timestamp"
if (-not (Test-Path -LiteralPath $runOutputDir)) {
    New-Item -ItemType Directory -Path $runOutputDir -Force | Out-Null
}

# ===== Step 1: Parse Benchmark Post =====
Write-Host "===== Step 1: Parsing Benchmark Post =====" -ForegroundColor Cyan

$benchmarkScript = Join-Path $automationDir "parse_benchmark_post.ps1"
$benchmarkResult = & $benchmarkScript

$sourceImageCount = $benchmarkResult.source_post_image_count
$targetImageCount = $benchmarkResult.images.Count

Write-Host "source_post_image_count: $sourceImageCount"
Write-Host "target_image_count: $targetImageCount"
Write-Host ""

# ===== Step 2: Build Mainline Content =====
Write-Host "===== Step 2: Building Angle-Driven Content =====" -ForegroundColor Cyan

$contentFile = Join-Path $runOutputDir "generated_content.json"
$contentArgs = @((Join-Path $automationDir "build_mainline_content.js"))
if (-not [string]::IsNullOrWhiteSpace($Keyword)) {
    $contentArgs += @("--keyword", $Keyword)
}
if (-not [string]::IsNullOrWhiteSpace($NormalizedInput)) {
    $contentArgs += @("--input", $NormalizedInput)
}
$contentArgs += @("--output", $contentFile)

& $nodeExe @contentArgs
Assert-NativeSuccess -ExitCode $LASTEXITCODE -Context "build_mainline_content.js"
Assert-FileExists -Path $contentFile -Label "Generated content file"

$contentData = Get-Content -LiteralPath $contentFile -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Host "normalized source: $($contentData.normalized_source_file)" -ForegroundColor Green
Write-Host "raw pain point: $($contentData.raw_pain_point)" -ForegroundColor Green
Write-Host "title: $($contentData.title)"
Write-Host "hook: $($contentData.hook)"
Write-Host "quality: $($contentData.quality_check.overall)"
Write-Host ""

if ($contentData.quality_check.overall -ne "PASS") {
    throw "Generated content did not pass quality check"
}

# ===== Step 3: Content Deduplication =====
Write-Host "===== Step 3: Content Deduplication =====" -ForegroundColor Cyan

$dedupeScript = Join-Path $automationDir "content_deduplication.ps1"
$dedupeResult = & $dedupeScript -InputTitle $contentData.title -InputFirstSentence $contentData.hook

$finalTitle = $dedupeResult.deduped_title
$finalHook = $dedupeResult.deduped_first_sentence
$finalBody = $contentData.body

Write-Host "dedup_triggered: $($dedupeResult.dedup_triggered)"
Write-Host "final title: $finalTitle"
Write-Host "final hook: $finalHook"
Write-Host ""

# ===== Step 4: Generate Cover Image =====
Write-Host "===== Step 4: Generating Cover Image =====" -ForegroundColor Cyan

$coverPrompt = $contentData.cover_prompt
if ([string]::IsNullOrWhiteSpace($coverPrompt)) {
    throw "Cover prompt is empty"
}

$url = "$baseUrl/images/generations"
$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type"  = "application/json"
}

$bodyObj = @{
    model  = $model
    prompt = $coverPrompt
    size   = $size
    n      = 1
}

$bodyJson = $bodyObj | ConvertTo-Json -Depth 5
Write-Host "Submitting cover generation request..."

$resp = Invoke-RestMethod -Method POST -Uri $url -Headers $headers -Body $bodyJson
if (-not $resp.data -or -not $resp.data[0].task_id) {
    throw "No task_id returned"
}

$taskId = $resp.data[0].task_id
$statusUrl = $baseUrl + "/tasks/" + $taskId + "?language=en"
$imageUrl = $null

Write-Host "Task ID: $taskId"
Write-Host "Waiting 8 seconds..."
Start-Sleep -Seconds 8

for ($i = 1; $i -le 60; $i++) {
    $statusResp = Invoke-RestMethod -Method GET -Uri $statusUrl -Headers @{ "Authorization" = "Bearer $apiKey" }
    $status = $statusResp.data.status
    Write-Host "Polling $i/60: status=$status"

    if ($status -eq "completed") {
        if ($statusResp.data.result.images -and $statusResp.data.result.images[0].url -and $statusResp.data.result.images[0].url[0]) {
            $imageUrl = $statusResp.data.result.images[0].url[0]
            break
        }
    }

    Start-Sleep -Seconds 5
}

if (-not $imageUrl) {
    throw "Timed out waiting for cover image"
}

$coverFile = Join-Path $runOutputDir "cover.png"
Invoke-WebRequest -Uri $imageUrl -OutFile $coverFile
Assert-FileExists -Path $coverFile -Label "Cover image"
Write-Host "Cover saved to: $coverFile" -ForegroundColor Green
Write-Host ""

# ===== Step 5: Render Info Cards =====
Write-Host "===== Step 5: Rendering Info Cards =====" -ForegroundColor Cyan

$card01Content = [string]$contentData.card_01_markdown
$card02Content = [string]$contentData.card_02_markdown
if ([string]::IsNullOrWhiteSpace($card01Content) -or [string]::IsNullOrWhiteSpace($card02Content)) {
    throw "Card markdown content is empty"
}

$card01MdFile = Join-Path $runOutputDir "card_01.md"
$card02MdFile = Join-Path $runOutputDir "card_02.md"
Write-Utf8BomFile -Path $card01MdFile -Content $card01Content
Write-Utf8BomFile -Path $card02MdFile -Content $card02Content

$card01PngFile = Join-Path $runOutputDir "card_01.png"
$card02PngFile = Join-Path $runOutputDir "card_02.png"

& $nodeExe (Join-Path $automationDir "render_cards_to_png.js") $card01MdFile $card01PngFile
Assert-NativeSuccess -ExitCode $LASTEXITCODE -Context "Render card_01.png"
Assert-FileExists -Path $card01PngFile -Label "Card 01 PNG"

& $nodeExe (Join-Path $automationDir "render_cards_to_png.js") $card02MdFile $card02PngFile
Assert-NativeSuccess -ExitCode $LASTEXITCODE -Context "Render card_02.png"
Assert-FileExists -Path $card02PngFile -Label "Card 02 PNG"

Write-Host "Card PNGs rendered" -ForegroundColor Green
Write-Host ""

# ===== Step 6: Validate Final Images =====
Write-Host "===== Step 6: Validating Final Images =====" -ForegroundColor Cyan

$finalImages = @()
foreach ($imagePath in @($coverFile, $card01PngFile, $card02PngFile)) {
    Assert-FileExists -Path $imagePath -Label "Final image"
    $finalImages += $imagePath
}

if ($finalImages.Count -ne 3) {
    throw "Final images count is $($finalImages.Count), expected 3"
}

Write-Host "Final images array: $($finalImages.Count)"
Write-Host ""

# ===== Step 7: Prepare Final Post Data =====
Write-Host "===== Step 7: Preparing Final Post Data =====" -ForegroundColor Cyan

$finalPostData = @{
    title = $finalTitle
    content_first_sentence = $finalHook
    content_body = $finalBody
    images = $finalImages
    image_count = $finalImages.Count
    source_image_count = $sourceImageCount
    target_image_count = $targetImageCount
    normalized_source_file = $contentData.normalized_source_file
    raw_pain_point = $contentData.raw_pain_point
    selected_angle = $contentData.selected_angle
    human_angle = $contentData.human_angle
    quality_check = $contentData.quality_check
    cover_prompt = $coverPrompt
    card_01_markdown = $card01Content
    card_02_markdown = $card02Content
    card_01_markdown_file = $card01MdFile
    card_02_markdown_file = $card02MdFile
    title_dedup_triggered = $dedupeResult.title_dedup_triggered
    first_sentence_dedup_triggered = $dedupeResult.first_sentence_dedup_triggered
    title_variation_used = $dedupeResult.title_variation_used
    first_sentence_variation_used = $dedupeResult.first_sentence_variation_used
    dedup_triggered = $dedupeResult.dedup_triggered
}

$finalDataFile = Join-Path $runOutputDir "post_data.json"
$finalPostData | ConvertTo-Json -Depth 10 | Out-File -FilePath $finalDataFile -Encoding UTF8
Assert-FileExists -Path $finalDataFile -Label "Final post data"

Write-Host "Final Post Data:"
Write-Host "  Title: $($finalPostData.title)"
Write-Host "  First sentence: $($finalPostData.content_first_sentence)"
Write-Host "  Images count: $($finalPostData.image_count)"
Write-Host ""

Write-Host "==================================================" 
Write-Host "Complete!" -ForegroundColor Green
Write-Host "==================================================" 
Write-Host ""
Write-Host "OUTPUT FILES:"
Write-Host "  Generated Content: $contentFile"
Write-Host "  Cover: $coverFile"
Write-Host "  Card 01: $card01PngFile"
Write-Host "  Card 02: $card02PngFile"
Write-Host "  Post Data: $finalDataFile"
Write-Host ""
Write-Host "STATUS: Ready for MCP publish (NOT actually published)" -ForegroundColor Yellow
Write-Host "=================================================="
