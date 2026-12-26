import { useEffect, useRef, useState } from 'react'

export type DockLayout = { left: number; right: number; leftOpen: boolean; rightOpen: boolean; timeline: number; lastTimeline: number }
export const DEFAULT_DOCK: DockLayout = { left: 235, right: 340, leftOpen: true, rightOpen: true, timeline: 76, lastTimeline: 76 }
const KEY = 'minesafe.drill.dock.v1'
const clamp = (n: number, min: number, max: number) => Math.round(Math.min(Math.max(n, min), Math.max(min, max)))
const finite = (n: unknown, fallback: number) => typeof n === 'number' && Number.isFinite(n) ? n : fallback
function loadLayout(storageKey: string): DockLayout {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey) || '{}')
    return { left: clamp(finite(raw.left, 235), 180, 480), right: clamp(finite(raw.right, 340), 310, 580),
      leftOpen: raw.leftOpen !== false, rightOpen: raw.rightOpen !== false,
      timeline: raw.timeline === 32 ? 32 : clamp(finite(raw.timeline, 76), 76, 320),
      lastTimeline: clamp(finite(raw.lastTimeline, 76), 76, 320) }
  } catch { return { ...DEFAULT_DOCK } }
}

export function fitDock(layout: DockLayout, width: number, height: number, focus: boolean) {
  const compact = width < 960
  const leftOpen = layout.leftOpen && !focus
  const rightOpen = layout.rightOpen && !focus
  // Reserve space for the permanent tool rail, dividers and viewport.
  const budget = Math.max(490, width - 42 - 12 - 300)
  const rightMinimum = rightOpen ? 310 : 44
  const leftMax = Math.min(480, budget - rightMinimum)
  const left = leftOpen ? clamp(layout.left, 180, leftMax) : 0
  const rightMax = Math.min(580, budget - left)
  const right = rightOpen ? clamp(layout.right, 310, rightMax) : 44
  const timelineMax = Math.max(76, Math.min(320, height - (width <= 720 ? 127 : 95) - 24 - 220))
  const timeline = focus || layout.timeline === 32 ? 32 : clamp(layout.timeline, 76, timelineMax)
  return { compact, leftOpen, rightOpen, left, right, leftMax: Math.max(180, Math.min(480, budget - right)),
    rightMax: Math.max(310, Math.min(580, budget - left)), timeline, timelineMax }
}

export function useDrillDock(storageKey = KEY) {
  const [layout, setLayout] = useState(() => loadLayout(storageKey))
  const [focus, setFocus] = useState(false)
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }))
  useEffect(() => {
    const resize = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(layout)) } catch { /* Layout remains usable without storage. */ } }, [layout, storageKey])
  const fitted = fitDock(layout, size.width, size.height, focus)
  const update = (patch: Partial<DockLayout>) => setLayout(current => ({ ...current, ...patch }))
  const toggleLeft = () => { if (focus) { setFocus(false); update({ leftOpen: true }) } else setLayout(s => ({ ...s, leftOpen: !s.leftOpen })) }
  const toggleRight = () => { if (focus) { setFocus(false); update({ rightOpen: true }) } else setLayout(s => ({ ...s, rightOpen: !s.rightOpen })) }
  const openRight = () => { setFocus(false); update({ rightOpen: true }) }
  const setTimeline = (height: number) => { setFocus(false); const next = clamp(height, 76, fitted.timelineMax); update({ timeline: next, lastTimeline: next }) }
  const toggleTimeline = () => {
    if (focus) { setFocus(false); update({ timeline: layout.lastTimeline }); return }
    setLayout(s => s.timeline === 32 ? { ...s, timeline: s.lastTimeline } : { ...s, timeline: 32, lastTimeline: s.timeline })
  }
  const toggleExpanded = () => { setFocus(false); const next = fitted.timeline >= 120 ? 76 : Math.min(210, fitted.timelineMax); update({ timeline: next, lastTimeline: next }) }
  const reset = () => { setFocus(false); setLayout({ ...DEFAULT_DOCK }) }
  return { ...fitted, focus, toggleFocus: () => setFocus(v => !v), toggleLeft, toggleRight, openRight, reset,
    resizeLeft: (n: number) => update({ left: clamp(n, 180, fitted.leftMax) }),
    resizeRight: (n: number) => update({ right: clamp(n, 310, fitted.rightMax) }),
    setTimeline, toggleTimeline, toggleExpanded }
}
export type DrillDock = ReturnType<typeof useDrillDock>

type HandleProps = { label: string; axis: 'x' | 'y'; value: number; min: number; max: number; sign?: 1 | -1; onChange: (n: number) => void; onReset: () => void; className?: string }
export function DockHandle({ label, axis, value, min, max, sign = 1, onChange, onReset, className = '' }: HandleProps) {
  const drag = useRef<{ id: number; origin: number; value: number } | null>(null)
  const coordinate = (e: { clientX: number; clientY: number }) => axis === 'x' ? e.clientX : e.clientY
  return <div role="separator" aria-label={label} aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={clamp(value, min, max)} tabIndex={0}
    title={label + ' · drag or use arrow keys; double-click to reset'} className={'dock-handle dock-handle-' + axis + ' ' + className}
    onPointerDown={e => { if (e.button !== 0 || drag.current) return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, origin: coordinate(e), value } }}
    onPointerMove={e => { const start = drag.current; if (start?.id === e.pointerId) onChange(clamp(start.value + sign * (coordinate(e) - start.origin), min, max)) }}
    onPointerUp={e => { if (drag.current?.id === e.pointerId) { drag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId) } }}
    onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }}
    onDoubleClick={onReset}
    onKeyDown={e => { const delta = e.shiftKey ? 40 : 10; const negative = axis === 'x' ? 'ArrowLeft' : 'ArrowUp'; const positive = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
      if (e.key === negative || e.key === positive) { e.preventDefault(); onChange(clamp(value + sign * (e.key === negative ? -delta : delta), min, max)) }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); onChange(e.key === 'Home' ? min : max) }
      else if (e.key === 'Enter') { e.preventDefault(); onReset() }
    }} />
}
