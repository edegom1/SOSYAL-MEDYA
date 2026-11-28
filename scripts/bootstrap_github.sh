#!/usr/bin/env bash
# Özel GitHub deposunu oluşturur, main'i + etiketleri yükler, docs/ISSUES.md'deki başlıklardan Issue açar.
# Önkoşul: `gh auth login` yapılmış olmalı (yetki: repo). Tekrar çalıştırılabilir (idempotent).
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=autonomous-social-media-manager
DESC="AI-powered autonomous social media management, video analysis, trend research, content creation, scheduling and publishing system."
command -v git >/dev/null || { echo "git kurulu değil"; exit 1; }
command -v gh  >/dev/null || { echo "GitHub CLI (gh) kurulu değil: https://cli.github.com"; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "gh yetkili değil. Önce: gh auth login"; exit 1; }
OWNER=$(gh api user -q .login)
git rev-parse --git-dir >/dev/null 2>&1 || git init -b main
git branch -M main
if ! gh repo view "$OWNER/$REPO" >/dev/null 2>&1; then
  gh repo create "$OWNER/$REPO" --private --description "$DESC" --source=. --remote=origin
else
  git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$OWNER/$REPO.git"
fi
git push -u origin main
git push origin --tags
VIS=$(gh repo view "$OWNER/$REPO" --json isPrivate -q .isPrivate); [ "$VIS" = "true" ] || { echo "UYARI: depo private değil!"; exit 1; }
# Issue'lar: docs/ISSUES.md içinde '## Başlık' + gövde
existing=$(gh issue list --repo "$OWNER/$REPO" --state all --limit 200 --json title -q '.[].title')
python3 - "$OWNER/$REPO" <<'PY'
import re, subprocess, sys
repo = sys.argv[1]
txt = open("docs/ISSUES.md", encoding="utf-8").read()
have = subprocess.run(["gh","issue","list","--repo",repo,"--state","all","--limit","200","--json","title","-q",".[].title"],capture_output=True,text=True).stdout.splitlines()
for m in re.finditer(r"^## (.+?)\n(.*?)(?=^## |\Z)", txt, re.S|re.M):
    title, body = m.group(1).strip(), m.group(2).strip()
    if title in have: continue
    subprocess.run(["gh","issue","create","--repo",repo,"--title",title,"--body",body], check=True)
    print("issue açıldı:", title)
PY
echo "Tamam: https://github.com/$OWNER/$REPO"
