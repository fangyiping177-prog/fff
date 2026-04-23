param(
    [int]$RecentCount = 10,
    [string]$InputTitle = "",
    [string]$InputFirstSentence = ""
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "Stop"

function Get-JsonData {
    param([string]$Path)

    if (-not (Test-Path -LiteralPath $Path)) {
        return $null
    }

    return Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
}

function Get-HistoryList {
    param(
        [object]$Data,
        [string]$PropertyName,
        [int]$Count
    )

    if ($null -eq $Data) {
        return @()
    }

    $values = $Data.$PropertyName
    if ($null -eq $values) {
        return @()
    }

    return @($values | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Last $Count)
}

function Test-TitleSafe {
    param([string]$Text)

    if ([string]::IsNullOrWhiteSpace($Text)) { return $false }
    if ($Text.Length -lt 8 -or $Text.Length -gt 28) { return $false }
    if ($Text.StartsWith("真的不是")) { return $false }
    if ($Text.Contains("+") -or $Text.Contains("=") -or $Text.Contains("-")) { return $false }

    $blackList = @(
        "元凶", "真凶", "亲测", "90%", "99%",
        "一定要", "姐妹们", "家人们", "必看", "干货"
    )

    foreach ($word in $blackList) {
        if ($Text.Contains($word)) {
            return $false
        }
    }

    return $true
}

function Test-FirstSentenceSafe {
    param([string]$Text)

    if ([string]::IsNullOrWhiteSpace($Text)) { return $false }
    if ($Text.Length -lt 6 -or $Text.Length -gt 35) { return $false }

    $blackList = @(
        "说多了都是泪",
        "真的受够了",
        "想来问问",
        "你们都是怎么解决的",
        "你们也可以试试",
        "亲测",
        "评论区见"
    )

    foreach ($phrase in $blackList) {
        if ($Text.Contains($phrase)) {
            return $false
        }
    }

    if ($Text.Contains("想问") -or $Text.Contains("怎么解决")) {
        return $false
    }

    return $true
}

function Select-SafeVariation {
    param(
        [object[]]$Candidates,
        [scriptblock]$Validator
    )

    $candidateList = @($Candidates | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    if ($candidateList.Count -eq 0) {
        return $null
    }

    $randomized = @($candidateList | Sort-Object { Get-Random })
    foreach ($candidate in $randomized) {
        if (& $Validator $candidate) {
            return $candidate
        }
    }

    return $null
}

function Get-ComparePrefix {
    param(
        [string]$Left,
        [string]$Right,
        [int]$MaxLength = 12
    )

    $compareLen = [Math]::Min($MaxLength, [Math]::Min($Left.Length, $Right.Length))
    if ($compareLen -le 5) {
        return $null
    }

    return @{
        Left = $Left.Substring(0, $compareLen)
        Right = $Right.Substring(0, $compareLen)
        Length = $compareLen
    }
}

# 无参时只保留兼容性回退，生产主线应显式传值
if ($InputTitle -eq "" -and $InputFirstSentence -eq "") {
    $testPath = Join-Path $PSScriptRoot "dedup_test_input.json"
    $testData = Get-JsonData -Path $testPath
    if ($null -ne $testData) {
        $InputTitle = $testData.test_title
        $InputFirstSentence = $testData.test_first_sentence
    }
}

$titlesPath = Join-Path $PSScriptRoot "recent_titles.json"
$firstSentencePath = Join-Path $PSScriptRoot "recent_first_sentences.json"
$variationPath = Join-Path $PSScriptRoot "dedup_variations.json"

$titlesData = Get-JsonData -Path $titlesPath
$firstSentenceData = Get-JsonData -Path $firstSentencePath
$variations = Get-JsonData -Path $variationPath

$recentTitles = Get-HistoryList -Data $titlesData -PropertyName "recent_titles" -Count $RecentCount
$recentFirstSentences = Get-HistoryList -Data $firstSentenceData -PropertyName "recent_first_sentences" -Count $RecentCount

if ($recentFirstSentences.Count -eq 0 -and $null -ne $titlesData) {
    $recentFirstSentences = Get-HistoryList -Data $titlesData -PropertyName "recent_first_sentences" -Count $RecentCount
}

Write-Host "Recent titles count: $($recentTitles.Count)"
Write-Host "Recent first sentences count: $($recentFirstSentences.Count)"

$titleTriggered = $false
$firstSentenceTriggered = $false
$dedupedTitle = $InputTitle
$dedupedFirstSentence = $InputFirstSentence
$titleVariationUsed = $false
$firstSentenceVariationUsed = $false

if (-not [string]::IsNullOrWhiteSpace($InputTitle) -and $recentTitles.Count -gt 0) {
    foreach ($title in $recentTitles) {
        $prefix = Get-ComparePrefix -Left $InputTitle -Right $title -MaxLength 12
        if ($null -eq $prefix) {
            continue
        }

        if ($prefix.Left -eq $prefix.Right) {
            Write-Host "Title match found" -ForegroundColor Yellow
            $titleTriggered = $true

            $safeTitle = Select-SafeVariation -Candidates $variations.title_variations -Validator ${function:Test-TitleSafe}
            if ($safeTitle) {
                $dedupedTitle = $safeTitle
                $titleVariationUsed = $true
            }
            break
        }
    }
}

Write-Host "Checking first sentence: $InputFirstSentence" -ForegroundColor Cyan

if (-not [string]::IsNullOrWhiteSpace($InputFirstSentence) -and $recentFirstSentences.Count -gt 0) {
    foreach ($sentence in $recentFirstSentences) {
        $prefix = Get-ComparePrefix -Left $InputFirstSentence -Right $sentence -MaxLength 12
        if ($null -eq $prefix) {
            continue
        }

        Write-Host "  Comparing with: $($sentence.Substring(0, [Math]::Min(15, $sentence.Length)))..." -ForegroundColor Gray

        if ($prefix.Left -eq $prefix.Right) {
            Write-Host "First sentence match found with: $sentence" -ForegroundColor Yellow
            $firstSentenceTriggered = $true

            $safeSentence = Select-SafeVariation -Candidates $variations.first_sentence_variations -Validator ${function:Test-FirstSentenceSafe}
            if ($safeSentence) {
                $dedupedFirstSentence = $safeSentence
                $firstSentenceVariationUsed = $true
            }
            break
        }
    }
}

if (-not $firstSentenceTriggered) {
    Write-Host "First sentence no match found" -ForegroundColor Gray
}

$overallTriggered = $titleTriggered -or $firstSentenceTriggered

Write-Host ""
Write-Host "Input title: $InputTitle"
Write-Host "Deduped title: $dedupedTitle"
Write-Host "Title triggered: $titleTriggered"
Write-Host "Title variation used: $titleVariationUsed"
Write-Host ""
Write-Host "Input first sentence: $InputFirstSentence"
Write-Host "Deduped first sentence: $dedupedFirstSentence"
Write-Host "First sentence triggered: $firstSentenceTriggered"
Write-Host "First sentence variation used: $firstSentenceVariationUsed"

$result = @{
    original_title = $InputTitle
    original_first_sentence = $InputFirstSentence
    deduped_title = $dedupedTitle
    deduped_first_sentence = $dedupedFirstSentence
    recent_titles = $recentTitles
    recent_first_sentences = $recentFirstSentences
    title_dedup_triggered = $titleTriggered
    first_sentence_dedup_triggered = $firstSentenceTriggered
    title_variation_used = $titleVariationUsed
    first_sentence_variation_used = $firstSentenceVariationUsed
    dedup_triggered = $overallTriggered
}

$resultFile = Join-Path $PSScriptRoot "dedupe_result.json"
$result | ConvertTo-Json -Depth 10 | Out-File -FilePath $resultFile -Encoding UTF8

Write-Host "Result saved to: $resultFile"

return $result
