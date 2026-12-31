import { ShortcutSettings } from './ShortcutSettings'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ReplayViewport } from './ReplayViewport'
import { DebriefSectionPlan } from './DebriefSectionPlan'
import { readLocalMines, MINE_LIBRARY_KEY } from '../mine/mineLibrary'
import { compileMine } from '../mine/compiler'
import { makeScenario } from './model'
import Icon from '../components/Icon'
import type { Preferences, TrainingData, TrainingSession } from './types'
import { ACTION_NAMES, OBSERVATION_NAMES } from './types'
import { drillScore, duration } from './model'
import { download, downloadBackup, downloadSession, sessionsCsv } from './io'
import { mergeData, parseBackup } from './validation'
import { Badge, Button, dateLabel, Empty, Errors, Field, Modal } from './ui'

export function Debrief({ session, data, onNotes, onRepeat, onFollowUp, sectionId, onSectionChange }: { session: TrainingSession | null; data: TrainingData; sectionId:string; onSectionChange:(id:string)=>void;
  onNotes: (notes: string) => void; onRepeat: () => void; onFollowUp: () => void }) {
  const [time, setTime] = useState(session?.elapsedMs ?? -1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [notes, setNotes] = useState(session?.notes ?? '')
  const [filter, setFilter] = useState('all')
  const [panel, setPanel] = useState('results')
  const [inspectorOpen, setInspectorOpen] = useState(false)
  const [library,setLibrary]=useState(readLocalMines)
  useEffect(()=>{
    const refresh=()=>setLibrary(readLocalMines())
    const storage=(e:StorageEvent)=>{if(e.key===MINE_LIBRARY_KEY||e.key===null)refresh()}
    window.addEventListener('storage',storage);window.addEventListener('focus',refresh)
    return()=>{window.removeEventListener('storage',storage);window.removeEventListener('focus',refresh)}
  },[])
  const selectedSection=library.data.projects.find(p=>p.id===sectionId)
  const preview=useMemo(()=>{
    if(!sectionId)return {mine:null,error:''}
    if(!selectedSection)return {mine:null,error:library.error??'Saved section not found. Select another section.'}
    try{return {mine:compileMine(selectedSection),error:''}}catch(e){return {mine:null,error:e instanceof Error?e.message:String(e)}}
  },[sectionId,selectedSection,library.error])
  const inspectionScenario=useMemo(()=>session?.scenario??data.scenarios[0]??makeScenario('fire',0),[session?.scenario,data.scenarios])
  const last = useRef(0)
  useEffect(() => { setTime(session?.elapsedMs ?? -1); setNotes(session?.notes ?? ''); setPlaying(false); setPanel('results') }, [session?.id])
  useEffect(() => {
    if (!playing || !session || sectionId) return
    last.current = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now(), delta = now - last.current; last.current = now
      setTime(current => Math.min(session.elapsedMs, Math.max(0, current) + delta * speed))
    }, 100)
    return () => window.clearInterval(timer)
  }, [playing, speed, session?.id, sectionId])
  useEffect(() => { if (session && time >= session.elapsedMs) setPlaying(false) }, [time, session?.elapsedMs])
  const selector=<label className="shaft-selector debrief-section-selector" title={library.error??'Switch between recorded replay and saved section inspection'}>Shaft / tunnel<select aria-label="Select Debrief shaft or tunnel" value={sectionId} onChange={e=>{setPlaying(false);onSectionChange(e.target.value)}}><option value="">Training section (recorded replay)</option>{library.data.projects.map(p=><option key={p.id} value={p.id}>{p.name} / v{p.version}</option>)}{sectionId&&!selectedSection&&<option value={sectionId}>Section unavailable</option>}{library.error&&<option value="__library-error" disabled>{library.error}</option>}</select></label>
  const workspaceSelector=<><span className="mxr-compact-title" title={sectionId?'Saved section / inspection only':session?.scenario.title??'No recorded drill'}>Debrief</span>{selector}<div className="mxr-compact-record-actions"><Button tone="tool" icon="download" title="Export record" aria-label="Export record" disabled={!!sectionId||!session} onClick={()=>{if(session&&!sectionId)downloadSession(session)}}/><Button tone="tool" icon="play_arrow" title="Repeat drill" aria-label="Repeat drill" disabled={!!sectionId||!session} onClick={()=>{if(session&&!sectionId)onRepeat()}}/></div></>
  if(sectionId)return <div className="sys-debrief debrief-workspace-v1 debrief-section-inspection mxr-debrief-compact sys-review-focused">
    <div className="sys-review-body"><section className="sys-replay-scene mxr-wb-replay" aria-label="Section inspection">
      <DebriefSectionPlan key={sectionId+':'+(selectedSection?.version??0)} mine={preview.mine} selector={workspaceSelector} scenario={inspectionScenario} error={preview.error}/>
      <div className="sys-replay-controls mxr-inspection-transport" aria-label="Replay controls / no recorded simulation"><div className="sys-replay-transport"><Button tone="tool" icon="first_page" title="Inspect baseline" disabled/><Button tone="tool" icon="skip_previous" title="Previous recorded event" disabled/><Button tone="tool" icon="play_arrow" title="Play replay" disabled/><Button tone="tool" icon="skip_next" title="Next recorded event" disabled/></div><input aria-label="Replay time" type="range" min={0} max={1} value={0} disabled readOnly/><span>No recorded simulation</span><select aria-label="Replay speed" disabled value={1}><option value={1}>1x</option></select></div>
    </section></div>
  </div>
  if (!session) return <div className="sys-debrief debrief-workspace-v1"><header className="sys-review-heading"><div className="sys-review-title"><h1>Debrief</h1><span>No recorded drill selected</span></div></header><section className="debrief-empty-replay"><header className="editor-header">{selector}</header><Empty icon="fact_check" title="No drill selected">Open a saved drill to replay its events, or select a saved section to inspect its geometry.</Empty></section></div>
  const score = drillScore(session)
  const events = session.events.filter(e => filter === 'all' || e.kind === filter)
  const currentEvent = [...events].reverse().find(event => event.atMs <= time)?.id
  const inspect = (at: number) => { setTime(at); setPlaying(false) }
  const previous = [...session.events].reverse().find(event => event.atMs < time)
  const next = session.events.find(event => event.atMs > time)
  const people = session.participants.map(p => p.name).join(', ')
  const tabs = [['results', 'Results'], ['events', 'Events'], ['notes', 'Notes']]

  return <div className={'sys-debrief debrief-workspace-v1 mxr-debrief-compact' + (inspectorOpen ? '' : ' sys-review-focused')}>
    <div className="sys-review-body">
      <section className="sys-replay-scene mxr-wb-replay" aria-label="Drill replay">
        <ReplayViewport key={session.id} selector={workspaceSelector} session={session} time={time} preferences={data.preferences} onInspect={inspect} inspectorOpen={inspectorOpen} onToggleInspector={()=>setInspectorOpen(v=>!v)}/>
        <div className="sys-replay-controls" aria-label="Replay controls">
          <div className="sys-replay-transport">
            <Button tone="tool" icon="first_page" title="Inspect baseline" onClick={() => inspect(-1)} />
            <Button tone="tool" icon="skip_previous" title="Previous recorded event" onClick={() => inspect(previous?.atMs ?? -1)} />
            <Button tone="tool" icon={playing ? 'pause' : 'play_arrow'} title={playing ? 'Pause replay' : 'Play replay'} disabled={!session.events.length || !session.elapsedMs}
              onClick={() => { if (!playing && time >= session.elapsedMs) setTime(0); setPlaying(!playing) }} />
            <Button tone="tool" icon="skip_next" title="Next recorded event" onClick={() => inspect(next?.atMs ?? session.elapsedMs)} />
          </div>
          <input aria-label="Replay time" type="range" min={-1} max={Math.max(1, session.elapsedMs)} step={1} value={time} onChange={e => inspect(Number(e.target.value))} />
          <span>{duration(Math.max(0, time))} / {duration(session.elapsedMs)}</span>
          <select aria-label="Replay speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>{[0.5, 1, 2, 4].map(value => <option key={value} value={value}>{value}×</option>)}</select>
        </div>
      </section>
      {inspectorOpen && <aside className="sys-review-inspector" id="review-inspector" aria-label="Drill review details">
        <nav className="sys-review-tabs" role="tablist" aria-label="Review details" onKeyDown={event => {
          const index = tabs.findIndex(([id]) => id === panel)
          const at = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
          if (at < 0) return
          event.preventDefault(); setPanel(tabs[at][0]); (event.currentTarget.querySelectorAll('button')[at] as HTMLButtonElement).focus()
        }}>{tabs.map(([id, label]) => <button key={id} role="tab" id={'review-tab-' + id} aria-controls={'review-panel-' + id}
          aria-selected={panel === id} tabIndex={panel === id ? 0 : -1} onClick={() => setPanel(id)}>
          {label}{id === 'notes' && notes !== session.notes && <span className="debrief-unsaved" aria-label="Unsaved notes">*</span>}
        </button>)}</nav>
        <section className="sys-review-summary" role="tabpanel" id="review-panel-results" aria-labelledby="review-tab-results" hidden={panel !== 'results'} tabIndex={0}>
          <div className="sys-result-heading"><Badge tone={session.outcome === 'Refuge reached' ? 'safe' : 'warning'}>{session.earlierRecord ? 'Earlier record' : session.status === 'complete' ? session.outcome : 'Paused drill'}</Badge>
            <strong className={score === null ? 'sys-unscored' : undefined}>{score === null ? 'Observation record' : score + '%'}</strong><span>{score === null ? 'Instructor observations retained' : 'Drill score'}</span></div>
          <div className="sys-stat-grid"><div><span>Active time</span><strong>{duration(session.elapsedMs)}</strong></div><div><span>Withdrawn-route attempts</span><strong>{session.mistakes}</strong></div></div>
          {score !== null && <><h3>Required trainee actions</h3>{session.scenario.requiredActions.map(key => <div className="sys-result-line" key={key} data-recorded={session.decisions[key] !== null}>
            <Icon name={session.decisions[key] === null ? 'radio_button_unchecked' : 'check_circle'} /><span>{ACTION_NAMES[key]}<small>{duration(session.decisions[key])}</small></span></div>)}</>}
          <h3>Instructor observations</h3>
          {Object.entries(OBSERVATION_NAMES).map(([key, label]) => <div className="sys-result-line" key={key} data-recorded={session.observations[key as keyof typeof OBSERVATION_NAMES] !== null}>
            <Icon name={session.observations[key as keyof typeof OBSERVATION_NAMES] === null ? 'radio_button_unchecked' : 'check_circle'} /><span>{label}<small>{duration(session.observations[key as keyof typeof OBSERVATION_NAMES])}</small></span></div>)}
          {score !== null && <details className="sys-score-explanation"><summary>How the score is calculated</summary><p className="sys-muted">Completed required actions, less {session.scenario.mistakePenalty} points per withdrawn-route attempt. Instructor observations do not add points.</p></details>}
          <h3>Record information</h3><dl className="sys-review-metadata"><div><dt>Instructor</dt><dd>{session.instructor}</dd></div><div><dt>Recorded</dt><dd>{dateLabel(session.createdAt)}</dd></div><div><dt>Participants</dt><dd>{people}</dd></div></dl>
        </section>
        <section className="sys-review-events" role="tabpanel" id="review-panel-events" aria-labelledby="review-tab-events" hidden={panel !== 'events'}>
          <header><span>{events.length} events</span><select aria-label="Filter event log" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All events</option>{['phase', 'decision', 'movement', 'control', 'observation'].map(kind => <option key={kind} value={kind}>{kind[0].toUpperCase() + kind.slice(1)}</option>)}</select></header>
          <div className="sys-review-event-list">{events.map(event => <button key={event.id} className={event.id === currentEvent ? 'current' : ''}
            aria-current={event.id === currentEvent ? 'step' : undefined} onClick={() => inspect(event.atMs)}>
            <time>{duration(event.atMs)}</time><span><strong>{event.title}</strong><span>{event.detail}</span><small>{event.actor}</small></span>
          </button>)}{!events.length && <p className="sys-muted sys-padded">No events match this filter.</p>}</div>
        </section>
        <section className="sys-review-notes" role="tabpanel" id="review-panel-notes" aria-labelledby="review-tab-notes" hidden={panel !== 'notes'}>
          <div className="sys-review-notes-body"><label htmlFor="review-notes">Learning points & next steps</label>
            <textarea id="review-notes" aria-label="Debrief notes" maxLength={20000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Record the points to practise next time." />
            {session.scenario.sourceIncident && <div className="sys-review-source"><span>Source incident · {session.scenario.sourceIncident.reference}</span><p>{session.scenario.sourceIncident.lessons}</p></div>}
          </div>
          <footer><Button tone="primary" icon="save" disabled={notes === session.notes} onClick={() => onNotes(notes)}>Save notes</Button>
            <Button icon="copy" disabled={!session.notes.trim() || notes !== session.notes} onClick={onFollowUp}>Create follow-up</Button></footer>
        </section>
      </aside>}
    </div>
  </div>
}

