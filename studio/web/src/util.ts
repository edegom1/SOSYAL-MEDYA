import type { Cut, Project } from "./types";

export const fmt = (t: number | null | undefined, ms = true) => {
  if (t == null || isNaN(t)) return "–";
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${(ms ? s.toFixed(1) : Math.floor(s).toString()).padStart(ms ? 4 : 2, "0")}`;
};
export const fmtBytes = (b: number) => (b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : (b / 1024).toFixed(0) + " KB");

export function deepMerge(a: any, b: any): any {
  if (Array.isArray(b) || typeof b !== "object" || b === null) return b;
  const out: any = { ...(a || {}) };
  for (const k of Object.keys(b)) out[k] = typeof b[k] === "object" && b[k] !== null && !Array.isArray(b[k]) ? deepMerge(a?.[k], b[k]) : b[k];
  return out;
}

export function keepSegments(duration: number, cuts: Cut[]): [number, number][] {
  const acc = cuts.filter((c) => c.status === "accepted").map((c) => [Math.max(0, c.start), Math.min(duration, c.end)] as [number, number])
    .filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]);
  const merged: [number, number][] = [];
  for (const [a, b] of acc) {
    if (merged.length && a <= merged[merged.length - 1][1] + 0.02) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], b);
    else merged.push([a, b]);
  }
  const keeps: [number, number][] = [];
  let pos = 0;
  for (const [a, b] of merged) { if (a - pos >= 0.05) keeps.push([pos, a]); pos = Math.max(pos, b); }
  if (duration - pos >= 0.05) keeps.push([pos, duration]);
  return keeps.length ? keeps : [[0, duration]];
}

/** kaynak zamanı → çıktı zamanı (kesimler düşülmüş) */
export function toOut(t: number, keeps: [number, number][]): number | null {
  let off = 0;
  for (const [a, b] of keeps) {
    if (t >= a - 1e-6 && t <= b + 1e-6) return off + (t - a);
    if (t < a) return null;
    off += b - a;
  }
  return null;
}
export const outDuration = (keeps: [number, number][]) => keeps.reduce((s, [a, b]) => s + b - a, 0);

export function framePlan(p: Project) {
  const a = p.analysis;
  if (!a) return { mode: "crop", crop_x: 0.5, zoom: 1 };
  const ratio = a.width / a.height, target = 9 / 16;
  let mode = p.frame.mode;
  if (mode === "auto") mode = Math.abs(ratio - target) / target < 0.04 ? "crop" : "blur";
  let cx = p.frame.crop_x;
  if (p.frame.auto_face && a.face_center_x != null && (p.frame.mode === "crop" || p.frame.mode === "auto")) cx = a.face_center_x;
  return { mode, crop_x: cx, zoom: p.frame.zoom || 1 };
}

export const FONT_FAMILY: Record<string, string> = {
  montserrat: "'EKS Montserrat XB'", montserrat_semi: "'EKS Montserrat SB'", oswald: "'EKS Oswald'", bebas: "'EKS Bebas'",
  anton: "'EKS Anton'", playfair: "'EKS Playfair'", playfair_italic: "'EKS Playfair It'", caveat: "'EKS Caveat'",
};

export function trUpper(s: string) {
  return s.replace(/i/g, "İ").replace(/ı/g, "I").toUpperCase();
}

export function accentTokens(raw: string): { w: string; acc: boolean }[] {
  const out: { w: string; acc: boolean }[] = [];
  let on = false;
  for (const tok of raw.split(/\s+/).filter(Boolean)) {
    const st = tok.startsWith("*");
    if (st) on = true;
    out.push({ w: tok.replace(/\*/g, ""), acc: on });
    if (tok.endsWith("*") && (tok.length > 1 || !st)) on = false;
  }
  return out;
}
