"""Yerel, ücretsiz Türkçe konuşma tanıma (faster-whisper)."""
from __future__ import annotations

import subprocess
import threading
from pathlib import Path
from typing import Callable

import numpy as np

from . import config
from .textutil import fix_punctuation, is_hallucination

_models: dict[str, object] = {}
_mlock = threading.Lock()

MODELS = {
    "small": "Hızlı (small, ~0.5 GB)",
    "medium": "Dengeli – önerilen (medium, ~1.5 GB)",
    "large-v3": "En doğru, yavaş (large-v3, ~3 GB)",
}

PROMPT = ("1990'lı yıllarda Türkiye'de bir aile evi. Anne, baba, babaanne ve çocuklar "
          "sofrada konuşuyor. Soba yanıyor, televizyon açık.")


def available() -> bool:
    try:
        import faster_whisper  # noqa: F401
        return True
    except Exception:
        return False


def downloaded_models() -> list[str]:
    out = []
    for name in MODELS:
        if any(config.MODELS_DIR.glob(f"models--Systran--faster-whisper-{name}")) or \
           any(config.MODELS_DIR.glob(f"models--*faster-whisper-{name}*")):
            out.append(name)
    return out


def _model(name: str):
    with _mlock:
        if name not in _models:
            from faster_whisper import WhisperModel
            _models[name] = WhisperModel(name, device="cpu", compute_type="int8",
                                         download_root=str(config.MODELS_DIR))
        return _models[name]


def _decode16k(path: Path) -> np.ndarray:
    cmd = [config.FFMPEG, "-v", "error", "-nostdin", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000",
           "-f", "s16le", "-"]
    p = subprocess.run(cmd, capture_output=True)
    return np.frombuffer(p.stdout, np.int16).astype(np.float32) / 32768.0


def transcribe(path: Path, model_name: str, progress: Callable[[float, str], None]) -> dict:
    progress(0.02, "Ses çözülüyor")
    audio = _decode16k(path)
    dur = audio.size / 16000
    if audio.size == 0:
        return {"language": "tr", "model": model_name, "segments": [], "duration": 0}
    progress(0.05, f"Model yükleniyor ({model_name}) – ilk kullanımda indirilir")
    model = _model(model_name)
    progress(0.12, "Türkçe konuşma tanınıyor")
    segs, info = model.transcribe(audio, language="tr", word_timestamps=True, vad_filter=True,
                                  vad_parameters={"min_silence_duration_ms": 350, "speech_pad_ms": 200},
                                  beam_size=5, condition_on_previous_text=False, initial_prompt=PROMPT)
    out = []
    for s in segs:
        if is_hallucination(s.text, s.no_speech_prob, s.avg_logprob):
            continue
        words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3),
                  "p": round(w.probability, 3)} for w in (s.words or []) if w.word.strip()]
        out.append({"start": round(s.start, 3), "end": round(s.end, 3),
                    "text": fix_punctuation(s.text), "raw": s.text.strip(), "words": words,
                    "confidence": round(float(np.exp(s.avg_logprob)), 2)})
        progress(0.12 + 0.85 * min(1.0, s.end / max(dur, 0.1)), f"Tanınıyor… {s.end:.1f}/{dur:.1f} sn")
    n_words = sum(len(s["words"]) for s in out)
    speech_time = sum(s["end"] - s["start"] for s in out)
    progress(1.0, "Konuşma tanıma tamamlandı")
    return {"language": "tr", "model": model_name, "segments": out, "duration": round(dur, 3),
            "word_count": n_words, "speech_seconds": round(speech_time, 2),
            "words_per_minute": round(n_words / (dur / 60), 1) if dur else 0}


def words_of(transcript: dict | None) -> list[dict]:
    if not transcript:
        return []
    return [w for s in transcript.get("segments", []) for w in s.get("words", [])]
