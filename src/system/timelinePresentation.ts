import type { DrillPhase } from '../types'
import type { TrainingEvent, TrainingSession } from './types'
import type { TimelineGlyphName } from './TimelineGlyph'

export const PHASE_LABEL: Record<DrillPhase, string> = {
  idle: 'Ready', alarm: 'Alarm', blocked: 'Route loss', reroute: 'Reroute', complete: 'End',
}
export const EVENT_KIND: Record<TrainingEvent['kind'], string> = {
  phase: 'Phase', decision: 'Decision', movement: 'Movement', control: 'Control', observation: 'Observation',
}
export function timelineTime(ms: number): string {
  const seconds = Math.floor(Math.max(0, Number.isFinite(ms) ? ms : 0) / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}
export function recordedPhase(session: TrainingSession | null, phase: DrillPhase) {
  return session?.events.find(e => e.phase === phase && (e.kind === 'phase' || (phase === 'complete' && e.kind === 'control' && e.title === 'Exercise ended')))
}
export function phaseState(session: TrainingSession | null, phase: DrillPhase) {
  const event = recordedPhase(session, phase)
  return { event, reached: Boolean(session && (phase === 'idle' || event)), current: session?.phase === phase }
}
export function eventGlyph(event: TrainingEvent): TimelineGlyphName {
  if (event.kind === 'phase') return event.phase
  if (event.kind !== 'control') return event.kind
  switch (event.title) {
    case 'Drill paused': return 'pause'
    case 'Drill resumed': return 'resume'
    case 'Exercise ended': return 'stop'
    case 'Drill started': return 'start'
    default: return 'control'
  }
}
