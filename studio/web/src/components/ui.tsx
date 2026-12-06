import React from "react";

export function Slider({ label, value, min = -100, max = 100, step = 1, onChange, suffix = "" }:
  { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <div className="slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)}
        onDoubleClick={() => onChange(min < 0 ? 0 : min)} />
      <b>{Number.isInteger(step) ? value : value.toFixed(2)}{suffix}</b>
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([k, l]) => <button key={k} className={value === k ? "on" : ""} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

export function Card({ title, right, children }: { title: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return <div className="card"><h3>{title}{right && <span className="r">{right}</span>}</h3>{children}</div>;
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: [T, string][]; onChange: (v: T) => void }) {
  return <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={"tab" + (value === k ? " on" : "")} onClick={() => onChange(k)}>{l}</button>)}</div>;
}

export function Copy({ text, label = "Kopyala" }: { text: string; label?: string }) {
  const [ok, setOk] = React.useState(false);
  return <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? "Kopyalandı ✓" : label}</button>;
}
