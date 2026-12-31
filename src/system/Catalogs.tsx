import { useMemo, useState } from 'react'
import { filterTrainees, rosterSelection, traineeHistory, type RosterFilter } from './traineeDirectory'
import type { Incident, Scenario, Trainee, TrainingData, TrainingSession } from './types'
import { HAZARDS } from './types'
import type { ScenarioKind } from '../types'
import { copy, drillScore, duration, makeScenario, uid } from './model'
import { validateIncident, validateScenario, validateTrainee } from './validation'
import { Badge, Button, dateLabel, Empty, Errors, Field, Modal, RecordSection } from './ui'
import { download } from './io'
import Icon from '../components/Icon'
import ScenarioGlyph from '../components/ScenarioGlyph'

type Shared = { data: TrainingData; notify: (message: string) => void }
function localDate() {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

export function Trainees({ data, onSave, onOpenSession, notify, autoAdd = false, onAdded }: Shared & {
  onSave: (record: Trainee) => void; onOpenSession: (session: TrainingSession) => void; autoAdd?: boolean; onAdded: () => void
}) {
  const fresh = (): Trainee => ({ id: uid('trainee'), name: '', employeeNumber: '', department: '', role: '',
    notes: '', active: true, createdAt: Date.now(), updatedAt: Date.now() })
  const [editing, setEditing] = useState<Trainee | null>(() => autoAdd ? fresh() : null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<RosterFilter>('active')
  const [errors, setErrors] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [archive, setArchive] = useState<Trainee | null>(null)
  const records = useMemo(() => filterTrainees(data.trainees, status, query), [data.trainees, status, query])
  const histories = useMemo(() => traineeHistory(data.sessions), [data.sessions])
  const detail = rosterSelection(records, selectedId)
  const history = detail ? histories.get(detail.id) ?? [] : []
  const activeCount = data.trainees.filter(t => t.active).length
  const filters: {id: RosterFilter; label: string; count: number}[] = [
    {id: 'all', label: 'All trainees', count: data.trainees.length},
    {id: 'active', label: 'Active', count: activeCount},
    {id: 'inactive', label: 'Inactive', count: data.trainees.length - activeCount},
  ]
  const open = (record: Trainee) => { setEditing(copy(record)); setErrors([]) }
  const close = () => { setEditing(null); setErrors([]); onAdded() }
  const save = () => {
    if (!editing) return
    try {
      const record = validateTrainee({ ...editing, name: editing.name.trim(), employeeNumber: editing.employeeNumber.trim(), updatedAt: Date.now() })
      if (record.employeeNumber && data.trainees.some(t => t.id !== record.id && t.employeeNumber.toLowerCase() === record.employeeNumber.toLowerCase())) throw new Error('That employee number is already assigned to another trainee.')
      onSave(record); setSelectedId(record.id); setQuery(''); setStatus(record.active ? 'active' : 'inactive'); close(); notify('Trainee saved')
    } catch (reason) { setErrors([reason instanceof Error ? reason.message : 'Check the trainee details.']) }
  }
  return <div className="sys-records-page mxr-trainees">
    <header className="mxr-trainees-header"><h1>Trainees</h1><Button tone="primary" icon="add" onClick={() => open(fresh())}>Add trainee</Button></header>
    <div className="mxr-trainees-toolbar">
      <div className="mxr-roster-filters" role="group" aria-label="Trainee status filter">{filters.map(filter => <button type="button" key={filter.id} aria-pressed={status === filter.id} onClick={() => setStatus(filter.id)}>{filter.label}<span>{filter.count}</span></button>)}</div>
      <label className="sys-search mxr-roster-search"><Icon name="search"/><input type="search" aria-label="Search trainees" placeholder="Search trainees..." value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    <div className="mxr-trainees-body">
      <section className="mxr-roster" aria-label="Trainee roster">
        <header className="mxr-roster-heading"><span>Personnel register</span><span aria-live="polite">{records.length} {records.length === 1 ? 'record' : 'records'}</span></header>
        <div className="mxr-roster-scroll">{records.length ? <table className="mxr-roster-table"><thead><tr><th scope="col">Name</th><th scope="col">Employee no.</th><th scope="col">Department / role</th><th scope="col">Drills</th><th scope="col">Status</th></tr></thead>
          <tbody>{records.map(t => <tr key={t.id} className={detail?.id === t.id ? 'is-selected' : ''} onClick={() => setSelectedId(t.id)}>
            <td><button type="button" className="mxr-roster-name" aria-pressed={detail?.id === t.id} onClick={() => setSelectedId(t.id)}>{t.name}</button></td><td>{t.employeeNumber || '—'}</td><td>{t.department || '—'}{t.role && <small>{t.role}</small>}</td><td>{(histories.get(t.id) ?? []).filter(s => s.status === 'complete').length}</td><td>{t.active ? 'Active' : 'Inactive'}</td>
          </tr>)}</tbody></table> : <div className="mxr-roster-empty"><strong>{data.trainees.length ? 'No matching trainees' : 'No trainee records'}</strong><p>{data.trainees.length ? 'Change the filter or search terms.' : 'Add a trainee to assign an exercise.'}</p>{data.trainees.length ? <Button onClick={() => { setQuery(''); setStatus('all') }}>Clear filters</Button> : <Button onClick={() => open(fresh())}>Add trainee</Button>}</div>}</div>
        <footer className="mxr-roster-footer">{detail ? 'Selected: ' + detail.name : 'No trainee selected'}</footer>
      </section>
      <aside className="mxr-trainee-inspector" aria-label="Trainee inspector">
        <header className="mxr-roster-heading">Trainee record</header>
        {detail ? <div className="mxr-trainee-inspector-scroll">
          <div className="mxr-trainee-identity"><h2>{detail.name}</h2><span>{detail.active ? 'Active' : 'Inactive'}</span></div>
          <div className="mxr-trainee-actions"><Button icon="edit" onClick={() => open(detail)}>Edit record</Button><Button onClick={() => setArchive(detail)}>{detail.active ? 'Deactivate' : 'Reactivate'}</Button></div>
          <RecordSection title="Personnel details"><dl className="mxr-trainee-fields"><div><dt>Employee no.</dt><dd>{detail.employeeNumber || 'Not assigned'}</dd></div><div><dt>Department</dt><dd>{detail.department || 'Not specified'}</dd></div><div><dt>Role</dt><dd>{detail.role || 'Not specified'}</dd></div><div><dt>Completed drills</dt><dd>{history.filter(s => s.status === 'complete').length}</dd></div></dl></RecordSection>
          <RecordSection title="Training history">{history.length ? <div className="mxr-trainee-history">{history.map(s => { const score = s.status === 'complete' ? drillScore(s) : null; return <button type="button" key={s.id} onClick={() => onOpenSession(s)}><span><strong>{s.scenario.title}</strong><small>{dateLabel(s.createdAt)} · {s.status === 'complete' ? s.outcome : s.status}</small></span><span>{s.earlierRecord !== null ? 'Earlier record' : score === null ? '—' : score + '%'}</span><Icon name="chevron_right"/></button> })}</div> : <p className="mxr-trainee-note">No drills assigned.</p>}</RecordSection>
          <RecordSection title="Notes"><p className="mxr-trainee-note sys-preserve">{detail.notes || 'No notes recorded.'}</p></RecordSection>
        </div> : <div className="mxr-roster-empty">Select a trainee to view their record.</div>}
      </aside>
    </div>
    {editing && <Modal title={data.trainees.some(t => t.id === editing.id) ? 'Edit trainee' : 'Add trainee'} onClose={close}>
      <div className="sys-form-grid"><Field label="Full name"><input autoFocus maxLength={160} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></Field>
        <Field label="Employee number"><input maxLength={160} value={editing.employeeNumber} onChange={e => setEditing({ ...editing, employeeNumber: e.target.value })} /></Field>
        <Field label="Department"><input maxLength={160} value={editing.department} onChange={e => setEditing({ ...editing, department: e.target.value })} /></Field>
        <Field label="Role"><input maxLength={160} value={editing.role} onChange={e => setEditing({ ...editing, role: e.target.value })} /></Field></div>
      <Field label="Trainee notes"><textarea rows={3} maxLength={10000} value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} /></Field>
      <Errors messages={errors} /><footer className="sys-dialog-actions"><Button onClick={close}>Cancel</Button><Button tone="primary" icon="save" onClick={save}>Save trainee</Button></footer>
    </Modal>}
    {archive && <Modal title={archive.active ? 'Deactivate trainee?' : 'Reactivate trainee?'} onClose={() => setArchive(null)}>
      <p>{archive.name}'s existing drill records will be retained.</p><footer className="sys-dialog-actions"><Button onClick={() => setArchive(null)}>Cancel</Button>
        <Button tone="primary" onClick={() => { onSave({ ...archive, active: !archive.active, updatedAt: Date.now() }); setArchive(null) }}>{archive.active ? 'Deactivate' : 'Reactivate'}</Button></footer></Modal>}
  </div>
}

export function Incidents({ data, onSave, onCreateScenario, notify }: Shared & { onSave: (record: Incident) => void; onCreateScenario: (record: Incident) => void }) {
  const fresh = (): Incident => ({ id: uid('incident'), reference: 'INC-' + localDate().replace(/-/g, '') + '-' + String(data.incidents.length + 1).padStart(3, '0'),
    title: '', occurredOn: localDate(), area: '', hazard: 'fire', category: 'Incident', description: '', lessons: '', source: '', reviewed: false,
    createdAt: Date.now(), updatedAt: Date.now(), archived: false })
  const [editing, setEditing] = useState<Incident | null>(null)
  const [detail, setDetail] = useState<Incident | null>(null)
  const [archive, setArchive] = useState<Incident | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('active')
  const [errors, setErrors] = useState<string[]>([])
  const records = data.incidents.filter(i => (filter === 'all' || i.archived === (filter === 'archived'))
    && [i.title, i.reference, i.area, i.description].join(' ').toLowerCase().includes(query.toLowerCase()))
  const edit = (record: Incident) => { setEditing(copy(record)); setErrors([]) }
  const save = () => {
    if (!editing) return
    try {
      const record = validateIncident({ ...editing, reference: editing.reference.trim(), title: editing.title.trim(), area: editing.area.trim(), updatedAt: Date.now() })
      if (data.incidents.some(i => i.id !== record.id && i.reference.toLowerCase() === record.reference.toLowerCase())) throw new Error('Use a unique incident reference.')
      onSave(record); setEditing(null); notify('Incident record saved')
    } catch (reason) { setErrors([reason instanceof Error ? reason.message : 'Check the incident details.']) }
  }
  return <div className="sys-records-page">
    <header className="sys-page-heading"><div><span className="section-kicker">INCIDENT TO TRAINING</span><h1>Incident records</h1><p>Record an event or near miss, then use its lessons to prepare a drill.</p></div>
      <Button tone="primary" icon="add" onClick={() => edit(fresh())}>Record incident</Button></header>
    <div className="sys-filter-bar"><label className="sys-search"><Icon name="search" /><input aria-label="Search incidents" placeholder="Search references, locations and descriptions" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <select aria-label="Incident status filter" value={filter} onChange={e => setFilter(e.target.value)}><option value="active">Active records</option><option value="archived">Archived records</option><option value="all">All records</option></select><span>{records.length} records</span></div>
    <div className="sys-table-scroll">{records.length ? <table className="sys-table"><thead><tr><th>Reference / event</th><th>Date</th><th>Mine area</th><th>Hazard</th><th>Review</th><th>Actions</th></tr></thead>
      <tbody>{records.map(i => <tr key={i.id}><td><button className="sys-text-button" onClick={() => setDetail(i)}>{i.title}</button><small>{i.reference} · {i.category}</small></td>
        <td>{i.occurredOn}</td><td>{i.area}</td><td>{HAZARDS[i.hazard]}</td><td><Badge tone={i.reviewed ? 'safe' : 'warning'}>{i.reviewed ? 'Reviewed' : 'To review'}</Badge></td>
        <td><div className="sys-actions"><Button icon="arrow" disabled={i.archived} onClick={() => onCreateScenario(i)}>Create drill</Button>
          <Button tone="tool" icon="edit" title={'Edit ' + i.reference} onClick={() => edit(i)} /><Button tone="tool" icon="archive" title={i.archived ? 'Restore incident' : 'Archive incident'} onClick={() => setArchive(i)} /></div></td></tr>)}</tbody></table>
      : <Empty icon="file" title={query ? 'No matching incidents' : 'Turn experience into training'} action={!query && <Button tone="primary" icon="add" onClick={() => edit(fresh())}>Record incident</Button>}>Add an incident, near miss or hazard observation. The Create drill action carries the source record into an editable scenario draft.</Empty>}</div>
    {editing && <Modal title={data.incidents.some(i => i.id === editing.id) ? 'Edit incident record' : 'Record incident'} wide onClose={() => setEditing(null)}>
      <div className="sys-form-grid"><Field label="Incident reference"><input maxLength={180} value={editing.reference} onChange={e => setEditing({ ...editing, reference: e.target.value })} /></Field>
        <Field label="Event title"><input maxLength={180} value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></Field>
        <Field label="Date of event"><input type="date" value={editing.occurredOn} onChange={e => setEditing({ ...editing, occurredOn: e.target.value })} /></Field>
        <Field label="Mine area"><input maxLength={180} value={editing.area} onChange={e => setEditing({ ...editing, area: e.target.value })} /></Field>
        <Field label="Hazard type"><select value={editing.hazard} onChange={e => setEditing({ ...editing, hazard: e.target.value as ScenarioKind })}>{Object.entries(HAZARDS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        <Field label="Record category"><select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Incident['category'] })}>{['Incident', 'Near miss', 'Hazard observation'].map(value => <option key={value}>{value}</option>)}</select></Field></div>
      <Field label="What happened?"><textarea rows={4} maxLength={20000} value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} /></Field>
      <Field label="Lessons for the drill"><textarea rows={3} maxLength={20000} value={editing.lessons} onChange={e => setEditing({ ...editing, lessons: e.target.value })} /></Field>
      <Field label="Source or report reference"><input maxLength={1000} value={editing.source} onChange={e => setEditing({ ...editing, source: e.target.value })} /></Field>
      <label className="sys-check"><input type="checkbox" checked={editing.reviewed} onChange={e => setEditing({ ...editing, reviewed: e.target.checked })} />Record reviewed by the instructor</label>
      <Errors messages={errors} /><footer className="sys-dialog-actions"><Button onClick={() => setEditing(null)}>Cancel</Button><Button tone="primary" icon="save" onClick={save}>Save incident</Button></footer>
    </Modal>}
    {detail && <Modal title={detail.title} wide onClose={() => setDetail(null)}><div className="sys-detail-meta">{detail.reference} · {detail.occurredOn} · {detail.area}</div>
      <h3>What happened</h3><p className="sys-preserve">{detail.description}</p><h3>Lessons</h3><p className="sys-preserve">{detail.lessons || 'No lessons entered yet.'}</p><p className="sys-muted">Source: {detail.source || 'Not specified'}</p>
      <p>{data.scenarios.filter(s => s.sourceIncident?.id === detail.id).length} scenario drafts or versions link to this record.</p>
      <footer className="sys-dialog-actions"><Button onClick={() => setDetail(null)}>Close</Button><Button tone="primary" icon="arrow" disabled={detail.archived} onClick={() => { onCreateScenario(detail); setDetail(null) }}>Create drill draft</Button></footer></Modal>}
    {archive && <Modal title={archive.archived ? 'Restore incident?' : 'Archive incident?'} onClose={() => setArchive(null)}><p>{archive.title} will remain linked to its existing scenarios and drill records.</p>
      <footer className="sys-dialog-actions"><Button onClick={() => setArchive(null)}>Cancel</Button><Button tone="primary" onClick={() => { onSave({ ...archive, archived: !archive.archived, updatedAt: Date.now() }); setArchive(null) }}>{archive.archived ? 'Restore record' : 'Archive record'}</Button></footer></Modal>}
  </div>
}

