import { useEffect, useState } from "react";
import { I } from "./icons";
import { StudioProvider, useStudio } from "./state";
import Audio from "./pages/Audio";
import Cover from "./pages/Cover";
import Edit from "./pages/Edit";
import Look from "./pages/Look";
import NewProject from "./pages/NewProject";
import Projects from "./pages/Projects";
import Publish from "./pages/Publish";
import Subtitles from "./pages/Subtitles";

const MENU: [string, string, (p: { size?: number }) => JSX.Element, boolean][] = [
  ["new", "Yeni Proje", I.plus, false],
  ["edit", "Video Düzenle", I.cut, true],
  ["audio", "Ses Stüdyosu", I.audio, true],
  ["subtitles", "Altyazı Stüdyosu", I.sub, true],
  ["look", "Görüntü Stüdyosu", I.look, true],
  ["cover", "Kapak Tasarımı", I.cover, true],
  ["publish", "TikTok Yayın Hazırlığı", I.send, true],
  ["projects", "Projelerim", I.folder, false],
];

function parseHash(): { page: string; pid: string | null } {
  const [, page, pid] = (location.hash || "").split("/");
  return { page: page || "", pid: pid || null };
}

function Shell() {
  const st = useStudio();
  const { project, saving, jobs, toasts, open, patch, health } = st;
  const [page, setPage] = useState("projects");

  useEffect(() => {
    const h = parseHash();
    const pid = h.pid || localStorage.getItem("eks:last");
    if (pid) open(pid).then(() => setPage(h.page || "edit"));
    else setPage(h.page && !MENU.find((m) => m[0] === h.page)?.[3] ? h.page : "new");
  }, []);

  useEffect(() => {
    const needs = MENU.find((m) => m[0] === page)?.[3];
    location.hash = `/${page}${needs && project ? "/" + project.id : ""}`;
  }, [page, project?.id]);

  // klavye: boşluk = oynat/durdur
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      const v = st.videoRef.current;
      if (e.code === "Space" && v) { e.preventDefault(); v.paused ? v.play() : v.pause(); }
      if (e.code === "ArrowLeft" && v) v.currentTime = Math.max(0, v.currentTime - (e.shiftKey ? 1 : 1 / 24));
      if (e.code === "ArrowRight" && v) v.currentTime += e.shiftKey ? 1 : 1 / 24;
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [st.videoRef]);

  const active = jobs.filter((j) => j.status === "bekliyor" || j.status === "calisiyor");
  const needsProject = MENU.find((m) => m[0] === page)?.[3];
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><img src="/api/brand/logo" alt="" /><b>ESKİLERDENKİMKALDI <span>STUDIO</span></b></div>
        {project && (
          <div className="pname">
            <input value={project.name} onChange={(e) => patch({ name: e.target.value })} title="Proje adı" />
            <span className={"save " + saving}>{saving === "kayitli" ? "✓ Kaydedildi" : saving === "kaydediliyor" ? "Kaydediliyor…" : "Kayıt hatası"}</span>
          </div>
        )}
        <div className="spacer" />
        <div className="jobs">
          {active.map((j) => (
            <div key={j.id} className="job" title={j.message}>
              <span>{j.label}</span><div className="bar"><i style={{ width: `${j.progress * 100}%` }} /></div><span className="muted">{j.message}</span>
            </div>
          ))}
        </div>
      </header>
      <nav className="side">
        <div className="sec">Stüdyo</div>
        {MENU.map(([k, label, Icon, needs]) => (
          <button key={k} className={"nav" + (page === k ? " on" : "")} disabled={needs && !project} onClick={() => setPage(k)}>
            <Icon /><span>{label}</span>
          </button>
        ))}
        <div className="foot">
          {health ? <>FFmpeg {health.ffmpeg ? "✓" : "✗"} · Altyazı {health.whisper ? "✓" : "✗"}<br />{health.channel.handle}</> : "Sunucuya bağlanılıyor…"}
        </div>
      </nav>
      <main className="main">
        {needsProject && !project ? (
          <div className="empty"><I.film size={42} /><div>Önce bir proje açın ya da yeni video yükleyin.</div>
            <div className="row"><button className="btn pri" onClick={() => setPage("new")}>Yeni Proje</button><button className="btn" onClick={() => setPage("projects")}>Projelerim</button></div></div>
        ) : needsProject && project && !project.analysis ? (
          <div className="empty"><I.spark size={42} /><h2 style={{ color: "var(--cream)" }}>Video analiz ediliyor…</h2>
            {active[0] && <><div className="progress" style={{ width: 360 }}><i style={{ width: `${active[0].progress * 100}%` }} /></div><div>{active[0].message}</div></>}
            {!active.length && <button className="btn" onClick={() => st.reload()}>Yenile</button>}
          </div>
        ) : (
          <>
            {page === "new" && <NewProject go={setPage} />}
            {page === "projects" && <Projects go={setPage} />}
            {page === "edit" && <Edit />}
            {page === "audio" && <Audio />}
            {page === "subtitles" && <Subtitles />}
            {page === "look" && <Look />}
            {page === "cover" && <Cover />}
            {page === "publish" && <Publish go={setPage} />}
          </>
        )}
      </main>
      <div className="toasts">{toasts.map((t) => <div key={t.id} className={"toast " + t.kind}>{t.msg}</div>)}</div>
    </div>
  );
}

export default function App() {
  return <StudioProvider><Shell /></StudioProvider>;
}
