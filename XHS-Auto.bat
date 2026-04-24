@echo off
cd /d D:\claude\xhs-auto

echo ========================================
echo XHS Auto Desktop 启动中...
echo ========================================

echo [1/3] 启动抓取API服务...
start "XHS-API" cmd /k "node api\scraper-server.js"

echo [2/3] 等待API服务...
timeout /t 3 /nobreak >nul

echo [3/3] 启动桌面软件...
start "XHS-Desktop" cmd /k "npm run dev"

echo.
echo ========================================
echo 启动完成！
echo.
echo 请等待几秒钟，然后软件会自动打开
echo 如果没有打开，请手动运行 XHS-Auto.bat
echo ========================================
pause