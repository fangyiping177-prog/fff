# Mainline Enhanced Script v2

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$ErrorActionPreference = "Stop"

Write-Host "=================================================="
Write-Host "Mainline Enhanced v2 - Starting"
Write-Host "=================================================="
Write-Host ""

function Load-EnvFile {
    param([string]$Path)
    $cfg = @{}
    if (-not (Test-Path $Path)) { return $cfg }
    Get-Content $Path -Encoding UTF8 | ForEach-Object {
        $line = $_.Trim()
        if ($line -eq "" -or $line.StartsWith("#")) { return }
        $parts = $line.Split("=", 2)
        if ($parts.Count -eq 2) {
            $cfg[$parts[0].Trim()] = $parts[1].Trim()
        }
    }
    return $cfg
}

$root = Split-Path $PSScriptRoot -Parent

# Load config
$envPath1 = Join-Path $root ".env"
$envPath2 = Join-Path $root ".env.txt"
if (Test-Path $envPath1) {
    $cfg = Load-EnvFile $envPath1
} elseif (Test-Path $envPath2) {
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

# Load test input for dedup
$testInputPath = Join-Path $PSScriptRoot "dedup_test_input.json"
if (Test-Path $testInputPath) {
    $testInput = Get-Content $testInputPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $testTitle = $testInput.test_title
    $testFirstSentence = $testInput.test_first_sentence
}
Write-Host "Test input loaded for dedup check" -ForegroundColor Yellow
Write-Host "  title: $testTitle"
Write-Host "  first_sentence: $testFirstSentence"
Write-Host ""

# ===== Step 1: Parse Benchmark Post =====
Write-Host "===== Step 1: Parsing Benchmark Post =====" -ForegroundColor Cyan

$benchmarkScript = Join-Path $PSScriptRoot "parse_benchmark_post.ps1"
$benchmarkResult = & $benchmarkScript

$sourceImageCount = $benchmarkResult.source_post_image_count
$targetImageCount = $benchmarkResult.images.Count

Write-Host "source_post_image_count: $sourceImageCount"
Write-Host "target_image_count: $targetImageCount"
Write-Host ""

# ===== Step 2: Content Deduplication (Chinese) =====
Write-Host "===== Step 2: Content Deduplication (Chinese) =====" -ForegroundColor Cyan

$dedupeScript = Join-Path $PSScriptRoot "content_deduplication.ps1"
$dedupeResult = & $dedupeScript -InputTitle $testTitle -InputFirstSentence $testFirstSentence

$dedupedTitle = $dedupeResult.deduped_title
$dedupedFirstSentence = $dedupeResult.deduped_first_sentence
$dedupTriggered = $dedupeResult.dedup_triggered
$titleTriggered = $dedupeResult.title_dedup_triggered
$firstSentenceTriggered = $dedupeResult.first_sentence_dedup_triggered

Write-Host "dedup_triggered: $dedupTriggered"
Write-Host "  title_dedup_triggered: $titleTriggered"
Write-Host "  first_sentence_dedup_triggered: $firstSentenceTriggered"
Write-Host ""

# ===== Step 3: Generate Cover Image =====
Write-Host "===== Step 3: Generating Cover Image =====" -ForegroundColor Cyan

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$runOutputDir = Join-Path $root "assets\final-post-images\$timestamp"
if (-not (Test-Path $runOutputDir)) {
    New-Item -ItemType Directory -Path $runOutputDir -Force | Out-Null
}

$url = "$baseUrl/images/generations"
$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type"  = "application/json"
}

$coverPrompt = "Casual iPhone snapshot of a young Asian woman in her apartment bathroom on a busy morning, wearing oversized home T-shirt, messy loose hair, natural sleepy expression, slightly tired looking, real skin texture with tiny imperfections, uneven bathroom lighting mixed with soft window daylight, lived-in sink with skincare bottles and daily clutter, quick spontaneous photo, imperfect off-center framing, slight phone camera grain, authentic everyday Xiaohongshu lifestyle feel, not commercial, not poster-like, not studio-like, not over-retouched, vertical 2:3 composition"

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
Write-Host "Task ID: $taskId"

$statusUrl = $baseUrl + "/tasks/" + $taskId + "?language=en"
$imageUrl = $null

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
    throw "Timed out"
}

