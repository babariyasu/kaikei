@echo off
REM C:\kaikei_dev ジャンクションがなければ作成
if not exist "C:\kaikei_dev" (
    mklink /J "C:\kaikei_dev" "%~dp0"
    echo ジャンクション C:\kaikei_dev を作成しました
)

REM C:\kaikei_dev から起動（日本語パス回避）
cd /d "C:\kaikei_dev"
set NODE_ENV=development
set ELECTRON_RUN_AS_NODE=

start "" /min cmd /c "npx vite --port 5173"
timeout /t 4 /nobreak >nul
start "" "node_modules\electron\dist\electron.exe" "."
