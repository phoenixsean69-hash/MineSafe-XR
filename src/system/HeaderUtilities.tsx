import { useEffect, useState } from 'react'
import { Search, PanelRight, Maximize, Minimize, Puzzle, Settings as SettingsIcon, UserRound, Ellipsis } from 'lucide-react'
import type { Page, Preferences, Scenario, TrainingData, TrainingSession } from './types'
import { Button, Field, Modal } from './ui'
import { downloadBackup } from './io'

type Props = {
  data: TrainingData; page: Page; timelineExpanded: boolean;
  onNavigate: (page: Page) => void; onPreferences: (value: Partial<Preferences>) => void;
  onScenario: (scenario: Scenario) => void; onSession: (session: TrainingSession) => void;
  onTimeline: () => void; onNewScenario: () => void; onAddTrainee: () => void; onPrepareDrill?: () => void;
  onHelp: () => void; notify: (message: string) => void;
}
type Utility = 'search' | 'layout' | 'extensions' | 'profile' | 'more'

export function HeaderUtilities({ data, page, timelineExpanded, onNavigate, onPreferences, onScenario, onSession, onTimeline, onNewScenario, onAddTrainee, onPrepareDrill, onHelp, notify }: Props) {
  const [panel, setPanel] = useState<Utility | null>(null)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const [instructor, setInstructor] = useState('')
  const [organisation, setOrganisation] = useState('')
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement))
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault(); setQuery(''); setHighlight(0); setPanel('search')
      }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (panel === 'search') document.getElementById('header-command-' + highlight)?.scrollIntoView({ block: 'nearest' })
  }, [highlight, panel])
  const close = () => setPanel(null)
  const openSearch = () => { setQuery(''); setHighlight(0); setPanel('search') }
  const openProfile = () => {
    setInstructor(data.preferences.instructor)
    setOrganisation(data.preferences.organisation)
    setPanel('profile')
  }
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { notify('Fullscreen is unavailable in this browser.') }
  }
  const q = query.trim().toLowerCase()
  const matches = (value: string) => value.toLowerCase().includes(q)
  const commands = [
    ...(onPrepareDrill ? [{ key: 'cmd-prepare', title: 'Prepare new drill', detail: 'Command / Simulation', action: onPrepareDrill }] : []),
    { key: 'cmd-create', title: 'Create scenario', detail: 'Command / Scenario Setup', action: onNewScenario },
    { key: 'cmd-trainee', title: 'Register trainee', detail: 'Command / Trainees', action: onAddTrainee },
    { key: 'cmd-backup', title: 'Export workspace backup', detail: 'Command / Local data', action: () => downloadBackup(data) },
    { key: 'cmd-layout', title: 'Workspace display', detail: 'Command / Display', action: () => setPanel('layout') },
    { key: 'cmd-extensions', title: 'Manage extensions', detail: 'Command / Extensions', action: () => setPanel('extensions') },
    { key: 'cmd-profile', title: 'Edit instructor profile', detail: 'Command / Profile', action: openProfile },
    { key: 'cmd-help', title: 'Controls and workflow help', detail: 'Command / Help', action: onHelp },
    ...(['Drill', 'Scenario Setup', 'Debrief', 'Scenario Library', 'Incidents', 'Trainees', 'Reports', 'Settings'] as Page[]).map(name => ({ key: 'cmd-page-' + name, title: 'Open ' + name, detail: 'Command / Navigation', action: () => onNavigate(name) })),
  ]
  const records = q ? [
    ...data.scenarios.filter(s => matches([s.title, s.code, s.area].join(' '))).map(s => ({ key: 'scenario-' + s.id, title: s.title, detail: 'Scenario / ' + s.code + ' / ' + s.area, action: () => onScenario(s) })),
    ...data.incidents.filter(i => matches([i.title, i.reference, i.area, i.description].join(' '))).map(i => ({ key: 'incident-' + i.id, title: i.title, detail: 'Incident / ' + i.reference + ' / ' + i.area, action: () => onNavigate('Incidents') })),
    ...data.trainees.filter(t => matches([t.name, t.employeeNumber, t.department].join(' '))).map(t => ({ key: 'trainee-' + t.id, title: t.name, detail: 'Trainee / ' + (t.employeeNumber || t.department || 'Local record'), action: () => onNavigate('Trainees') })),
    ...data.sessions.filter(s => matches([s.scenario.title, s.scenario.code, ...s.participants.map(p => p.name)].join(' '))).map(s => ({ key: 'drill-' + s.id, title: s.scenario.title, detail: 'Drill / ' + new Date(s.createdAt).toLocaleDateString() + ' / ' + s.outcome, action: () => onSession(s) })),
  ] : []
  const results = [...commands.filter(c => !q || matches(c.title + ' ' + c.detail)), ...records]
  const visible = results.slice(0, 60)
  const runResult = (index: number) => { const item = visible[index]; if (item) { close(); item.action() } }
  return <div className="header-v1-utilities" role="group" aria-label="Workspace utilities">
    <button type="button" title="Search commands and records (Ctrl+K)" aria-label="Search commands and records" aria-keyshortcuts="Control+k Meta+k" onClick={openSearch}><Search /></button>
    <button type="button" title="Workspace display" aria-label="Workspace display" onClick={() => setPanel('layout')}><PanelRight /></button>
    <button type="button" title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} aria-pressed={fullscreen} onClick={() => { void toggleFullscreen() }}>{fullscreen ? <Minimize /> : <Maximize />}</button>
    <span className="header-v1-separator" aria-hidden="true" />
    <button type="button" title="Extensions" aria-label="Extensions" onClick={() => setPanel('extensions')}><Puzzle /></button>
    <button type="button" title="Settings" aria-label="Settings" onClick={() => onNavigate('Settings')}><SettingsIcon /></button>
    <span className="header-v1-separator" aria-hidden="true" />
    <button type="button" title="Instructor profile" aria-label="Instructor profile" onClick={openProfile}><UserRound /></button>
    <button type="button" title="More utilities" aria-label="More utilities" onClick={() => setPanel('more')}><Ellipsis /></button>
    {panel === 'search' && <Modal title="Search commands and records" wide onClose={close}>
      <Field label="Search workspace"><input autoFocus value={query} onChange={e => { setQuery(e.target.value); setHighlight(0) }} placeholder="Type a command, name or reference" onKeyDown={event => {
        if (!visible.length) return
        if (event.key === 'ArrowDown') { event.preventDefault(); setHighlight(i => (i + 1) % visible.length) }
        if (event.key === 'ArrowUp') { event.preventDefault(); setHighlight(i => (i + visible.length - 1) % visible.length) }
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); runResult(highlight) }
      }} /></Field>
      <div className="header-v2-command-caption"><span role="status">{q ? `${results.length} matching items` : 'Quick actions'}</span><span>Up / Down to select · Enter to open · Esc to close</span></div>
      <div className="header-v1-results header-v2-command-results">{visible.map((r, index) => <button type="button" id={'header-command-' + index} data-highlighted={index === highlight} key={r.key} onMouseEnter={() => setHighlight(index)} onClick={() => runResult(index)}><strong>{r.title}</strong><small>{r.detail}</small></button>)}</div>
      {q && !results.length && <p>No matching commands or records.</p>}
      {results.length > 60 && <p className="sys-muted">Showing the first 60 results. Refine your search to narrow the list.</p>}
    </Modal>}
    {panel === 'layout' && <Modal title="Workspace display" onClose={close}>
      <p className="sys-muted">Display controls for the training workspace.</p>
      {([['showRoutes', 'Route guidance'], ['showLabels', 'Scene labels'], ['showGrid', 'Viewport grid'], ['showWarnings', 'Hazard banner']] as const).map(([key, label]) => <label className="sys-check" key={key}><input type="checkbox" checked={data.preferences[key]} onChange={e => onPreferences({ [key]: e.target.checked })} />{label}</label>)}
      <Field label="Scene display"><select value={data.preferences.viewStyle} onChange={e => onPreferences({ viewStyle: e.target.value as Preferences['viewStyle'] })}><option value="solid">Solid</option><option value="wireframe">Wireframe</option><option value="rendered">Rendered</option></select></Field>
      {page === 'Drill' && <label className="sys-check"><input type="checkbox" checked={timelineExpanded} onChange={onTimeline} />Expanded timeline</label>}
      <footer className="sys-dialog-actions"><Button tone="primary" onClick={close}>Done</Button></footer>
    </Modal>}
    {panel === 'extensions' && <Modal title="Extensions" onClose={close}>
      <div className="sys-compact-empty"><Puzzle size={28} aria-hidden="true" /><h3>No extensions installed</h3><p>This build does not include an extension engine. Extension installation and management are not available yet.</p></div>
      <footer className="sys-dialog-actions"><Button onClick={close}>Close</Button></footer>
    </Modal>}
    {panel === 'profile' && <Modal title="Instructor profile" onClose={close}>
      <p className="sys-muted">Local workspace identity. This is not an online account.</p>
      <Field label="Instructor name"><input autoFocus value={instructor} maxLength={160} onChange={e => setInstructor(e.target.value)} /></Field>
      <Field label="Organisation"><input value={organisation} maxLength={160} onChange={e => setOrganisation(e.target.value)} /></Field>
      <footer className="sys-dialog-actions"><Button onClick={close}>Cancel</Button><Button tone="primary" icon="save" onClick={() => { onPreferences({ instructor: instructor.trim(), organisation: organisation.trim() }); close(); notify('Instructor profile saved') }}>Save profile</Button></footer>
    </Modal>}
    {panel === 'more' && <Modal title="Workspace utilities" onClose={close}>
      <div className="header-v1-more"><Button icon="download" onClick={() => { downloadBackup(data); close() }}>Download workspace backup</Button><Button icon="upload" onClick={() => { close(); onNavigate('Settings') }}>Settings and backup import</Button><Button icon="info" onClick={() => { close(); onHelp() }}>Controls and workflow help</Button></div>
      <p className="sys-muted">MineSafe XR / Local training workspace</p>
    </Modal>}
  </div>
}