export function Reports({ data, onOpenSession }: { data: TrainingData; onOpenSession: (session: TrainingSession) => void }) {
  const [person, setPerson] = useState('all'), [scenario, setScenario] = useState('all'), [status, setStatus] = useState('complete')
  const [from, setFrom] = useState(''), [to, setTo] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const people = new Map(data.sessions.flatMap(s => s.participants).map(p => [p.id, p.name]))
  const scenarios = new Map(data.sessions.map(s => [s.scenario.id, s.scenario.title]))
  const badDates = Boolean(from && to && from > to)
  const records = badDates ? [] : [...data.sessions].filter(s => s.events.length && (status === 'all' || s.status === status)
    && (person === 'all' || s.participants.some(p => p.id === person))
    && (scenario === 'all' || s.scenario.id === scenario)
    && (!from || s.createdAt >= new Date(from + 'T00:00:00').getTime())
    && (!to || s.createdAt <= new Date(to + 'T23:59:59.999').getTime())).sort((a, b) => b.createdAt - a.createdAt)
  const scores = records.filter(s => s.status === 'complete').map(drillScore).filter((n): n is number => n !== null)
  const average = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null
  const selected = records.find(s => s.id === selectedId)
  const score = (s: TrainingSession) => s.status === 'complete' ? drillScore(s) : null
  const result = (s: TrainingSession) => s.status === 'complete' ? s.outcome : s.earlierRecord !== null ? 'Earlier record' : s.status === 'running' ? 'Running' : s.status === 'ready' ? 'Ready' : 'Paused'
  const totals = [
    ['Recorded drills', records.length], ['Refuge reached', records.filter(s => s.outcome === 'Refuge reached').length],
    ['Average drill score', average === null ? '—' : average + '%'], ['Distinct participants', new Set(records.flatMap(s => s.participants.map(p => p.id))).size],
  ] as const
  const outcomes = ['Refuge reached', 'Ended early', 'Time limit reached', 'Earlier drill'].map(label => [label, records.filter(s => s.outcome === label).length] as const)
  const review = [
    ['Withdrawn-route attempts', records.reduce((total, s) => total + s.mistakes, 0)],
    ['Ended without refuge completion', records.filter(s => s.status === 'complete' && s.outcome !== 'Refuge reached' && s.outcome !== 'Earlier drill').length],
    ['Records with debrief notes', records.filter(s => s.notes.trim()).length],
    ['Total active time', duration(records.reduce((total, s) => total + s.elapsedMs, 0))],
  ] as const
  const facts = (rows: readonly (readonly [string, string | number])[]) => <dl className="mxr-report-facts">{rows.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  return <div className="sys-records-page sys-reports-page mxr-reports-workbench">
    <header className="mxr-report-heading"><div><h1>Reports</h1><span>{data.preferences.organisation || 'Training records'}</span></div>
      <div className="sys-actions"><Button icon="download" disabled={badDates || !records.length} onClick={() => download('MineSafe-training-report.csv', sessionsCsv(records), 'text/csv;charset=utf-8')}>Export CSV</Button><Button icon="print" disabled={badDates || !records.length} onClick={() => window.print()}>Print report</Button></div></header>
    <div className="sys-filter-bar sys-report-filters mxr-report-filters"><select aria-label="Report trainee filter" value={person} onChange={e => setPerson(e.target.value)}><option value="all">All participants</option>{[...people].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      <select aria-label="Report scenario filter" value={scenario} onChange={e => setScenario(e.target.value)}><option value="all">All scenarios</option>{[...scenarios].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      <select aria-label="Report status filter" value={status} onChange={e => setStatus(e.target.value)}><option value="complete">Ended drills</option><option value="all">All recorded drills</option></select>
      <Field label="From"><input type="date" value={from} onChange={e => setFrom(e.target.value)} /></Field><Field label="To"><input type="date" value={to} onChange={e => setTo(e.target.value)} /></Field>
      <Button onClick={() => { setPerson('all'); setScenario('all'); setStatus('complete'); setFrom(''); setTo(''); setSelectedId(null) }}>Clear filters</Button></div>
    {badDates && <Errors messages={['The end date must be on or after the start date.']} />}
    <div className="mxr-report-print-meta">{data.preferences.organisation || 'Training records'} · {status === 'complete' ? 'Ended drills' : 'All recorded drills'} · {person === 'all' ? 'All participants' : people.get(person)} · {scenario === 'all' ? 'All scenarios' : scenarios.get(scenario)} · {from || 'Any start date'} to {to || 'Any end date'}</div>
    <div className="mxr-report-layout">
      <section className="mxr-report-register" aria-label="Drill records"><header className="mxr-report-pane-heading"><strong>Drill register</strong><span>{records.length} {records.length === 1 ? 'record' : 'records'}</span></header>
        <div className="mxr-report-table-scroll"><table className="sys-table mxr-report-table"><thead><tr><th scope="col">Date</th><th scope="col">Scenario / area</th><th scope="col">Participants</th><th scope="col">Outcome</th><th scope="col">Score</th><th scope="col">Time</th></tr></thead><tbody>{records.map(s => <tr key={s.id} className={selected?.id === s.id ? 'selected' : ''} onClick={() => setSelectedId(s.id)}>
          <td>{dateLabel(s.createdAt)}</td><td><button type="button" className="mxr-report-record" aria-pressed={selected?.id === s.id} onClick={() => setSelectedId(s.id)}>{s.scenario.title}</button><small>{s.scenario.area} · v{s.scenario.version}</small></td><td>{s.participants.map(p => p.name).join(', ')}</td><td>{result(s)}</td><td>{score(s) === null ? '—' : score(s) + '%'}</td><td>{duration(s.elapsedMs)}</td></tr>)}</tbody></table>
          {!records.length && <p className="mxr-report-empty">{badDates ? 'Correct the date range to view records.' : 'No drills match the current filters.'}</p>}
        </div>
        <footer className="mxr-report-pane-foot">{selected ? 'Selected: ' + selected.scenario.code : 'Select a record to inspect its evidence.'}</footer>
      </section>
      <aside className="mxr-report-inspector" aria-label="Report inspector"><header className="mxr-report-pane-heading"><strong>{selected ? 'Drill record' : 'Report summary'}</strong>{selected && <Button onClick={() => setSelectedId(null)}>Summary</Button>}</header>
        <div className="mxr-report-inspector-scroll">
          {selected && <div className="mxr-report-detail"><h2>{selected.scenario.title}</h2><p>{selected.scenario.code} · {result(selected)}</p><Button tone="primary" onClick={() => onOpenSession(selected)}>Open Debrief</Button>
            <section className="mxr-report-section"><h3>Exercise details</h3>{facts([['Area',selected.scenario.area],['Instructor',selected.instructor || 'Not assigned'],['Participants',selected.participants.map(p=>p.name).join(', ') || '—'],['Outcome',result(selected)],['Score',score(selected)===null?'—':score(selected)+'%'],['Active time',duration(selected.elapsedMs)],['Withdrawn-route attempts',selected.mistakes]])}</section>
            <section className="mxr-report-section"><h3>Debrief notes</h3><p className="mxr-report-notes">{selected.notes.trim() || 'No notes recorded.'}</p></section>
          </div>}
          <div className={'mxr-report-summary' + (selected ? ' mxr-report-summary-print-only' : '')}>
            <section className="mxr-report-section"><h3>Filtered totals</h3>{facts(totals)}</section>
            <section className="mxr-report-section"><h3>Drill outcomes</h3>{facts(outcomes)}</section>
            <section className="mxr-report-section"><h3>Review points</h3>{facts(review)}</section>
          </div>
        </div>
      </aside>
    </div>
  </div>
}

// M16B-UI2: Settings workstation. Preferences are staged until explicitly saved.
export function Settings({ data, onPreferences, onImport, notify }: { data: TrainingData; onPreferences: (preferences: Preferences) => void;
  onImport: (incoming: TrainingData) => void; notify: (message: string) => void }) {
  const sections = [
    ['general','General'], ['viewport','Viewport'], ['shortcuts','Keyboard shortcuts'],
    ['backup','Backups'], ['storage','Local storage'],
  ] as const
  type Section = typeof sections[number][0]
  const [section, setSection] = useState<Section>('general')
  const [overrides, setOverrides] = useState<Partial<Preferences>>({})
  const preferences = { ...data.preferences, ...overrides }
  const dirty = (Object.keys(preferences) as (keyof Preferences)[]).some(key => preferences[key] !== data.preferences[key])
  const setPreferences = (change: Partial<Preferences>) => setOverrides(previous => ({ ...previous, ...change }))
  const [incoming, setIncoming] = useState<TrainingData | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [reading, setReading] = useState(false)
  const [storage, setStorage] = useState<{usage?:number;quota?:number;persistent?:boolean}>({})
  const [requesting, setRequesting] = useState(false)
  const readGeneration = useRef(0)
  const refreshStorage = async () => {
    const [estimate, persistent] = await Promise.all([
      navigator.storage?.estimate?.().catch(() => undefined),
      navigator.storage?.persisted?.().catch(() => undefined),
    ])
    setStorage({usage:estimate?.usage,quota:estimate?.quota,persistent})
  }
  useEffect(() => { void refreshStorage(); return () => { readGeneration.current++ } }, [])
  const merge = useMemo(() => {
    if (!incoming) return null
    try { return { result: mergeData(data, incoming), error: '' } }
    catch (reason) { return { result: null, error: reason instanceof Error ? reason.message : 'Unable to merge these records.' } }
  }, [incoming, data])
  const importFile = async (file: File | undefined) => {
    if (!file) return
    const generation = ++readGeneration.current
    setIncoming(null); setErrors([]); setReading(true)
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('Use a backup smaller than 25 MB.')
      const parsed = parseBackup(await file.text())
      if (generation === readGeneration.current) setIncoming(parsed)
    } catch (reason) {
      if (generation === readGeneration.current) setErrors([reason instanceof Error ? reason.message : 'The backup could not be read.'])
    } finally { if (generation === readGeneration.current) setReading(false) }
  }
  const requestStorage = async () => {
    setRequesting(true)
    try {
      const granted = await (navigator.storage?.persist?.() ?? Promise.resolve(false))
      notify(granted ? 'Persistent storage granted by the browser' : 'Persistent storage was not granted. Keep regular backup exports.')
      await refreshStorage()
    } catch { notify('Unable to request persistent storage. Keep regular backup exports.') }
    finally { setRequesting(false) }
  }
  const save = () => { onPreferences(preferences); setOverrides({}); notify('Workspace preferences saved') }
  const formatMB = (bytes?:number) => bytes === undefined ? 'Not reported' : (bytes / 1024 / 1024).toFixed(2) + ' MB'
  const toggleRows = [['showRoutes','Route guidance','Show route connections in the drill viewport.'], ['showLabels','Scene labels','Show names of objects and waypoints.'], ['showGrid','Viewport grid','Show the reference grid.'], ['showWarnings','Hazard banner','Display the active hazard warning.']] as const
  return <div className="sys-settings-page mxr-settings-workspace">
    <header className="mxr-settings-title"><h1>Settings</h1><span>Workspace preferences</span></header>
    <div className="mxr-settings-layout">
      <nav className="mxr-settings-nav" aria-label="Settings categories">
        <div className="mxr-settings-nav-heading">Preferences</div>
        {sections.slice(0,3).map(([id,label])=><button type="button" key={id} aria-current={section===id?'page':undefined} className={section===id?'selected':''} onClick={()=>setSection(id)}>{label}</button>)}
        <div className="mxr-settings-nav-heading">Data management</div>
        {sections.slice(3).map(([id,label])=><button type="button" key={id} aria-current={section===id?'page':undefined} className={section===id?'selected':''} onClick={()=>setSection(id)}>{label}</button>)}
      </nav>
      <section className="mxr-settings-main" aria-label={sections.find(([id])=>id===section)?.[1]}>
        <header className="mxr-settings-section-title"><h2>{sections.find(([id])=>id===section)?.[1]}</h2></header>
        <div className="mxr-settings-scroll">
          {section==='general'&&<>
            <section className="mxr-settings-block" aria-label="Instructor defaults"><h3 className="mxr-settings-block-title">Instructor defaults</h3><div className="mxr-settings-block-body">
              <Field label="Default instructor"><input maxLength={160} value={preferences.instructor} onChange={e=>setPreferences({instructor:e.target.value})}/></Field>
              <Field label="Organisation"><input maxLength={200} value={preferences.organisation} onChange={e=>setPreferences({organisation:e.target.value})}/></Field>
            </div></section>
            <section className="mxr-settings-block" aria-label="Exercise defaults"><h3 className="mxr-settings-block-title">Exercise defaults</h3><div className="mxr-settings-block-body">
              <label className="mxr-settings-option"><span><strong>Timed scenario events</strong><small>Use the saved event schedule when preparing new drills.</small></span><input type="checkbox" checked={preferences.autoEvents} onChange={e=>setPreferences({autoEvents:e.target.checked})}/></label>
            </div></section>
          </>}
          {section==='viewport'&&<>
            <section className="mxr-settings-block" aria-label="Rendering"><h3 className="mxr-settings-block-title">Rendering</h3><div className="mxr-settings-block-body"><Field label="Scene display"><select value={preferences.viewStyle} onChange={e=>setPreferences({viewStyle:e.target.value as Preferences['viewStyle']})}><option value="solid">Solid</option><option value="wireframe">Wireframe</option><option value="rendered">Rendered</option></select></Field></div></section>
            <section className="mxr-settings-block" aria-label="Display aids"><h3 className="mxr-settings-block-title">Display aids</h3><div className="mxr-settings-block-body">{toggleRows.map(([key,label,description])=><label className="mxr-settings-option" key={key}><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={preferences[key]} onChange={e=>setPreferences({[key]:e.target.checked})}/></label>)}</div></section>
          </>}
          {section==='shortcuts'&&<div className="mxr-settings-shortcuts"><ShortcutSettings/></div>}
          {section==='backup'&&<>
            <section className="mxr-settings-block" aria-label="Workspace backup"><h3 className="mxr-settings-block-title">Workspace backup</h3><div className="mxr-settings-block-body">
              <p>Export incidents, scenarios, trainees, drill history and saved preferences. Recorded custom-drill snapshots are included; the separate editable section library is not. Export section JSON from Scenario Setup as well.</p>
              <dl className="mxr-settings-facts"><div><dt>Scenarios</dt><dd>{data.scenarios.length}</dd></div><div><dt>Incidents</dt><dd>{data.incidents.length}</dd></div><div><dt>Trainees</dt><dd>{data.trainees.length}</dd></div><div><dt>Drill records</dt><dd>{data.sessions.length}</dd></div></dl>
              <Button tone="primary" onClick={()=>downloadBackup(data)}>Download workspace backup</Button>
              {dirty&&<p className="sys-muted">Unsaved preference edits are not included in the export.</p>}
            </div></section>
            <section className="mxr-settings-block" aria-label="Import records"><h3 className="mxr-settings-block-title">Import records</h3><div className="mxr-settings-block-body">
              <p>Merge records from a workspace backup. Existing IDs and employee numbers are retained rather than overwritten.</p>
              <label className="sys-file-button"><Icon name="upload"/>{reading?'Reading backup...':'Choose workspace backup'}<input type="file" accept=".json,application/json" aria-label="Import workspace backup" disabled={reading} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>
              <Errors messages={errors}/>
            </div></section>
          </>}
          {section==='storage'&&<>
            <section className="mxr-settings-block" aria-label="Local workspace"><h3 className="mxr-settings-block-title">Local workspace</h3><div className="mxr-settings-block-body">
              <p>Training records are stored in this browser. Use the same browser and address to reopen this workspace.</p>
              <dl className="mxr-settings-facts"><div><dt>Storage location</dt><dd>Browser-managed</dd></div><div><dt>Origin usage</dt><dd>{formatMB(storage.usage)}</dd></div><div><dt>Estimated origin quota</dt><dd>{formatMB(storage.quota)}</dd></div><div><dt>Persistent storage</dt><dd>{storage.persistent===undefined?'Not reported':storage.persistent?'Granted':'Not granted'}</dd></div></dl>
              <Button onClick={()=>void refreshStorage()}>Refresh storage information</Button>
            </div></section>
            <section className="mxr-settings-block" aria-label="Storage protection"><h3 className="mxr-settings-block-title">Storage protection</h3><div className="mxr-settings-block-body"><p>Request persistent storage to reduce the chance of browser-managed eviction. This does not protect against manual deletion, device failure or browser data clearing.</p><Button tone="primary" disabled={requesting} onClick={()=>void requestStorage()}>{requesting?'Requesting...':'Request persistent storage'}</Button><p className="sys-muted">Keep regular workspace and section JSON backups.</p></div></section>
          </>}
        </div>
      </section>
    </div>
    <footer className="mxr-settings-footer"><span role="status">{dirty?'Unsaved preference changes':'Preferences up to date'}</span><div className="sys-actions"><Button disabled={!dirty} onClick={()=>setOverrides({})}>Discard changes</Button><Button tone="primary" disabled={!dirty} onClick={save}>Save preferences</Button></div></footer>
    {incoming && merge && <Modal title="Import workspace records" onClose={()=>setIncoming(null)} footer={<><Button onClick={()=>setIncoming(null)}>Cancel</Button><Button tone="primary" disabled={!merge.result} onClick={()=>{try{onImport(incoming);setIncoming(null)}catch(reason){setErrors([reason instanceof Error?reason.message:'Unable to import backup.']);setIncoming(null)}}}>Merge records</Button></>}>
      {merge.result?<p><strong>{merge.result.added}</strong> new records will be added. <strong>{merge.result.skipped}</strong> existing or conflicting records will be retained.</p>:<Errors messages={[merge.error]}/>}
      <dl className="sys-key-values"><div><dt>Scenarios in backup</dt><dd>{incoming.scenarios.length}</dd></div><div><dt>Incidents</dt><dd>{incoming.incidents.length}</dd></div><div><dt>Trainees</dt><dd>{incoming.trainees.length}</dd></div><div><dt>Drills</dt><dd>{incoming.sessions.length}</dd></div></dl>
    </Modal>}
  </div>
}
