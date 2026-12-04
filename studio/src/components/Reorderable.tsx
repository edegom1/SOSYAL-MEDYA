import { useRef, useState, type ReactNode } from 'react'
import { Icon } from './ui'

interface Props<T extends { id: string }> {
  items: T[]
  onMove: (from: number, to: number) => void
  render: (item: T, index: number, handle: ReactNode) => ReactNode
  className?: string
}

/** HTML5 sürükle-bırak + klavye/dokunmatik için yukarı/aşağı düğmeleri. */
export function Reorderable<T extends { id: string }>({ items, onMove, render, className }: Props<T>) {
  const [drag, setDragState] = useState<number | null>(null)
  const dragRef = useRef<number | null>(null)
  const setDrag = (v: number | null) => { dragRef.current = v; setDragState(v) }
  const [over, setOver] = useState<number | null>(null)
  return (
    <div className={className}>
      {items.map((it, i) => (
        <div key={it.id} className={'dnd' + (drag === i ? ' dragging' : '') + (over === i && drag !== null && drag !== i ? ' over' : '')}
          draggable onDragStart={(e) => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)) }}
          onDragEnter={(e) => e.preventDefault()}
          onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(i) }}
          onDrop={(e) => { e.preventDefault(); const from = dragRef.current; if (from !== null) onMove(from, i); setDrag(null); setOver(null) }}
          onDragEnd={() => { setDrag(null); setOver(null) }}>
          {render(it, i, (
            <span className="handle" title="Sürükleyerek sırala">
              <Icon name="grip" size={16} />
              <button className="mini" aria-label="Yukarı taşı" disabled={i === 0} onClick={() => onMove(i, i - 1)}><Icon name="up" size={13} /></button>
              <button className="mini" aria-label="Aşağı taşı" disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)}><Icon name="down" size={13} /></button>
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
