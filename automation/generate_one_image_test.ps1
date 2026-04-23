param(
    [string]$Theme = "test"
)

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

if (-not (Test-Path $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

$prompt = "A raw realistic smartphone mirror photo of a young Asian woman at home during a busy weekday morning, ordinary apartment bathroom, casual oversized home T-shirt, slightly slouched non-model posture, natural sleepy expression, loose messy hair, subtle under-eye darkness, realistic skin texture and small imperfections, uneven lighting from bathroom lamp and weak daylight, slightly cramped space, lived-in sink counter with skincare bottles, toothbrush cup, tissue, comb and random daily clutter, quick spontaneous snapshot, imperfect off-center framing, slight phone lens distortion, mild grain, authentic messy real-life atmosphere, looks like a real personal Xiaohongshu post instead of a generated image, not commercial, not studio, not polished, not poster-like, not beauty campaign, not glossy, not clean luxury aesthetic, not influencer glam shot, avoid polished beauty photography, avoid studio portrait feeling, avoid luxury bathroom styling, avoid perfect symmetry, avoid flawless skin, avoid cinematic color grading, avoid overdesigned composition, avoid influencer-style glamour"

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
Write-Host "APIMart One Image Test"
Write-Host "=================================================="
Write-Host "Request URL: $url"
Write-Host "Model: $model"
Write-Host "Size: $size"
Write-Host "Output Dir: $outDir"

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

# Wait 8 seconds before first poll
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

$outFile = Join-Path $outDir "test_cover_h3.png"
Invoke-WebRequest -Uri $imageUrl -OutFile $outFile

Write-Host "Saved to: $outFile"
