# APIMart Image Generation Script (PowerShell)

param(
    [string]$Theme = "夏天油皮底妆"
)

# ===== Configuration =====
$ErrorActionPreference = "Stop"

# Read environment file
$EnvFile = "$PSScriptRoot\..\.env"
$EnvFileAlt = "$PSScriptRoot\..\.env.txt"

if (Test-Path $EnvFile) {
    Write-Host "Reading config: $EnvFile" -ForegroundColor Gray
    $envContent = Get-Content $EnvFile -Raw
} elseif (Test-Path $EnvFileAlt) {
    Write-Host "Reading config: $EnvFileAlt" -ForegroundColor Gray
    $envContent = Get-Content $EnvFileAlt -Raw
} else {
    Write-Error "Cannot find .env file"
    exit 1
}

# Parse environment variables
$envContent -split "`n" | ForEach-Object {
    if ($_ -match '^([^=]+)=(.*)$') {
        $name = $matches[1].Trim()
        $value = $matches[2].Trim()
        Set-Item -Path "env:$name" -Value $value -ErrorAction SilentlyContinue
    }
}

# Configuration variables
$API_KEY = $env:IMAGE_API_KEY
$API_BASE_URL = $env:IMAGE_API_BASE_URL
if (-not $API_BASE_URL) { $API_BASE_URL = "https://api.apimart.ai/v1" }
$MODEL = $env:IMAGE_MODEL
if (-not $MODEL) { $MODEL = "gpt-4o-image" }
$OUTPUT_DIR = $env:IMAGE_OUTPUT_DIR
if (-not $OUTPUT_DIR) { $OUTPUT_DIR = "$PSScriptRoot\..\assets\generated-images" }
$SIZE = $env:IMAGE_SIZE
if (-not $SIZE) { $SIZE = "1024x1024" }
$COUNT = [int]($env:IMAGE_COUNT)
if (-not $COUNT) { $COUNT = 1 }

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "APIMart Image Generation Tool (PowerShell)" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "Theme: $Theme" -ForegroundColor White
Write-Host "API: $API_BASE_URL" -ForegroundColor White
Write-Host "Model: $MODEL" -ForegroundColor White
Write-Host "Output Dir: $OUTPUT_DIR" -ForegroundColor White
Write-Host ""

if (-not $API_KEY) {
    Write-Error "Please set IMAGE_API_KEY in .env file"
    exit 1
}

# Ensure output directory exists
if (-not (Test-Path $OUTPUT_DIR)) {
    New-Item -ItemType Directory -Path $OUTPUT_DIR -Force | Out-Null
}

# Read prompt file
$PromptFile = "$PSScriptRoot\..\assets\image-prompts\$Theme-AI出图提示词.md"
if (-not (Test-Path $PromptFile)) {
    Write-Error "Cannot find prompt file: $PromptFile"
    exit 1
}

$promptContent = Get-Content $PromptFile -Raw

# Extract prompts function
function Extract-Prompt {
    param([string]$Content, [string]$SectionName)

    # Match code block after "Full Prompt Example"
    if ($Content -match '(?s)Full Prompt Example[\s\S]*?```[^`n]*\n([\s\S]*?)```') {
        $prompt = $matches[1].Trim()
        $prompt = $prompt -replace '^\s*-', ''
        $prompt = $prompt -replace '\s*--ar.*$', ''
        $prompt = $prompt -replace '\s*--v.*$', ''
        return $prompt
    }
    # Fallback: try to extract from prompt code block
    if ($Content -match '(?s)```prompt\n([\s\S]*?)```') {
        $prompt = $matches[1].Trim()
        return $prompt
    }
    return $null
}

# Extract 3 prompts
$coverPrompt = Extract-Prompt $promptContent "cover"
$methodPrompt = Extract-Prompt $promptContent "method"
$resultPrompt = Extract-Prompt $promptContent "result"

