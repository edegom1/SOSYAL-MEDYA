import time, random
from asm import db, jobqueue as jq, timing, safety, strategy, learning


def test_queue_retry_dedupe_recover():
    calls = []
    @jq.register("t_flaky")
    def h(p):
        calls.append(1)
        if len(calls) < 3: raise RuntimeError("geçici")
    a = jq.enqueue("t_flaky", {}, dedupe_key="k1"); b = jq.enqueue("t_flaky", {}, dedupe_key="k1")
    assert a and b is None                                        # tekilleştirme
    assert jq.run_one()
    r = db.q1("SELECT status,attempts,run_at FROM jobs WHERE id=?", (a,))
    assert r["status"] == "pending" and r["attempts"] == 1 and r["run_at"] > time.time()   # geri çekilme
    db.ex("UPDATE jobs SET run_at=0"); jq.run_one(); db.ex("UPDATE jobs SET run_at=0"); jq.run_one()
    assert db.q1("SELECT status FROM jobs WHERE id=?", (a,))["status"] == "done" and len(calls) == 3
    # çökme kurtarma
    jq.enqueue("t_flaky", {}, dedupe_key="k2"); db.ex("UPDATE jobs SET status='running' WHERE dedupe_key='k2'")
    assert jq.recover() == 1


def test_queue_permanent_failure():
    @jq.register("t_bad")
    def h(p): raise RuntimeError("hep hata")
    i = jq.enqueue("t_bad", {}, max_attempts=2)
    for _ in range(2): db.ex("UPDATE jobs SET run_at=0"); jq.run_one()
    assert db.q1("SELECT status FROM jobs WHERE id=?", (i,))["status"] == "failed"


def test_timing_platforms_differ_and_gap():
    rng = random.Random(1); taken = []
    out = {}
    for pl in ("instagram", "facebook", "youtube", "tiktok"):
        ts, why = timing.choose(pl, taken, explore=0, rng=rng); taken.append(ts); out[pl] = ts
        assert why["basis"].startswith("genel varsayım") and ts > time.time()
    assert len(set(out.values())) == 4
    s = sorted(out.values())
    assert all(b - a >= 3600 for a, b in zip(s, s[1:]))


def test_timing_learns_from_own_data():
    _, w0 = timing.choose("instagram", [], explore=0)
    assert w0["samples"] == 0
    # hesabın kendi verisi: önsel olarak en iyi slot gerçekte kötü çıkıyor (40 örnek)
    db.ex("INSERT INTO learnings(platform,category,key,n,score,updated_at) VALUES('instagram','slot',?,40,0.05,0)", (w0["slot"],))
    _, w1 = timing.choose("instagram", [], explore=0)
    assert w1["slot"] != w0["slot"]


def test_safety_flags():
    u = {"safety_flags": ["copyrighted_music"], "source": "llm_vision"}
    r = safety.check("instagram", {"caption": "x " * 1500, "hashtags": ["#a"] * 30}, u, {})
    assert r["decision"] == "approval"
    assert any(i["severity"] == "fixed" for i in r["issues"])
    r2 = safety.check("youtube", {"title": "garantili kazanç sağla", "description": "d", "tags": []}, {"safety_flags": ["none"], "source": "llm_vision"}, {})
    assert r2["decision"] == "approval"
    assert safety.check("youtube", {"title": "", "description": "", "tags": []}, {"safety_flags": ["none"], "source": "llm_vision"}, {})["decision"] == "block"


def _an(highlight_score):
    return {"duration": 30, "highlights": [{"t": 10.0, "score": highlight_score}], "hook_windows": {"first_3s": {"scene_cuts": 0}}, "orientation": "vertical", "kind": "short", "shorts_eligible": True, "scenes": []}


def test_hooks_grounded_and_no_fake_peak():
    u = {"topic": "Kahve", "keywords": ["kahve"], "summary": "x"}
    h = strategy._hook_candidates_fallback(u, _an(None))
    assert len(h) >= 5 and all(x["grounding"] for x in h) and not any(x["type"] == "peak_moment" for x in h)   # sahne yoksa 'çarpıcı an' iddiası yok
    h2 = strategy._hook_candidates_fallback(u, _an(0.8))
    assert any(x["type"] == "peak_moment" for x in h2)
    best, ranked = strategy.select_hook(h2, u, _an(0.8), ["kahve nasıl demlenir"], {})
    assert ranked[0] is best and len(ranked) == len(h2)


def test_platform_content_differs_and_limits():
    u = {"topic": "Evde kahve", "keywords": ["kahve", "v60"], "summary": "V60 adımları"}
    hk = {"text": "Evde kahve: biliyor muydun?", "type": "question"}
    c = strategy.build_platform_content(u, hk, ["kahve çeşitleri"], _an(None), {})
    assert len({c[p].get("caption") or c[p]["title"] for p in c}) == 4 or c["instagram"]["caption"] != c["facebook"]["caption"]
    assert len(c["youtube"]["title"]) <= 100 and len(c["instagram"]["hashtags"]) <= 12 and len(c["tiktok"]["hashtags"]) <= 6


def test_learning_requires_enough_data():
    learning.update_all()
    assert db.q("SELECT * FROM learnings") == []
    assert "yeterli" in learning.report(7).lower() or "veri yok" in learning.report(7).lower()
    for i in range(6):
        pid = db.ex("INSERT INTO publications(video_id,platform,state,published_at,hook_type,content) VALUES(?,?,?,?,?,?)", (i, "youtube", "published", time.time() - 3600, "question" if i % 2 else "curiosity", '{"hashtags":["#a"]}'))
        db.ex("INSERT INTO metrics(publication_id,fetched_at,views,engagement_rate,view_pct) VALUES(?,?,?,?,?)", (pid, time.time(), 100 + i * (500 if i % 2 else 1), 0.05 if i % 2 else 0.01, 50))
    learning.update_all()
    hb = learning.hook_bias()
    assert hb["question"] > hb["curiosity"]
