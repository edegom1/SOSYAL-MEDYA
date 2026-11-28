#!/usr/bin/env bash
# Linux/macOS başlatıcı: sanal ortam yoksa kurar, doktoru çalıştırır, sistemi başlatır.
set -e
cd "$(dirname "$0")"
[ -d .venv ] || { python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt; }
[ -f .env ] || cp .env.example .env
.venv/bin/python -m asm doctor || true
exec .venv/bin/python -m asm run