Write-Host "Extracted prompts count: $(@($coverPrompt, $methodPrompt, $resultPrompt) | Where-Object { $_ -ne $null }).Count" -ForegroundColor Green

# ===== Submit Image Generation Task =====
function Invoke-ImageGeneration {
    param(
        [string]$Prompt,
        [string]$ImageName
    )

    Write-Host ""
    Write-Host "===== Generating $ImageName =====" -ForegroundColor Yellow

    $headers = @{
        "Authorization" = "Bearer $API_KEY"
        "Content-Type" = "application/json"
    }

    # Build request body
    $body = @{
        "model" = $MODEL
        "prompt" = $Prompt
        "n" = $COUNT
        "size" = $SIZE
    } | ConvertTo-Json -Depth 5

    # Submit task
    $url = "$API_BASE_URL/images/generations"
    Write-Host "====== Submit Task ======" -ForegroundColor Yellow
    Write-Host "Request URL: $url" -ForegroundColor Gray
    Write-Host "Request Body: $body" -ForegroundColor Gray

    # Send POST request (only once)
    $webResponse = Invoke-WebRequest -Uri $url -Method POST -Headers $headers -Body $body -ContentType "application/json"
    $contentType = $webResponse.Headers['Content-Type']
    $content = $webResponse.Content
    Write-Host "Response Content-Type: $contentType" -ForegroundColor Gray

    # Check if HTML is returned
    if ($contentType -match 'text/html' -or $content -match '<!doctype html>') {
        Write-Host "ERROR: Submit task returned HTML instead of JSON" -ForegroundColor Red
        Write-Host "Response first 500 chars: $($content.Substring(0, [Math]::Min(500, $content.Length)))" -ForegroundColor Red
        Write-Host "Stop execution" -ForegroundColor Red
        throw "Submit task returned HTML, stop execution"
    }

    # Parse JSON
    try {
        $response = $content | ConvertFrom-Json
    } catch {
        Write-Host "ERROR: JSON parse failed: $_" -ForegroundColor Red
        Write-Host "Response first 500 chars: $($content.Substring(0, [Math]::Min(500, $content.Length)))" -ForegroundColor Red
        throw "JSON parse failed: $_"
    }

    # Print response
    $responseJson = $response | ConvertTo-Json -Compress
    if ($responseJson.Length -gt 1000) {
        $responseJson = $responseJson.Substring(0, 1000)
    }
    Write-Host "Response (first 1000 chars): $responseJson" -ForegroundColor Gray

    # Validate response structure
    if (-not $response) {
        throw "Response is empty"
    }

    # Check code field
    if ($response.PSObject.Properties.Name -contains "code" -and $response.code -ne 200) {
        throw "API returned error: code=$($response.code)"
    }

    # Check data field
    if (-not ($response.PSObject.Properties.Name -contains "data")) {
        throw "Response missing data field"
    }

    if (-not $response.data) {
        throw "data field is empty"
    }

    if (-not ($response.data[0].PSObject.Properties.Name -contains "task_id")) {
        throw "response.data[0] missing task_id field"
    }

    # Extract task_id
    $taskId = $response.data[0].task_id

    if (-not $taskId) {
        # Maybe sync return, check url field
        $imageUrl = $response.data[0].url
        if ($imageUrl) {
            Write-Host "Sync return image URL: $imageUrl" -ForegroundColor Green
            return $imageUrl
        }
        Write-Host "ERROR: Cannot extract task_id or url from response" -ForegroundColor Red
        Write-Host "Response full structure: $($response | ConvertTo-Json -Compress)" -ForegroundColor Red
        throw "Cannot extract task_id or url from response"
    }

    # Validate task_id is string
    if ($taskId -isnot [string]) {
        throw "task_id is not string: $($taskId.GetType().Name)"
    }

    # Validate task_id format (should be task_xxx)
    if ($taskId -notmatch '^task_') {
        Write-Host "ERROR: task_id format incorrect: $taskId" -ForegroundColor Red
        throw "task_id format incorrect: $taskId"
    }

    Write-Host "Task ID: $taskId" -ForegroundColor Green

    # Poll task status
    return (Poll-TaskStatus -TaskId $taskId)
}

