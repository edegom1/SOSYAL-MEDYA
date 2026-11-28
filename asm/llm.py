"""Anthropic Messages API istemcisi (ücretli, opsiyonel). Anahtar yoksa `available()` False döner ve sistem sezgisel yedeklere düşer.
Aylık bütçe tavanı aşılırsa çağrı yapılmaz (beklenmeyen maliyet koruması)."""
from __future__ import annotations
import base64, json, re, time
from pathlib import Path
import httpx
from .config import settings
from . import db, log

L = log.get("llm")
# yaklaşık fiyat (USD / 1M token) — tahmindir, bütçe koruması içindir; güncel fiyatı kontrol edin
PRICE_IN, PRICE_OUT = 3.0, 15.0


class LLMUnavailable(Exception):
    pass


def available() -> bool:
    return bool(settings.anthropic_key) and month_cost() < settings.llm_budget


def month_cost() -> float:
    since = time.time() - 30 * 86400
    r = db.q1("SELECT COALESCE(SUM(cost_usd),0) c FROM llm_usage WHERE ts>?", (since,))
    return float(r["c"])


def _extract_json(text: str):
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
    if m: text = m.group(1)
    start = min([i for i in (text.find("{"), text.find("[")) if i >= 0], default=-1)
    if start < 0: raise ValueError("JSON bulunamadı")
    return json.loads(text[start:])


def complete(system: str, prompt: str, images: list[Path] | None = None, max_tokens: int = 3000, web_search: bool = False) -> str:
    if not settings.anthropic_key:
        raise LLMUnavailable("ANTHROPIC_API_KEY tanımlı değil")
    if month_cost() >= settings.llm_budget:
        raise LLMUnavailable(f"Aylık LLM bütçesi doldu (${settings.llm_budget})")
    content: list[dict] = []
    for p in (images or [])[:8]:
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(Path(p).read_bytes()).decode()}})
    content.append({"type": "text", "text": prompt})
    body = {"model": settings.llm_model, "max_tokens": max_tokens, "system": system, "messages": [{"role": "user", "content": content}]}
    if web_search:
        body["tools"] = [{"type": "web_search_20250305", "name": "web_search", "max_uses": 5}]
    r = httpx.post("https://api.anthropic.com/v1/messages", json=body, timeout=180,
                   headers={"x-api-key": settings.anthropic_key, "anthropic-version": "2023-06-01"})
    if r.status_code >= 400:
        raise RuntimeError(f"Anthropic API {r.status_code}: {r.text[:300]}")
    j = r.json()
    u = j.get("usage", {})
    cost = (u.get("input_tokens", 0) * PRICE_IN + u.get("output_tokens", 0) * PRICE_OUT) / 1e6
    db.ex("INSERT INTO llm_usage(ts,model,in_tokens,out_tokens,cost_usd) VALUES(?,?,?,?,?)",
          (time.time(), settings.llm_model, u.get("input_tokens", 0), u.get("output_tokens", 0), cost))
    return "".join(b.get("text", "") for b in j.get("content", []) if b.get("type") == "text")


def complete_json(system: str, prompt: str, **kw):
    txt = complete(system + "\nYalnızca geçerli JSON döndür, başka metin yazma.", prompt, **kw)
    return _extract_json(txt)
