"""Çalıştır: python -m eks  (studio/server klasöründen)"""
import webbrowser
import threading

import uvicorn

from . import config, ff, transcribe


def main():
    print("=" * 60)
    print("  ESKİLERDENKİMKALDI STUDIO")
    print("=" * 60)
    v = ff.version()
    print("  FFmpeg      :", v or "BULUNAMADI! Lütfen FFmpeg kurun.")
    print("  Altyazı (AI):", "hazır (faster-whisper)" if transcribe.available() else "kurulu değil")
    url = f"http://{config.HOST}:{config.PORT}"
    print("  Adres       :", url)
    print("=" * 60)
    if not v:
        raise SystemExit(1)
    import os
    if os.environ.get("EKS_NO_BROWSER") != "1":
        threading.Timer(1.5, lambda: webbrowser.open(url)).start()
    uvicorn.run("eks.app:app", host=config.HOST, port=config.PORT, log_level="warning")


if __name__ == "__main__":
    main()