export function Library({ data, onEdit, onPrepare, onSave, onOpenSession, notify }: Shared & {
  onEdit: (scenario: Scenario) => void; onPrepare: (scenario: Scenario) => void; onSave: (scenario: Scenario) => void; onOpenSession: (session: TrainingSession) => void
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [hazard, setHazard] = useState('all')
  const [archive, setArchive] = useState<Scenario | null>(null)
  const [historyQuery, setHistoryQuery] = useState('')
  const records = data.scenarios.filter(s => (filter === 'all' ? s.status !== 'archived' : s.status === filter)
    && (hazard === 'all' || s.hazard === hazard) && [s.title, s.code, s.area, s.brief].join(' ').toLowerCase().includes(query.toLowerCase()))
  const clone = (s: Scenario) => { const next = { ...copy(s), id: uid('scenario'), code: makeScenario(s.hazard).code,
    title: s.title.slice(0, 173) + ' - copy', builtIn: false, version: 1, status: 'draft' as const, createdAt: Date.now(), updatedAt: Date.now() }; onSave(next); onEdit(next) }
  const importScenario = async (file: File | undefined) => {
    if (!file) return
    try {
      if (file.size > 1024 * 1024) throw new Error('Use a scenario file smaller than 1 MB.')
      const envelope = JSON.parse(await file.text()) as { format?: string; scenario?: unknown }
      if (!envelope || envelope.format !== 'minesafe.scenario.v2') throw new Error('Choose an exported MineSafe XR scenario file.')
      const scenario = validateScenario(envelope.scenario)
      const next = { ...copy(scenario), id: uid('scenario'), code: makeScenario(scenario.hazard).code, builtIn: false,
        status: 'draft' as const, version: 1, createdAt: Date.now(), updatedAt: Date.now() }
      onSave(next); onEdit(next); notify('Scenario imported as a new draft')
    } catch (reason) { notify(reason instanceof Error ? reason.message : 'The scenario could not be imported.') }
  }
  const sessions = [...data.sessions].filter(s => s.events.length && [s.scenario.title, s.scenario.area, ...s.participants.map(p => p.name)].join(' ').toLowerCase().includes(historyQuery.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt)
  return <div className="sys-records-page sys-library-page">
    <header className="sys-page-heading"><div><span className="section-kicker">SCENARIO LIBRARY</span><h1>Training scenarios</h1><p>Prepare a saved scenario or turn an incident into a new drill.</p></div>
      <div className="sys-actions"><label className="sys-file-button"><Icon name="upload" />Import scenario<input type="file" accept=".json,application/json" aria-label="Import scenario" onChange={e => { void importScenario(e.target.files?.[0]); e.target.value = '' }} /></label>
        <Button tone="primary" icon="add" onClick={() => { const s = makeScenario(); onSave(s); onEdit(s) }}>New scenario</Button></div></header>
    <div className="sys-filter-bar"><label className="sys-search"><Icon name="search" /><input aria-label="Search scenarios" placeholder="Search titles, codes or mine areas" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <select aria-label="Scenario state filter" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Available and drafts</option><option value="ready">Ready</option><option value="draft">Drafts</option><option value="archived">Archived</option></select>
      <select aria-label="Scenario hazard filter" value={hazard} onChange={e => setHazard(e.target.value)}><option value="all">All hazards</option>{Object.entries(HAZARDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></div>
    <div className="sys-library-content">
      <div className="sys-scenario-list">{records.map(s => <article className="sys-scenario-card" key={s.id}><div className={'sys-hazard-icon ' + s.hazard}><ScenarioGlyph hazard={s.hazard} size={27} /></div>
        <div><div className="sys-card-heading"><span>{s.code} · v{s.version}</span><Badge tone={s.status === 'ready' ? 'safe' : 'warning'}>{s.status === 'ready' ? 'Ready' : s.status === 'draft' ? 'Draft' : 'Archived'}</Badge></div>
          <h3>{s.title}</h3><p>{s.brief}</p><div className="sys-muted">{s.area}{s.sourceIncident && ' · Incident ' + s.sourceIncident.reference}</div></div>
        <div className="sys-actions sys-card-actions"><Button icon="copy" onClick={() => clone(s)}>Duplicate</Button>
          <Button icon="edit" onClick={() => s.builtIn ? clone(s) : onEdit(s)}>{s.builtIn ? 'Customise' : 'Edit'}</Button>
          <Button tone="tool" icon="download" title="Export scenario" onClick={() => download(s.code + '.json', JSON.stringify({ format: 'minesafe.scenario.v2', scenario: s }, null, 2))} />
          {!s.builtIn && <Button tone="tool" icon="archive" title={s.status === 'archived' ? 'Restore scenario to draft' : 'Archive scenario'} onClick={() => setArchive(s)} />}
          <Button tone="primary" icon="play_arrow" disabled={s.status !== 'ready'} onClick={() => onPrepare(s)}>Prepare drill</Button></div>
      </article>)}
      {!records.length && <Empty title="No matching scenarios">Change the search filters or create a scenario.</Empty>}</div>
      <section className="sys-session-history"><header className="sys-section-heading"><h2>Saved drills</h2><input aria-label="Search saved drills" placeholder="Search trainees or scenarios" value={historyQuery} onChange={e => setHistoryQuery(e.target.value)} /></header>
        {sessions.length ? <div className="sys-history-list">{sessions.map(s => <button key={s.id} onClick={() => onOpenSession(s)}><span><strong>{s.scenario.title}</strong><small>{s.participants.map(p => p.name).join(', ')} · {dateLabel(s.createdAt)}</small></span>
          <Badge tone={s.outcome === 'Refuge reached' ? 'safe' : ''}>{s.status === 'complete' ? s.outcome : 'Paused drill'}</Badge><span>{duration(s.elapsedMs)}</span><span>{s.status === 'complete' && drillScore(s) !== null ? drillScore(s) + '%' : '—'}</span><Icon name="chevron_right" /></button>)}</div>
          : <p className="sys-muted">Drills with recorded activity appear here. Records are retained until you remove the browser's app data.</p>}
      </section>
    </div>
    {archive && <Modal title={archive.status === 'archived' ? 'Restore scenario?' : 'Archive scenario?'} onClose={() => setArchive(null)}><p>Past sessions keep their original scenario snapshot and results.</p>
      <footer className="sys-dialog-actions"><Button onClick={() => setArchive(null)}>Cancel</Button><Button tone="primary" onClick={() => { onSave({ ...archive, status: archive.status === 'archived' ? 'draft' : 'archived', updatedAt: Date.now() }); setArchive(null) }}>{archive.status === 'archived' ? 'Restore to draft' : 'Archive scenario'}</Button></footer></Modal>}
  </div>
}
