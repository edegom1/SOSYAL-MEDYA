@echo off
chcp 65001 >nul
title EskilerdenKimKaldi Studio
cd /d "%~dp0"
where ffmpeg >nul 2>nul || (echo FFmpeg bulunamadi. Kurulum: winget install Gyan.FFmpeg  ^(sonra bu pencereyi kapatip tekrar acin^) & pause & exit /b 1)
where python >nul 2>nul || (echo Python bulunamadi. Kurulum: winget install Python.Python.3.12 & pause & exit /b 1)
if not exist .venv (
  echo Ilk kurulum: Python ortami hazirlaniyor, birkac dakika surebilir...
  python -m venv .venv
  .venv\Scripts\python -m pip install -q --upgrade pip
  .venv\Scripts\pip install -q -r requirements.txt || (pause & exit /b 1)
)
if not exist web\dist\index.html (
  where npm >nul 2>nul || (echo Arayuz icin Node.js gerekli: winget install OpenJS.NodeJS.LTS & pause & exit /b 1)
  echo Arayuz derleniyor...
  pushd web & call npm install --silent & call npm run build --silent & popd
)
cd server
..\.venv\Scripts\python -m eks
pause
