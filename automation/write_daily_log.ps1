# 写入每日执行日志

param(
    [string]$Title = "",
    [string]$Tags = "",
    [string]$Result = "成功",
    [string]$ErrorMsg = ""
)

$LogFile = "D:\claude\xhs-auto\logs\openclaw_daily.log"
$TimeStamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

# 构建日志内容
$LogContent = @"
[$TimeStamp] 任务执行
[$TimeStamp] 标题：$Title
[$TimeStamp] 标签：$Tags
[$TimeStamp] 结果：$Result
"@

if ($ErrorMsg -ne "") {
    $LogContent += "`n[$TimeStamp] 错误信息：$ErrorMsg"
}

# 写入日志
$LogContent | Out-File -FilePath $LogFile -Append

Write-Host "日志已写入: $LogFile"