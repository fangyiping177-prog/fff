# 检查并启动 MCP 服务

$Port = 18060
$McpPath = "D:\claude\xhs-auto\tools\xiaohongshu-mcp\release\xiaohongshu-mcp-windows-amd64.exe"
$LogFile = "D:\claude\xhs-auto\logs\mcp_startup.log"

# 检查端口是否已监听
$connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue

if ($connection.TcpTestSucceeded) {
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] MCP 服务已在运行 (端口 $Port)" | Out-File -FilePath $LogFile -Append
    exit 0
} else {
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] MCP 服务未运行，正在启动..." | Out-File -FilePath $LogFile -Append

    # 启动 MCP 服务
    Start-Process -FilePath $McpPath -ArgumentList "-headless=false" -NoNewWindow

    # 等待服务启动
    Start-Sleep -Seconds 3

    # 再次检查
    $connection = Test-NetConnection -ComputerName localhost -Port $Port -WarningAction SilentlyContinue
    if ($connection.TcpTestSucceeded) {
        Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] MCP 服务启动成功" | Out-File -FilePath $LogFile -Append
        exit 0
    } else {
        Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] MCP 服务启动失败" | Out-File -FilePath $LogFile -Append
        exit 1
    }
}