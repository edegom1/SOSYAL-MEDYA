export type Cut = {
  id: string; start: number; end: number; kind: string; reason: string; detail?: string;
  confidence?: string; status: "pending" | "accepted" | "rejected"; origin: "auto" | "manual";
};
export type Word = { w: string; s: number; e: number; p?: number };
export type Segment = { start: number; end: number; text: string; words: Word[]; confidence: number };
export type Cue = { id: string; start: number; end: number; text: string; words?: Word[] };
export type Look = Record<string, any> & { preset: string; intensity: number };
export type Job = {
  id: string; project_id: string; kind: string; label: string; status: "bekliyor" | "calisiyor" | "bitti" | "hata";
  progress: number; message: string; error: string | null; result: any;
};
export type QC = { passed: boolean; checks: { name: string; status: "ok" | "warn" | "fail"; value: any }[]; lufs: number; true_peak: number };
export type Render = { id: string; file: string; created_at: string; duration: number; size_bytes: number; qc: QC };
export type DirectorItem = { question: string; verdict: string; detail: string; level: "iyi" | "uyari" | "bilgi"; t: number | null };

export type Project = {
  id: string; name: string; created_at: string; updated_at: string; status: string;
  source: { filename: string; stored_name: string; size: number; sha256: string } | null;
  analysis: any | null;
  transcript: { model: string; segments: Segment[]; word_count: number; words_per_minute: number; speech_seconds: number } | null;
  director: { items: DirectorItem[]; themes: Record<string, { label: string; hits: string[] }> } | null;
  edit: { cuts: Cut[] };
  frame: { mode: string; crop_x: number; zoom: number; auto_face: boolean; watermark: { enabled: boolean; x: number; y: number; w: number; h: number; source?: string } };
  look: Look;
  audio: any;
  subtitles: { enabled: boolean; mode: string; cues: Cue[]; style: any };
  hook: any;
  outro: any;
  cover: any;
  publish: any;
  export: { quality: string; fade_out_video: boolean };
  renders: Render[];
};

export type Health = {
  version: string; ffmpeg: string; whisper: boolean; models: Record<string, string>; downloaded_models: string[];
  default_model: string; channel: { name: string; handle: string }; fonts: Record<string, string>;
  presets: Record<string, any>; ambience: Record<string, string>; cover_templates: Record<string, string>;
};
