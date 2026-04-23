param(
    [string]$BenchmarkDir = "$PSScriptRoot\..\assets\reference-images"
)

# Benchmark Post Parser Module
# Parses crawled Xiaohongshu posts and extracts structured data

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

# Load benchmark post data
$benchmarkDataFile = Join-Path $benchmarkDir "benchmark_post.json"
$imageDir = $benchmarkDir

if (-not (Test-Path $benchmarkDataFile)) {
    Write-Host "No benchmark data found, using default template"
    $benchmarkResult = @{
        source_post_image_count = 3
        images = @(
            @{
                index = 0
                role = "cover"
                description = "Cover image - realistic lifestyle photo"
            },
            @{
                index = 1
                role = "info_card_1"
                description = "Info card - pain points"
            },
            @{
                index = 2
                role = "info_card_2"
                description = "Info card - methods"
            }
        )
        opening_hook_style = "question"
        content_structure = "problem_solution"
        estimated_read_time = "1-2 minutes"
    }
} else {
    $benchmarkJson = Get-Content $benchmarkDataFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $benchmarkResult = @{
        source_post_image_count = $benchmarkJson.image_count
        images = @()
        opening_hook_style = $benchmarkJson.hook_style
        content_structure = $benchmarkJson.content_structure
    }

    # Parse each image role
    for ($i = 0; $i -lt $benchmarkJson.image_count; $i++) {
        $role = "auxiliary"
        if ($i -eq 0) { $role = "cover" }
        elseif ($i -eq 1) { $role = "info_card_1" }
        elseif ($i -eq 2) { $role = "info_card_2" }

        $benchmarkResult.images += @{
            index = $i
            role = $role
            description = "Image $i"
        }
    }
}

# Output as JSON
$outputFile = Join-Path $PSScriptRoot "benchmark_parse_result.json"
$benchmarkResult | ConvertTo-Json -Depth 10 | Out-File -FilePath $outputFile -Encoding UTF8

Write-Host "Benchmark Parse Result:"
Write-Host "  Source images: $($benchmarkResult.source_post_image_count)"
Write-Host "  Hook style: $($benchmarkResult.opening_hook_style)"
Write-Host "  Structure: $($benchmarkResult.content_structure)"
Write-Host "  Output: $outputFile"

return $benchmarkResult