# ===== Poll Task Status =====
function Poll-TaskStatus {
    param([string]$TaskId)

    Write-Host "Start polling task status..." -ForegroundColor Cyan

    $maxRetries = 60
    $pollInterval = 3

    for ($i = 1; $i -le $maxRetries; $i++) {
        $pollUrl = $API_BASE_URL + "/tasks/" + $TaskId + "?language=en"
        Write-Host "Poll $i/$maxRetries : $pollUrl" -ForegroundColor Gray

        try {
            $headers = @{
                "Authorization" = "Bearer $API_KEY"
            }

            $statusResponse = Invoke-RestMethod -Uri $pollUrl -Method GET -Headers $headers

            $status = $statusResponse.data.status
            $progress = $statusResponse.data.progress

            Write-Host "Status: $status, Progress: $progress%" -ForegroundColor Cyan

            if ($status -eq "completed") {
                Write-Host "Image generation completed!" -ForegroundColor Green

                # Extract image URL
                $imageUrl = $statusResponse.data.result.images[0].url[0]
                Write-Host "Image URL: $imageUrl" -ForegroundColor Green

                return $imageUrl
            } elseif ($status -eq "failed") {
                throw "Image generation failed: $($statusResponse.data.error)"
            }

            Start-Sleep -Seconds $pollInterval

        } catch {
            Write-Host "Poll error: $_" -ForegroundColor Red
            Start-Sleep -Seconds $pollInterval
        }
    }

    throw "Image generation timeout"
}

# ===== Download Image =====
function Save-Image {
    param(
        [string]$ImageUrl,
        [string]$SavePath
    )

    Write-Host "Download image to: $SavePath" -ForegroundColor Cyan

    try {
        Invoke-WebRequest -Uri $ImageUrl -OutFile $SavePath -UseBasicParsing
        Write-Host "Image saved" -ForegroundColor Green
    } catch {
        Write-Error "Download failed: $_"
        throw
    }
}

# ===== Main Process =====
$dateStr = Get-Date -Format "yyyyMMdd"
$successCount = 0

# 1. Cover image
if ($coverPrompt) {
    try {
        $imageUrl = Invoke-ImageGeneration -Prompt $coverPrompt -ImageName "Cover"
        $savePath = Join-Path $OUTPUT_DIR "${dateStr}_01_cover.png"
        Save-Image -ImageUrl $imageUrl -SavePath $savePath
        $successCount++
    } catch {
        Write-Warning "Cover image generation failed: $_"
    }
}

# 2. Method image
if ($methodPrompt) {
    try {
        $imageUrl = Invoke-ImageGeneration -Prompt $methodPrompt -ImageName "Method"
        $savePath = Join-Path $OUTPUT_DIR "${dateStr}_02_method.png"
        Save-Image -ImageUrl $imageUrl -SavePath $savePath
        $successCount++
    } catch {
        Write-Warning "Method image generation failed: $_"
    }
}

# 3. Result image
if ($resultPrompt) {
    try {
        $imageUrl = Invoke-ImageGeneration -Prompt $resultPrompt -ImageName "Result"
        $savePath = Join-Path $OUTPUT_DIR "${dateStr}_03_result.png"
        Save-Image -ImageUrl $imageUrl -SavePath $savePath
        $successCount++
    } catch {
        Write-Warning "Result image generation failed: $_"
    }
}

# ===== Complete =====
Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "Done! Generated $successCount images" -ForegroundColor Green
Write-Host "Image save directory: $OUTPUT_DIR" -ForegroundColor White

# List generated files
Get-ChildItem $OUTPUT_DIR -Filter "${dateStr}*.png" | ForEach-Object {
    Write-Host "   - $($_.Name)" -ForegroundColor Gray
}
Write-Host "==================================================" -ForegroundColor Cyan