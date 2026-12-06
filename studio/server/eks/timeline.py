"""Kesimler ve kaynak → çıktı zaman eşlemesi."""
from __future__ import annotations


def accepted_cuts(cuts: list[dict], duration: float) -> list[tuple[float, float]]:
    iv = sorted((max(0.0, float(c["start"])), min(duration, float(c["end"])))
                for c in cuts if c.get("status") == "accepted" and float(c["end"]) > float(c["start"]))
    merged: list[list[float]] = []
    for a, b in iv:
        if merged and a <= merged[-1][1] + 0.02:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return [(a, b) for a, b in merged if b - a >= 0.04]


def keep_segments(duration: float, cuts: list[dict]) -> list[tuple[float, float]]:
    keeps, pos = [], 0.0
    for a, b in accepted_cuts(cuts, duration):
        if a - pos >= 0.05:
            keeps.append((pos, a))
        pos = max(pos, b)
    if duration - pos >= 0.05:
        keeps.append((pos, duration))
    return keeps or [(0.0, duration)]


class TimeMap:
    def __init__(self, keeps: list[tuple[float, float]]):
        self.keeps = keeps
        self.offsets, acc = [], 0.0
        for a, b in keeps:
            self.offsets.append(acc)
            acc += b - a
        self.duration = acc

    def to_out(self, t: float, snap: str = "none") -> float | None:
        for (a, b), off in zip(self.keeps, self.offsets):
            if a - 1e-6 <= t <= b + 1e-6:
                return off + (t - a)
            if t < a:
                if snap == "forward":
                    return off
                return None
        if snap == "backward":
            return self.duration
        return None

    def interval(self, s: float, e: float) -> tuple[float, float] | None:
        """Kaynak aralığını çıktıya eşler; kesilen kısımlar atlanır."""
        so = self.to_out(s, snap="forward")
        eo = None
        for (a, b), off in zip(reversed(self.keeps), reversed(self.offsets)):
            if a <= e:
                eo = off + (min(e, b) - a)
                break
        if so is None or eo is None or eo - so < 0.05:
            return None
        return so, eo


def overlaps_speech(start: float, end: float, words: list[dict], pad: float = 0.12) -> list[dict]:
    return [w for w in words if w["s"] - pad < end and w["e"] + pad > start]
