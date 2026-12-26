export type TimelineGlyphName = 'idle' | 'alarm' | 'blocked' | 'reroute' | 'complete' | 'start' | 'pause' | 'resume' | 'stop' | 'next' | 'review' | 'movement' | 'observation' | 'decision' | 'control' | 'dockOpen' | 'dockClose' | 'chevron' | 'log' | 'save' | 'training'

type Props = { name: TimelineGlyphName; size?: number; primary?: string; accent?: string }
export default function TimelineGlyph({ name, size = 18, primary = 'currentColor', accent = primary }: Props) {
  return <svg className="timeline-glyph" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={primary} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name === 'idle' && <><path d="M3 20V11L8 4h8l5 7v9"/><path stroke={accent} d="m7 13 3 3 7-7"/></>}
    {name === 'alarm' && <><path d="M4 18h16M7 18v-7a5 5 0 0 1 10 0v7M10 21h4"/><path stroke={accent} d="M12 2v2M3 6l2 2M21 6l-2 2M10 11v4M14 11v4"/></>}
    {name === 'blocked' && <><path d="M3 21V9l4-5h10l4 5v12"/><path stroke={accent} d="M5 12h14M5 17h14m-12-5 5 5 5-5"/></>}
    {name === 'reroute' && <><path stroke={accent} d="M4 21v-7h8V5m-4 4 4-4 4 4"/><path d="M12 14h8v-4m-3 3 3-3 3 3"/></>}
    {name === 'complete' && <><path d="M5 21V3"/><path stroke={accent} d="M5 4h14l-4 5 4 5H5"/></>}
    {name === 'start' && <path d="M7 4v16l13-8Z"/>}
    {name === 'pause' && <><path d="M7 4h3v16H7zM14 4h3v16h-3z"/></>}
    {name === 'resume' && <><path d="M3 5v14m4-14 13 7-13 7Z"/></>}
    {name === 'stop' && <rect x="5" y="5" width="14" height="14" rx="0"/>}
    {name === 'next' && <><path d="M5 4v16l11-8ZM19 4v16"/></>}
    {name === 'review' && <><path d="M4 5v5h5M4 10a8 8 0 1 1 1 7M12 7v5l4 2"/></>}
    {name === 'movement' && <><path d="M8 3 6 7l2 5 3-1 1-4-2-4ZM16 12l-3 3 1 5 4 1 2-4-1-4Z"/></>}
    {name === 'observation' && <><path d="M8 5H5v16h14V5h-3M8 3h8v4H8z"/><path stroke={accent} d="m8 14 3 3 5-6"/></>}
    {name === 'decision' && <><path d="M12 3 3 12l9 9 9-9Z"/><path stroke={accent} d="M9 15V9h6m-3-3 3 3-3 3"/></>}
    {name === 'control' && <><path d="M4 6h16M4 12h16M4 18h16"/><path stroke={accent} d="M8 3v6m8 0v6m-5 0v6"/></>}
    {(name === 'dockOpen' || name === 'dockClose') && <><rect x="3" y="4" width="18" height="16"/><path d="M3 15h18"/>{name === 'dockOpen' ? <path d="m9 12 3-3 3 3"/> : <path d="m9 9 3 3 3-3"/>}</>}
    {name === 'chevron' && <path d="m6 9 6 6 6-6"/>}
    {name === 'log' && <><path d="M4 4h3v16H4M10 6h10M10 12h10M10 18h10"/></>}
    {name === 'save' && <><path d="M4 3h13l3 3v15H4ZM8 3v7h8V3M8 21v-7h8v7"/></>}
    {name === 'training' && <><path d="M3 16h18v3H3zM5 16v-3a7 7 0 0 1 5-7m4 0a7 7 0 0 1 5 7v3M10 13V4h4v9"/></>}
  </svg>
}
