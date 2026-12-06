import type { Health, Job, Project } from "./types";

async function j<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `${res.status}`;
    try { const b = await res.json(); msg = b.detail || JSON.stringify(b); } catch { /* */ }
    throw new Error(msg);
  }
  return res.json();
}
const post = (url: string, body?: any) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });

export const api = {
  health: () => fetch("/api/health").then(j<Health>),
  projects: () => fetch("/api/projects").then(j<any[]>),
  project: (id: string) => fetch(`/api/projects/${id}`).then(j<Project>),
  patch: (id: string, patch: any) =>
    fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).then(j<Project>),
  remove: (id: string) => fetch(`/api/projects/${id}`, { method: "DELETE" }).then(j<any>),
  jobs: (id: string) => fetch(`/api/jobs?project_id=${id}`).then(j<Job[]>),
  job: (jid: string) => fetch(`/api/jobs/${jid}`).then(j<Job>),
  analyze: (id: string) => post(`/api/projects/${id}/analyze`).then(j<Job>),
  transcribe: (id: string, model: string) => post(`/api/projects/${id}/transcribe`, { model }).then(j<Job>),
  rebuildCues: (id: string, mode: string) => post(`/api/projects/${id}/subtitles/rebuild`, { mode }).then(j<Project>),
  director: (id: string) => post(`/api/projects/${id}/director`).then(j<Project>),
  publishSuggest: (id: string) => post(`/api/projects/${id}/publish/suggest`).then(j<Project>),
  lookPreview: (id: string, t: number, look: any) => post(`/api/projects/${id}/look/preview`, { t, look }).then(j<{ before: string; after: string }>),
  previewClip: (id: string, t: number, seconds: number) => post(`/api/projects/${id}/preview-clip`, { t, seconds }).then(j<Job>),
  audioPreview: (id: string, t: number, audio: any) => post(`/api/projects/${id}/audio/preview`, { t, seconds: 10, audio }).then(j<{ original: string; processed: string }>),
  coverRender: (id: string, body: any) => post(`/api/projects/${id}/cover/render`, body).then(j<Project>),
  watermarkPreset: (id: string, kind: string) => post(`/api/projects/${id}/watermark/preset`, { kind }).then(j<Project>),
  render: (id: string) => post(`/api/projects/${id}/render`).then(j<Job>),
  uploadAudio: (id: string, kind: "music" | "ambience", file: File) => {
    const fd = new FormData(); fd.append("kind", kind); fd.append("file", file);
    return fetch(`/api/projects/${id}/upload-audio`, { method: "POST", body: fd }).then(j<Project>);
  },
};

export const fileUrl = (pid: string, rel: string, download = false) =>
  `/api/projects/${pid}/file/${rel}${download ? (rel.includes("?") ? "&" : "?") + "download=true" : ""}`;

export function uploadProject(name: string, file: File, model: string, onProgress: (p: number) => void): Promise<Project> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append("name", name); fd.append("file", file); fd.append("model", model); fd.append("auto", "true");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      try {
        const b = JSON.parse(xhr.responseText);
        xhr.status < 300 ? resolve(b) : reject(new Error(b.detail || xhr.statusText));
      } catch { reject(new Error(xhr.statusText)); }
    };
    xhr.onerror = () => reject(new Error("Bağlantı hatası"));
    xhr.open("POST", "/api/projects");
    xhr.send(fd);
  });
}
