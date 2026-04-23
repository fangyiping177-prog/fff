# Generate 3 covers and prepare posts for MCP publishing

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

function Load-EnvFile {
    param([string]$Path)
    $cfg = @{}
    if (Test-Path $Path) {
        Get-Content $Path -Encoding UTF8 | ForEach-Object {
            $line = $_.Trim()
            if ($line -ne "" -and -not $line.StartsWith("#")) {
                $parts = $line.Split("=", 2)
                if ($parts.Count -eq 2) {
                    $cfg[$parts[0].Trim()] = $parts[1].Trim()
                }
            }
        }
    }
    return $cfg
}

$root = Split-Path $PSScriptRoot -Parent
$cfg = Load-EnvFile (Join-Path $root ".env.txt")

$apiKey = $cfg["IMAGE_API_KEY"]
$baseUrl = $cfg["IMAGE_API_BASE_URL"]
$model = $cfg["IMAGE_MODEL"]
$size = $cfg["IMAGE_SIZE"]

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outputDir = Join-Path $root "assets\publish-$timestamp"
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null

$posts = @(
    @{ title = "Post 1"; first_sentence = "I used to think" },
    @{ title = "Post 2"; first_sentence = "It turns out" },
    @{ title = "Post 3"; first_sentence = "Until recently" }
)

$allPosts = @()

for ($i = 0; $i -lt 3; $i++) {
    Write-Host "Generating cover $i..."

    $curlCmd = "curl -s -X POST `"$baseUrl/images/generations`" -H `"Authorization: Bearer $apiKey`" -H `"Content-Type: application/json`" -d '{\`"model\`":\`"$model\`",\`"prompt\`":\`"iPhone photo woman\`",\`"size\`":\`"$size\`",\`"n\`":1}'"
    $resp = Invoke-Expression $curlCmd | ConvertFrom-Json

    if (-not $resp.data) {
        Write-Host "No response data"
        continue
    }

    $taskId = $resp.data[0].task_id
    Write-Host "Task: $taskId"

    Start-Sleep -Seconds 10

    $checkUrl = "$baseUrl/tasks/$taskId?language=en"
    $statusCmd = "curl -s `"$checkUrl`" -H `"Authorization: Bearer $apiKey`""

    $maxWait = 25
    $waited = 0
    $gotImage = $false

    while ($waited -lt $maxWait -and -not $gotImage) {
        $statusResp = Invoke-Expression $statusCmd | ConvertFrom-Json
        $currentStatus = $statusResp.data.status
        Write-Host "Status: $currentStatus"

        if ($currentStatus -eq "completed") {
            $imageUrl = $statusResp.data.result.images[0].url[0]
            $coverFile = Join-Path $outputDir "cover_$i.png"
            Invoke-WebRequest -Uri $imageUrl -OutFile $coverFile
            Write-Host "Saved: $coverFile"

            $post = @{
                title = $posts[$i].title
                content = "$($posts[$i].first_sentence), content here"
                images = @($coverFile)
            }
            $allPosts += $post
            $gotImage = $true
            Write-Host "Post $i ready"
        }

        if (-not $gotImage) {
            Start-Sleep -Seconds 5
            $waited += 5
        }
    }

    if (-not $gotImage) {
        Write-Host "Timeout for post $i"
    }
}

if ($allPosts.Count -gt 0) {
    $allPosts | ConvertTo-Json -Depth 10 | Out-File (Join-Path $outputDir "posts.json") -Encoding UTF8
    Write-Host "Done. Output: $outputDir"
    Write-Host "Posts generated: $($allPosts.Count)"
} else {
    Write-Host "No posts generated"
}