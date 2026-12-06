import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { Health, Job, Project } from "./types";
import { deepMerge } from "./util";

type Ctx = {
  health: Health | null;
  project: Project | null;
  saving: "kayitli" | "kaydediliyor" | "hata";
  jobs: Job[];
  time: number;
  setTime: (t: number) => void;
  seek: (t: number) => void;
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  open: (id: string | null) => Promise<void>;
  patch: (p: any) => void;
  replace: (p: Project) => void;
  reload: () => Promise<void>;
  track: (job: Job) => void;
  toast: (msg: string, kind?: "ok" | "err") => void;
  toasts: { id: number; msg: string; kind: string }[];
  outroPreview: boolean;
  setOutroPreview: (b: boolean) => void;
};

const C = createContext<Ctx>(null as any);
export const useStudio = () => useContext(C);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [saving, setSaving] = useState<Ctx["saving"]>("kayitli");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [time, setTime] = useState(0);
  const [toasts, setToasts] = useState<Ctx["toasts"]>([]);
  const [outroPreview, setOutroPreview] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pending = useRef<any>(null);
  const timer = useRef<number | undefined>();
  const pidRef = useRef<string | null>(null);
  const stageRef = useRef<string>("");

  useEffect(() => { api.health().then(setHealth).catch(() => null); }, []);

  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 7000 : 3500);
  }, []);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const p = pending.current; pending.current = null;
    if (!p || !pidRef.current) return;
    setSaving("kaydediliyor");
    try { await api.patch(pidRef.current, p); setSaving("kayitli"); }
    catch (e: any) { setSaving("hata"); toast("Kaydedilemedi: " + e.message, "err"); }
  }, [toast]);

  const patch = useCallback((p: any) => {
    setProject((cur) => (cur ? deepMerge(cur, p) : cur));
    pending.current = deepMerge(pending.current || {}, p);
    setSaving("kaydediliyor");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 600);
  }, [flush]);

  const reload = useCallback(async () => {
    if (!pidRef.current) return;
    await flush();
    setProject(await api.project(pidRef.current));
  }, [flush]);

  const open = useCallback(async (id: string | null) => {
    await flush();
    pidRef.current = id;
    setJobs([]);
    setTime(0);
    if (!id) { setProject(null); return; }
    try {
      setProject(await api.project(id));
      localStorage.setItem("eks:last", id);
      setJobs(await api.jobs(id));
    } catch { setProject(null); localStorage.removeItem("eks:last"); }
  }, [flush]);

  // görev takibi
  useEffect(() => {
    const active = jobs.some((j) => j.status === "bekliyor" || j.status === "calisiyor");
    if (!active || !project) return;
    const iv = window.setInterval(async () => {
      const list = await api.jobs(project.id).catch(() => null);
      if (!list) return;
      const finished = list.filter((j) => {
        const old = jobs.find((o) => o.id === j.id);
        return old && (old.status === "bekliyor" || old.status === "calisiyor") && (j.status === "bitti" || j.status === "hata");
      });
      setJobs(list);
      // uzun hazırlık görevinde ara sonuçları (analiz bitti, altyazı geldi) göster
      const pipe = list.find((j) => j.kind === "pipeline" && j.status === "calisiyor");
      if (pipe) {
        const stage = pipe.progress < 0.36 ? "analiz" : pipe.progress < 0.97 ? "altyazi" : "son";
        if (stage !== stageRef.current) { stageRef.current = stage; if (stage !== "analiz") await reload(); }
      }
      for (const f of finished) {
        if (f.status === "hata") toast(`${f.label} başarısız: ${f.error}`, "err");
        else toast(`${f.label} tamamlandı`);
      }
      if (finished.length && finished.some((f) => f.kind !== "preview")) await reload();
    }, 900);
    return () => window.clearInterval(iv);
  }, [jobs, project, reload, toast]);

  const track = useCallback((job: Job) => setJobs((j) => [job, ...j.filter((x) => x.id !== job.id)]), []);
  const seek = useCallback((t: number) => {
    setTime(t);
    if (videoRef.current) videoRef.current.currentTime = t;
  }, []);
  const replace = useCallback((p: Project) => setProject(p), []);

  return (
    <C.Provider value={{ health, project, saving, jobs, time, setTime, seek, videoRef, open, patch, replace, reload,
      track, toast, toasts, outroPreview, setOutroPreview }}>
      {children}
    </C.Provider>
  );
}
