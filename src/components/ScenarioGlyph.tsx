import type { ScenarioKind } from '../types'

type Props = {
  hazard: ScenarioKind
  size?: number
  primary?: string
  accent?: string
  monochrome?: boolean
  label?: string
}

// Hazard identity is independent of severity. Contexts can override either colour.
const accents: Record<ScenarioKind, string> = {
  fire: '#E69537',
  rockfall: '#E8B66A',
  ventilation: '#8DB9DC',
}

export default function ScenarioGlyph({ hazard, size = 24, primary, accent, monochrome = false, label }: Props) {
  const structure = primary ?? 'var(--scenario-glyph-primary, #C2CDD6)'
  const detail = monochrome ? structure : accent ?? `var(--scenario-glyph-accent, ${accents[hazard]})`
  return <svg className="scenario-hazard-glyph" xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 32 32" width={size} height={size} fill="none"
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
    {hazard === 'fire' && <>
      <path d="M2 27h5m18 0h5M4 23l4-10 5-2 3-5 6 5 4 2 3 10" stroke={structure} />
      <path d="M16 13c1 4-3 5-3 8-1-1-2-2-2-3-2 3-2 5-1 7 1 3 4 4 6 4 4 0 7-3 7-6 0-3-2-5-3-6 0 2-1 3-2 3 1-3 0-5-2-7Z" stroke={detail} />
    </>}
    {hazard === 'rockfall' && <>
      <path d="M21 10h4l5 16h-4" stroke={structure} />
      <path d="M5 7v4m6-7v5m7-7v4" stroke={detail} />
      <path d="m3 26 4-6 5-2 6 5 1 4H3Zm17 1 3-4 4 1 2 3h-9ZM14 12l4-2 4 4-2 5-5-1-2-3Z" stroke={detail} />
    </>}
    {hazard === 'ventilation' && <>
      <path d="M2 10h5v12H2m28-12h-5v12h5M9 9a10 10 0 0 1 15 1M23 23a10 10 0 0 1-15-1" stroke={structure} />
      <path d="M15 15c-4-1-6-5-4-7 2-2 5 0 6 4l-2 3Zm3 1c3-3 7-3 8 0s-2 5-6 4l-2-4Zm-2 3c1 4-1 8-4 7-3-1-3-4 0-7h4Z" fill={detail} />
      <circle cx="16" cy="16" r="1.4" fill={structure} />
      <path d="M7 27 26 6" stroke={detail} strokeWidth={2.6} />
    </>}
  </svg>
}
