import { useState } from 'react'
import type { Page, TrainingSession, TrainingEvent } from './types'
import type { DrillPhase } from '../types'
import { activeTime } from './model'
import { Button, Modal } from './ui'
import { PHASES } from '../types'
import { DockHandle, type DrillDock } from './DrillDock'
import TimelineGlyph from './TimelineGlyph'
import { EVENT_KIND, PHASE_LABEL, eventGlyph, phaseState, timelineTime } from './timelinePresentation'

type Selection = { sessionId: string; eventId: string } | { sessionId: string; phase: DrillPhase }

export function SystemTimeline({ session, page, now, expanded, onToggleExpanded, onStartPause, onNext, onEnd, onReview, dock }: {
  dock: DrillDock
  session: TrainingSession | null; page: Page; now: number
  expanded: boolean; onToggleExpanded: () => void
  onStartPause: () => void; onNext: () => void; onEnd: () => void; onReview: () => void
}) {
  const [selection, setSelection] = useState<Selection | null>(null)
  const running = session?.status === 'running'
  const interactive = page === 'Drill' && session?.earlierRecord === null && session.status !== 'complete'
  const collapsed = dock.timeline === 32
  const events = session?.events ?? []
  const selected = selection?.sessionId === session?.id ? selection : null
  const selectedEvent = selected && 'eventId' in selected ? events.find(e => e.id === selected.eventId) : undefined
  const selectedPhase = selected && 'phase' in selected ? selected.phase : undefined
  const inspect = (event: TrainingEvent) => { if (session) setSelection({ sessionId: session.id, eventId: event.id }) }
  const eventTone = (event: TrainingEvent) => event.success === false || (event.kind === 'phase' && event.phase === 'blocked') ? 'is-danger' : event.kind === 'phase' && event.phase === 'alarm' ? 'is-hazard' : ''
  return <section className={'timeline-editor sys-timeline timeline-v2' + (collapsed ? ' dock-timeline-collapsed' : '')} aria-label="Exercise timeline">
    {!collapsed && <DockHandle label="Resize timeline" axis="y" sign={-1} value={dock.timeline} min={76} max={dock.timelineMax} onChange={dock.setTimeline} onReset={() => dock.setTimeline(76)} />}
    <div className="timeline-toolbar">
      <span className="timeline-title"><TimelineGlyph name="log" />{page === 'Drill' ? 'Exercise timeline' : 'Active drill record'}</span>
      <div className="playback-controls" role="group" aria-label="Drill controls">
        <Button tone="tool" title="Open drill review" aria-label="Open drill review" disabled={!events.length} onClick={onReview}><TimelineGlyph name="review" /></Button>
        <span className="timeline-tool-divider" />
        <Button tone="tool" title={running ? 'Pause drill' : 'Start or resume drill'} aria-label={running ? 'Pause drill' : 'Start or resume drill'} disabled={!interactive} onClick={onStartPause}><TimelineGlyph name={running ? 'pause' : session?.status === 'paused' ? 'resume' : 'start'} /></Button>
        <Button tone="tool" title="Introduce next event" aria-label="Introduce next event" disabled={!interactive || !running || session?.phase === 'reroute'} onClick={onNext}><TimelineGlyph name="next" /></Button>
        <Button tone="tool" title="End current drill" aria-label="End current drill" disabled={!interactive || session?.status === 'ready'} onClick={onEnd}><TimelineGlyph name="stop" /></Button>
      </div>
      <div className="sys-timeline-end"><span className="frame-readout" aria-label="Active exercise time">{timelineTime(session ? activeTime(session, now) : 0)}</span>
        <Button tone="tool" title={collapsed ? 'Restore timeline' : 'Collapse timeline'} aria-label={collapsed ? 'Restore timeline' : 'Collapse timeline'} aria-expanded={!collapsed} aria-controls="drill-timeline-track" onClick={dock.toggleTimeline}><TimelineGlyph name={collapsed ? 'dockOpen' : 'dockClose'} size={16} /></Button>
        <Button tone="tool" disabled={dock.timelineMax < 120} title={expanded ? 'Hide event log' : 'Show event log'} aria-label={expanded ? 'Hide event log' : 'Show event log'} aria-expanded={expanded} aria-controls="recent-drill-events" className={expanded ? 'expanded' : ''} onClick={onToggleExpanded}><TimelineGlyph name="chevron" size={16} /></Button>
      </div>
    </div>
    <div className="timeline-phase-scroll" id="drill-timeline-track" hidden={collapsed}>
      <div className="timeline-phase-track">{PHASES.map((phase, index) => {
        const { event, reached, current } = phaseState(session, phase)
        const previousReached = index > 0 && phaseState(session, PHASES[index - 1]).reached
        const nextReached = index < PHASES.length - 1 && phaseState(session, PHASES[index + 1]).reached
        const accent = !reached && !current ? '#87939c' : phase === 'blocked' ? '#e18b77' : current ? '#e69537' : '#8db9dc'
        const time = event ? timelineTime(event.atMs) : phase === 'idle' && session ? '00:00:00' : null
        const title = PHASE_LABEL[phase] + (time ? ' - ' + time : current ? ' - timestamp not recorded' : ' - not reached')
        return <div className="timeline-phase-step" key={phase}>
          <div className="timeline-phase-line" aria-hidden="true"><span className={reached && previousReached ? 'reached' : ''} /><span className={reached && nextReached ? 'reached' : ''} /></div>
          <button type="button" className={'timeline-phase-button' + (current ? ' is-current' : reached ? ' is-reached' : ' is-upcoming')}
            title={title} aria-label={title} aria-current={current ? 'step' : undefined} disabled={!session || (!reached && !current)}
            onClick={() => event ? inspect(event) : session && setSelection({ sessionId: session.id, phase })}>
            <span className="timeline-phase-symbol"><TimelineGlyph name={phase} size={20} accent={accent} /></span>
            <span className="timeline-phase-caption"><strong>{PHASE_LABEL[phase]}</strong><small>{time ?? '\u2014'}</small></span>
          </button>
        </div>
      })}</div>
    </div>
    <div className="timeline-event-log" id="recent-drill-events" hidden={!expanded || collapsed}>
      <table aria-label="Chronological exercise event log">
        <thead><tr><th scope="col" className="event-time">Time</th><th scope="col">Event log <span className="event-count">({events.length})</span></th><th scope="col" className="event-type">Type</th></tr></thead>
        <tbody>{events.map(event => <tr key={event.id} className={eventTone(event)} onClick={() => inspect(event)}>
          <td className="event-time">{timelineTime(event.atMs)}</td><td><button type="button" className="timeline-event-open" onClick={e => { e.stopPropagation(); inspect(event) }} title={'Inspect ' + event.title}><TimelineGlyph name={eventGlyph(event)} size={17} /><span>{event.title}</span></button></td><td className="event-type">{EVENT_KIND[event.kind]}</td>
        </tr>)}</tbody>
      </table>
      {!events.length && <p className="timeline-empty">No events recorded{session ? ' yet.' : '. Prepare a drill to begin.'}</p>}
    </div>
    {(selectedEvent || selectedPhase) && <Modal title={selectedEvent?.title ?? PHASE_LABEL[selectedPhase!]} onClose={() => setSelection(null)}>
      <div className="timeline-record-detail">
        {selectedEvent ? <>
          <div className={'timeline-detail-heading ' + eventTone(selectedEvent)}><TimelineGlyph name={eventGlyph(selectedEvent)} size={28}/><span>{EVENT_KIND[selectedEvent.kind]} record</span></div>
          <dl><div><dt>Active time</dt><dd>{timelineTime(selectedEvent.atMs)}</dd></div><div><dt>Phase</dt><dd>{PHASE_LABEL[selectedEvent.phase]}</dd></div><div><dt>Actor</dt><dd>{selectedEvent.actor || 'Not recorded'}</dd></div><div><dt>Result</dt><dd>{selectedEvent.success === null ? 'Not applicable' : selectedEvent.success ? 'Successful' : 'Unsuccessful'}</dd></div></dl>
          <p>{selectedEvent.detail || 'No additional detail recorded.'}</p>
        </> : <><p>{selectedPhase === 'idle' ? 'Ready is the starting state of the exercise. It is not a separately recorded event.' : 'The session reports this phase, but no matching timestamped event was recorded.'}</p></>}
        <div className="timeline-detail-actions"><Button onClick={() => setSelection(null)}>Close</Button><Button onClick={() => { setSelection(null); onReview() }} disabled={!events.length}>Open drill review</Button></div>
      </div>
    </Modal>}
  </section>
}
