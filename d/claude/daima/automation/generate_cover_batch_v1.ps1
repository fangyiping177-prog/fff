# Batch Cover Image Generation Script v1
# Generates 4 cover images at once using the finalized prompt

param(
    [string]$PromptFile = "$PSScriptRoot\..\prompts\final_real_cover_prompt_v1.txt",
    [int]$Count = 4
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

# Read prompt from file
if (-not (Test-Path $PromptFile)) {
    throw "Prompt file not found: $PromptFile"
}
$prompt = Get-Content $PromptFile -Raw
$prompt = $prompt.Trim()

Write-Host "=================================================="
Write-Host "Batch Cover Generation v1"
Write-Host "=================================================="
Write-Host "Prompt file: $PromptFile"
Write-Host "Count: $Count"
Write-Host "Output Dir: $outDir"
Write-Host ""

$url = "$baseUrl/images/generations"
$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type"  = "application/json"
}

$generatedFiles = @()
$dateStr = Get-Date -Format "yyyyMMdd_HHmmss"

for ($imgNum = 1; $imgNum -le $Count; $imgNum++) {
    Write-Host ""
    Write-Host "===== Generating image $imgNum/$Count =====" -ForegroundColor Cyan

    $bodyObj = @{
        model  = $model
        prompt = $prompt
        size   = $size
        n      = 1
    }

    $bodyJson = $bodyObj | ConvertTo-Json -Depth 5

    $resp = Invoke-RestMethod -Method POST -Uri $url -Headers $headers -Body $bodyJson
    $respJson = $resp | ConvertTo-Json -Depth 10
    Write-Host "Submit Response: $respJson"

    if (-not $resp.data -or -not $resp.data[0].task_id) {
        Write-Warning "No task_id returned for image $imgNum, skipping..."
        continue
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
                    Write-Warning "Task ID invalid after 10 retries for image $imgNum, skipping..."
                    break
                }
                Write-Host "Task not ready yet, retrying... (invalid count: $invalidCount/10)"
                Start-Sleep -Seconds 5
            } else {
                Write-Warning "Error for image $imgNum: $_"
                break
            }
        }
    }

    if (-not $imageUrl) {
        Write-Warning "Failed to get image URL for image $imgNum"
        continue
    }

    Write-Host "Image URL: $imageUrl"

    # Generate filename
    $outFileName = "cover_v1_" + $imgNum.ToString("00") + ".png"
    $outFile = Join-Path $outDir $outFileName
    Invoke-WebRequest -Uri $imageUrl -OutFile $outFile

    Write-Host "Saved to: $outFile" -ForegroundColor Green
    $generatedFiles += $outFileName
}

# Generate log file
$logFile = Join-Path $outDir "cover_v1_run_log.txt"
$logContent = @"
Batch Cover Generation Log
===========================
Date: $dateStr
Prompt file: $PromptFile
Images generated: $($generatedFiles.Count)

Prompt used:
$prompt

Generated files:
$($generatedFiles -join "`n")

===========================
"@

$logContent | Out-File -FilePath $logFile -Encoding UTF8

Write-Host ""
Write-Host "=================================================="
Write-Host "Batch generation complete!" -ForegroundColor Green
Write-Host "Generated: $($generatedFiles.Count) images" -ForegroundColor Green
Write-Host "Log file: $logFile" -ForegroundColor White
Write-Host "=================================================="