$coverFile = Join-Path $runOutputDir "cover.png"
Invoke-WebRequest -Uri $imageUrl -OutFile $coverFile
Write-Host "Cover saved to: $coverFile" -ForegroundColor Green
Write-Host ""

# ===== Step 4: Create and Render Info Cards =====
Write-Host "===== Step 4: Creating and Rendering Info Cards =====" -ForegroundColor Cyan

$card01Content = "Pain Points
- Oily T-zone within 2 hours
- Foundation slides off
- Pores more visible
The Real Problem"
$card02Content = "4 Steps
Step 1: Minimal Primer
Step 2: Zone Application
Step 3: Baking
Step 4: Touch-up"

$card01MdFile = Join-Path $runOutputDir "card_01.md"
$card02MdFile = Join-Path $runOutputDir "card_02.md"
$card01Content | Out-File -FilePath $card01MdFile -Encoding UTF8
$card02Content | Out-File -FilePath $card02MdFile -Encoding UTF8

$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) { throw "Node.js not found" }

$card01TempMd = Join-Path $runOutputDir "card_01_temp.md"
$card02TempMd = Join-Path $runOutputDir "card_02_temp.md"
$utf8Bom = New-Object System.Text.UTF8Encoding $true
[System.IO.File]::WriteAllText($card01TempMd, $card01Content, $utf8Bom)
[System.IO.File]::WriteAllText($card02TempMd, $card02Content, $utf8Bom)

$card01PngFile = Join-Path $runOutputDir "card_01.png"
$card02PngFile = Join-Path $runOutputDir "card_02.png"

Write-Host "Rendering cards to PNG..." -ForegroundColor Green
& $nodeExe (Join-Path $PSScriptRoot "render_cards_to_png.js") $card01TempMd $card01PngFile
& $nodeExe (Join-Path $PSScriptRoot "render_cards_to_png.js") $card02TempMd $card02PngFile

Remove-Item $card01TempMd, $card02TempMd -ErrorAction SilentlyContinue

Write-Host "Card PNGs rendered" -ForegroundColor Green
Write-Host ""

# ===== Step 5: Final Images Array =====
Write-Host "===== Step 5: Compiling Final Images Array =====" -ForegroundColor Cyan

$finalImages = @($coverFile, $card01PngFile, $card02PngFile)

Write-Host "Final images array: $($finalImages.Count)"
Write-Host ""

# ===== Step 6: Prepare Final Post Data =====
Write-Host "===== Step 6: Preparing Final Post Data =====" -ForegroundColor Cyan

$finalPostData = @{
    title = $dedupedTitle
    content_first_sentence = $dedupedFirstSentence
    images = $finalImages
    image_count = $finalImages.Count
    source_image_count = $sourceImageCount
    target_image_count = $targetImageCount
    original_title = $testTitle
    original_first_sentence = $testFirstSentence
    title_dedup_triggered = $titleTriggered
    first_sentence_dedup_triggered = $firstSentenceTriggered
    dedup_triggered = $dedupTriggered
}

$finalDataFile = Join-Path $runOutputDir "post_data.json"
$finalPostData | ConvertTo-Json -Depth 10 | Out-File -FilePath $finalDataFile -Encoding UTF8

Write-Host "Final Post Data:"
Write-Host "  Title: $($finalPostData.title)"
Write-Host "  First sentence: $($finalPostData.content_first_sentence)"
Write-Host "  Images count: $($finalPostData.image_count)"
Write-Host "  Original title: $($finalPostData.original_title)"
Write-Host "  Original first sentence: $($finalPostData.original_first_sentence)"
Write-Host "  Title dedup triggered: $($finalPostData.title_dedup_triggered)"
Write-Host "  First sentence dedup triggered: $($finalPostData.first_sentence_dedup_triggered)"
Write-Host ""

# ===== Summary =====
Write-Host "=================================================="
Write-Host "Complete!" -ForegroundColor Green
Write-Host "=================================================="
Write-Host ""
Write-Host "OUTPUT FILES:"
Write-Host "  Cover: $coverFile"
Write-Host "  Card 01: $card01PngFile"
Write-Host "  Card 02: $card02PngFile"
Write-Host "  Post Data: $finalDataFile"
Write-Host ""
Write-Host "STATUS: Ready for MCP publish (NOT actually published)" -ForegroundColor Yellow
Write-Host "=================================================="