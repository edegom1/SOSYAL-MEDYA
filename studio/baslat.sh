#!/usr/bin/env bash
# EskilerdenKimKaldı Studio — Linux/macOS başlatıcı
set -e
cd "$(dirname "$0")"
command -v ffmpeg >/dev/null || { echo "FFmpeg bulunamadı. Kurulum: sudo apt install ffmpeg  |  brew install ffmpeg"; exit 1; }
command -v python3 >/dev/null || { echo "Python 3.10+ gerekli."; exit 1; }
if [ ! -d .venv ]; then
  echo "İlk kurulum: Python ortamı hazırlanıyor (birkaç dakika sürebilir)…"
  python3 -m venv .venv
  .venv/bin/pip install -q --upgrade pip
  .venv/bin/pip install -q -r requirements.txt
fi
if [ ! -f web/dist/index.html ]; then
  command -v npm >/dev/null || { echo "Arayüzü derlemek için Node.js 18+ gerekli: https://nodejs.org"; exit 1; }
  echo "Arayüz derleniyor…"
  (cd web && npm install --silent && npm run build --silent)
fi
cd server && exec ../.venv/bin/python -m eks
