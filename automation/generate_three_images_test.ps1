# Three Images Generation Script v2
# Generates: 1 cover (AI) + 2 info cards (markdown)
# Output: D:\claude\xhs-auto\assets\generated-images

$ErrorActionPreference = "Stop"

function Load-EnvFile {
    param([string]$Path)
    $cfg = @{}
    if (-not (Test-Path $Path)) { return $cfg }

    Get-Content $Path | ForEach-Object {
        $line = $_.Trim()
        if ($line -eq "" -or $line.StartsWith("#")) { return }
        $parts = $line.Split("=", 2)
        if ($parts.Count -eq 2) {
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            $cfg[$key] = $val
        }
    }
    return $cfg
}

$root = Split-Path $PSScriptRoot -Parent
$envPath1 = Join-Path $root ".env"
$envPath2 = Join-Path $root ".env.txt"

if (Test-Path $envPath1) {
    Write-Host "Reading config: $envPath1"
    $cfg = Load-EnvFile $envPath1
} elseif (Test-Path $envPath2) {
    Write-Host "Reading config: $envPath2"
    $cfg = Load-EnvFile $envPath2
} else {
    throw "No .env or .env.txt found"
}

$apiKey = $cfg["IMAGE_API_KEY"]
$baseUrl = $cfg["IMAGE_API_BASE_URL"]
$model = $cfg["IMAGE_MODEL"]
$outDir = $cfg["IMAGE_OUTPUT_DIR"]
$size = $cfg["IMAGE_SIZE"]

if (-not $apiKey) { throw "Missing IMAGE_API_KEY" }
if (-not $baseUrl) { throw "Missing IMAGE_API_BASE_URL" }
if (-not $model) { throw "Missing IMAGE_MODEL" }
if (-not $outDir) { throw "Missing IMAGE_OUTPUT_DIR" }
if (-not $size) { throw "Missing IMAGE_SIZE" }

# Output directory
if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

# Hardcoded English prompt - realistic iPhone snapshot style
$prompt = "Casual iPhone snapshot of a young Asian woman in her apartment bathroom on a busy morning, wearing oversized home T-shirt, messy loose hair, natural sleepy expression, slightly tired looking, real skin texture with tiny imperfections, uneven bathroom lighting mixed with soft window daylight, lived-in sink with skincare bottles and daily clutter, quick spontaneous photo, imperfect off-center framing, slight phone camera grain, authentic everyday Xiaohongshu lifestyle feel, not commercial, not poster-like, not studio-like, not over-retouched, slightly imperfect is okay, vertical 2:3 composition"

$url = "$baseUrl/images/generations"
$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type"  = "application/json"
}

$bodyObj = @{
    model  = $model
    prompt = $prompt
    size   = $size
    n      = 1
}

$bodyJson = $bodyObj | ConvertTo-Json -Depth 5

Write-Host "=================================================="
Write-Host "Three Images Generation v2"
Write-Host "=================================================="
Write-Host "1. Cover (AI generated)"
Write-Host "2. Card 01 (Info card - markdown)"
Write-Host "3. Card 02 (Info card - markdown)"
Write-Host "Output Dir: $outDir"
Write-Host ""

# ===== Step 1: Generate Cover Image =====
Write-Host "===== Step 1: Generating Cover Image =====" -ForegroundColor Cyan

$resp = Invoke-RestMethod -Method POST -Uri $url -Headers $headers -Body $bodyJson
$respJson = $resp | ConvertTo-Json -Depth 10
Write-Host "Submit Response: $respJson"

if (-not $resp.data -or -not $resp.data[0].task_id) {
    throw "No task_id returned"
}

$taskId = $resp.data[0].task_id
Write-Host "Task ID: $taskId"

$statusUrl = $baseUrl + "/tasks/" + $taskId + "?language=en"
$imageUrl = $null
$invalidCount = 0

Write-Host "Waiting 8 seconds before first poll..."
Start-Sleep -Seconds 8

for ($i = 1; $i -le 60; $i++) {
    try {
        $statusResp = Invoke-RestMethod -Method GET -Uri $statusUrl -Headers @{ "Authorization" = "Bearer $apiKey" }

        $status = $statusResp.data.status
        $progress = $statusResp.data.progress
        $invalidCount = 0

        Write-Host "Polling $i/60: status=$status progress=$progress"

        if ($status -eq "completed") {
            if ($statusResp.data.result.images -and $statusResp.data.result.images[0].url -and $statusResp.data.result.images[0].url[0]) {
                $imageUrl = $statusResp.data.result.images[0].url[0]
                break
            } else {
                throw "Task completed but no image URL found"
            }
        }

        if ($status -eq "failed") {
            $failJson = $statusResp | ConvertTo-Json -Depth 10
            throw "Task failed: $failJson"
        }

        Start-Sleep -Seconds 5

    } catch {
        $errMsg = $_.Exception.Message
        if ($errMsg -match "Invalid task ID") {
            $invalidCount++
            if ($invalidCount -ge 10) {
                throw "Task ID invalid after 10 retries: $errMsg"
            }
            Write-Host "Task not ready yet, retrying... (invalid count: $invalidCount/10)"
            Start-Sleep -Seconds 5
        } else {
            throw
        }
    }
}

if (-not $imageUrl) {
    throw "Timed out waiting for image URL"
}

Write-Host "Image URL: $imageUrl"

$coverFile = Join-Path $outDir "test_cover.png"
Invoke-WebRequest -Uri $imageUrl -OutFile $coverFile
Write-Host "Cover saved to: $coverFile" -ForegroundColor Green

# ===== Step 2: Create Card 01 (Pain Points) =====
Write-Host ""
Write-Host "===== Step 2: Creating Card 01 (Pain Points) =====" -ForegroundColor Cyan

$card01Content = @"
# Why Your Foundation Always Looks Bad?

## Oil Control Failure

- Oily T-zone within 2 hours after makeup
- Foundation slides off and looks shiny
- Pores become more visible as oil accumulates
- Skin looks darker by afternoon due to oxidation

## The Real Problem

Most people use too many products or wrong formulas.
The key is simpler is better for oily skin in summer.

---
Save this before you forget!
"@

$card01File = Join-Path $outDir "test_card_01.md"
$card01Content | Out-File -FilePath $card01File -Encoding UTF8
Write-Host "Card 01 saved to: $card01File" -ForegroundColor Green

# ===== Step 3: Create Card 02 (Method) =====
Write-Host ""
Write-Host "===== Step 3: Creating Card 02 (Method) =====" -ForegroundColor Cyan

$card02Content = @"
# 4 Steps to Perfect Summer Foundation

## Step 1: Minimal Primer
Just use one oil-control primer. Less is more.

## Step 2: Zone-Based Application
T-zone: thin layers, build up gradually
U-zone: one light pass only

## Step 3: Baking Technique
Press powder with puff, set for 2 minutes
This locks the foundation in place

## Step 4: Touch-Up Strategy
Use powder compact for touch-ups, not foundation
Dab gently on oily areas only

---
Try this and say goodbye to melting makeup!
"@

$card02File = Join-Path $outDir "test_card_02.md"
$card02Content | Out-File -FilePath $card02File -Encoding UTF8
Write-Host "Card 02 saved to: $card02File" -ForegroundColor Green

# ===== Summary =====
Write-Host ""
Write-Host "=================================================="
Write-Host "Three images generation complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Output files:" -ForegroundColor White
Write-Host "  Cover: $coverFile" -ForegroundColor White
Write-Host "  Card 01: $card01File" -ForegroundColor White
Write-Host "  Card 02: $card02File" -ForegroundColor White
Write-Host "=================================================="