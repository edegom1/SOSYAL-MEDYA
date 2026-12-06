"""90'lar ortam sesleri: stüdyoda matematiksel olarak sentezlenir (telif içermez).

Gerçek kayıt isteyen kullanıcılar kendi (lisanslı / CC0) dosyalarını yükleyebilir."""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

from . import config

SR = 48000
LEN = 24.0

TYPES = {
    "soba": "Sobanın çıtırtısı",
    "ruzgar": "Rüzgâr (pencere dışı)",
    "yagmur": "Yağmur",
    "sokak": "Sokak sesleri (uzak)",
    "televizyon": "Yan odada televizyon",
    "tabak": "Tabak ve çatal sesleri",
    "mahalle": "Mahalle ortamı",
}


def _shape(noise: np.ndarray, lo: float, hi: float, slope: float = 0.0) -> np.ndarray:
    spec = np.fft.rfft(noise)
    fr = np.fft.rfftfreq(noise.size, 1 / SR)
    mask = ((fr >= lo) & (fr <= hi)).astype(float)
    # yumuşak kenarlar
    edge = 0.15
    mask = np.where(fr < lo, np.exp(-((lo - fr) / (lo * edge + 1)) ** 2), mask)
    mask = np.where(fr > hi, np.exp(-((fr - hi) / (hi * edge + 1)) ** 2), mask)
    if slope:
        mask *= np.power(np.maximum(fr, 20) / 1000, slope)
    out = np.fft.irfft(spec * mask, n=noise.size)
    return out / (np.abs(out).max() + 1e-9)


def _env(n, rng, rates=(0.05, 0.13, 0.31), depth=0.6):
    t = np.arange(n) / SR
    e = np.zeros(n)
    for r in rates:
        e += np.sin(2 * np.pi * (r * (0.8 + 0.4 * rng.random())) * t + rng.random() * 6.28)
    e = e / len(rates)
    return (1 - depth) + depth * (e + 1) / 2


def _events(n, rng, rate, kernel_fn, amp=(0.2, 1.0)):
    out = np.zeros(n)
    count = rng.poisson(rate * n / SR)
    for _ in range(count):
        k = kernel_fn(rng)
        pos = rng.integers(0, max(1, n - k.size))
        out[pos:pos + k.size] += k * rng.uniform(*amp)
    return out


def _crackle(rng):
    L = int(SR * rng.uniform(0.003, 0.03))
    k = rng.standard_normal(L) * np.exp(-np.linspace(0, rng.uniform(4, 9), L))
    return _shape(np.pad(k, (0, 256)), 800, 9000)


def _clink(rng):
    L = int(SR * rng.uniform(0.25, 0.6))
    t = np.arange(L) / SR
    base = rng.uniform(1800, 3600)
    sig = sum(np.sin(2 * np.pi * base * r * t) * np.exp(-t * rng.uniform(12, 25) * r)
              for r in (1.0, 2.37, 3.91, 5.4))
    return sig / 4


def _chirp(rng):
    L = int(SR * rng.uniform(0.06, 0.15))
    t = np.arange(L) / SR
    f0 = rng.uniform(2500, 4500)
    f = f0 + rng.uniform(-1500, 1500) * t / t[-1]
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(L)


def _babble(n, rng, voices=4, lo=250, hi=2600):
    out = np.zeros(n)
    t = np.arange(n) / SR
    for _ in range(voices):
        v = _shape(rng.standard_normal(n), lo, hi, slope=-0.4)
        syl = rng.uniform(3, 5.5)
        env = np.clip(np.sin(2 * np.pi * syl * t + rng.random() * 6) + rng.uniform(-0.2, 0.4), 0, None)
        phrase = (_env(n, rng, rates=(0.15, 0.35), depth=1.0) > 0.45).astype(float)
        sm = np.convolve(phrase, np.ones(SR // 10) / (SR // 10), mode="same")
        out += v * env * sm
    return out / (np.abs(out).max() + 1e-9)


def synth(kind: str, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed + sum(map(ord, kind)))
    n = int(SR * LEN)
    w = lambda: rng.standard_normal(n)  # noqa: E731
    if kind == "soba":
        rumble = _shape(w(), 30, 220) * 0.25 * _env(n, rng)
        roar = _shape(w(), 200, 1500, slope=-1) * 0.12 * _env(n, rng, depth=0.4)
        cr = _events(n, rng, 7, _crackle, (0.1, 0.6)) + _events(n, rng, 0.6, _crackle, (0.8, 1.4))
        sig = rumble + roar + cr * 0.5
    elif kind == "ruzgar":
        a = _shape(w(), 120, 900, slope=-1) * _env(n, rng, rates=(0.04, 0.09, 0.2), depth=0.85)
        b = _shape(w(), 600, 2200, slope=-0.5) * _env(n, rng, rates=(0.06, 0.17), depth=0.95) * 0.45
        sig = a + b
    elif kind == "yagmur":
        bed = _shape(w(), 400, 9000, slope=-0.6) * 0.5 * _env(n, rng, depth=0.2)
        drops = _events(n, rng, 60, lambda r: _shape(r.standard_normal(int(SR * 0.01)) *
                                                     np.exp(-np.linspace(0, 8, int(SR * 0.01))), 2000, 12000),
                        (0.05, 0.3))
        sig = bed + drops * 0.6
    elif kind == "sokak":
        traffic = _shape(w(), 40, 600, slope=-1) * _env(n, rng, rates=(0.03, 0.07), depth=0.8) * 0.6
        sig = traffic + _babble(n, rng, 3) * 0.15 + _events(n, rng, 0.4, _chirp, (0.05, 0.15))
    elif kind == "televizyon":
        talk = _babble(n, rng, 2, 300, 3000)
        sig = _shape(talk, 350, 2800) * 0.8 + _shape(w(), 2000, 6000) * 0.01
    elif kind == "tabak":
        room = _shape(w(), 80, 3000, slope=-1) * 0.06
        sig = room + _events(n, rng, 0.9, _clink, (0.15, 0.5)) + _babble(n, rng, 2) * 0.07
    elif kind == "mahalle":
        sig = _babble(n, rng, 6) * 0.35 + _events(n, rng, 1.2, _chirp, (0.05, 0.2)) + \
              _shape(w(), 40, 500, slope=-1) * 0.15 * _env(n, rng)
    else:
        raise KeyError(kind)
    # kesintisiz döngü için başı-sonu çapraz geçiş
    x = int(SR * 1.0)
    fade = np.linspace(0, 1, x)
    sig[:x] = sig[:x] * fade + sig[-x:] * (1 - fade)
    sig = sig[:-x]
    sig = sig / (np.abs(sig).max() + 1e-9) * 0.7
    # hafif stereo genişlik
    d = int(SR * 0.011)
    right = np.concatenate([sig[-d:], sig[:-d]])
    return np.stack([sig, right], axis=1)


def path_for(kind: str) -> Path:
    config.AMBIENCE_DIR.mkdir(parents=True, exist_ok=True)
    p = config.AMBIENCE_DIR / f"{kind}.wav"
    if not p.exists():
        data = (synth(kind) * 32767).astype(np.int16)
        with wave.open(str(p), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(data.tobytes())
    return p
