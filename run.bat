@echo off
REM Windows başlatıcı
cd /d "%~dp0"
if not exist .venv ( py -3 -m venv .venv && .venv\Scripts\pip install -q -r requirements.txt )
if not exist .env copy .env.example .env
.venv\Scripts\python -m asm doctor
.venv\Scripts\python -m asm run
