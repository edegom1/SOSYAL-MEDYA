import React, { useState } from "react";
import Player from "./Player";
import Timeline from "./Timeline";

export type WsCtx = { selected: string | null; setSelected: (id: string | null) => void; range: [number, number] | null; setRange: (r: [number, number] | null) => void };

export default function Workspace({ children }: { children: (c: WsCtx) => React.ReactNode }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const c = { selected, setSelected, range, setRange };
  return (
    <div className="ws">
      <div className="stage"><Player /></div>
      <div className="insp">{children(c)}</div>
      <div className="tl"><Timeline selected={selected} onSelect={setSelected} range={range} onRange={setRange} /></div>
    </div>
  );
}
