"""Türkçe metin yardımcıları (büyük/küçük harf, noktalama)."""
from __future__ import annotations

import re

_UP = str.maketrans({"i": "İ", "ı": "I"})
_LO = str.maketrans({"I": "ı", "İ": "i"})


def tr_upper(s: str) -> str:
    return s.translate(_UP).upper()


def tr_lower(s: str) -> str:
    return s.translate(_LO).lower()


def tr_capitalize(s: str) -> str:
    for i, ch in enumerate(s):
        if ch.isalpha():
            return s[:i] + tr_upper(ch) + s[i + 1:]
    return s


QUESTION_SUFFIX = re.compile(r"\b(mi|mı|mu|mü)(yim|yım|yum|yüm|sin|sın|sun|sün|siniz|sınız|yiz|yız|yuz|yüz|dir|dır|ydi|ydı|ydu|ydü|ymiş|ymış)?$", re.I)
QUESTION_WORDS = ("ne ", "neden", "niye", "nasıl", "hangi", "kim", "nerede", "nereye", "kaç ", "ne zaman")


def fix_punctuation(text: str) -> str:
    t = re.sub(r"\s+", " ", text).strip()
    t = re.sub(r"\s+([,.!?…;:])", r"\1", t)
    t = re.sub(r"([,.!?;:])(?=[^\s.,!?…\"'’)])", r"\1 ", t)
    t = t.replace("...", "…")
    if not t:
        return t
    t = tr_capitalize(t)
    # cümle sonlarından sonra büyük harf
    t = re.sub(r"([.!?…]\s+)(\w)", lambda m: m.group(1) + tr_upper(m.group(2)), t)
    if t[-1] not in ".!?…,":
        low = tr_lower(t)
        if QUESTION_SUFFIX.search(low) or low.startswith(QUESTION_WORDS):
            t += "?"
        else:
            t += "."
    return t


HALLUCINATIONS = [
    re.compile(r"altyaz[ıi]\s*m\.?\s*k\.?", re.I),
    re.compile(r"izlediğiniz için teşekkür", re.I),
    re.compile(r"abone\s+ol", re.I),
    re.compile(r"altyaz[ıi]\s+(?:ve|by)", re.I),
]


def is_hallucination(text: str, no_speech_prob: float, avg_logprob: float) -> bool:
    t = text.strip()
    if not t:
        return True
    if HALLUCINATIONS[0].search(t):
        return True
    if any(p.search(t) for p in HALLUCINATIONS[1:]) and (no_speech_prob > 0.3 or avg_logprob < -0.7):
        return True
    return False
