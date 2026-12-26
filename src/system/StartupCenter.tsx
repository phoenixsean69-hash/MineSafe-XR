import { useEffect, useRef, useState } from 'react'
import { BookOpen, FolderOpen, History, Info, Play, SlidersHorizontal, X, ArrowLeft, Download } from 'lucide-react'
import packageInfo from '../../package.json'
import type { TrainingData, TrainingSession } from './types'
import { mergeData, parseBackup } from './validation'
import './startup.css'

type Props = {
  data: TrainingData
  canPrepare: boolean
  storageError: string
  onClose: () => void
  onNewDrill: () => void
  onNewScenario: () => void
  onLibrary: () => void
  onSession: (session: TrainingSession) => void
  onImport: (data: TrainingData) => void
  onBackup: () => void
}

type View = 'home' | 'guide' | 'about' | 'import'

export function StartupCenter({ data, canPrepare, storageError, onClose, onNewDrill, onNewScenario, onLibrary, onSession, onImport, onBackup }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [view, setView] = useState<View>('home')
  const [incoming, setIncoming] = useState<TrainingData | null>(null)
  const [preview, setPreview] = useState<{ added: number; skipped: number } | null>(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const recent = [...data.sessions].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!element.open) element.showModal()
    return () => { if (element.open) element.close() }
  }, [])

  const back = () => { setView('home'); setIncoming(null); setPreview(null); setError('') }
  const readBackup = async (file: File | undefined) => {
    if (!file) return
    setReading(true); setError(''); setIncoming(null); setPreview(null); setFileName(file.name); setView('import')
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('Use a backup smaller than 25 MB.')
      const next = parseBackup(await file.text())
      const result = mergeData(data, next)
      setIncoming(next); setPreview({ added: result.added, skipped: result.skipped })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'The backup could not be read.') }
    finally { setReading(false) }
  }

  const subtitle = (session: TrainingSession) => {
    const label = session.earlierRecord !== null ? 'Earlier record' : session.status === 'paused' || session.status === 'running' ? 'Paused' : session.status === 'ready' ? 'Ready' : 'Completed'
    return `${session.scenario.code} · ${session.scenario.area} · ${label}`
  }

  return <main className="ms-startup-screen">
    <dialog ref={dialog} className="ms-startup-dialog" aria-labelledby="ms-startup-title"
      onCancel={event => { event.preventDefault(); if (reading) return; if (view === 'home') onClose(); else back() }}>
      <div className="ms-startup-card">
        <header className="ms-startup-header">
          <div className="ms-startup-brand">
            <img className="ms-brand-emblem" src="/minesafe-emblem-transparent.png" alt="" width={48} height={48} />
            <div><h1 id="ms-startup-title">MineSafe <span>XR</span></h1><p>Safety training &amp; simulation</p></div>
          </div>
          <div className="ms-startup-meta"><span>v{packageInfo.version}</span>
            <button type="button" className="ms-startup-icon" aria-label="Close startup centre" title="Close" onClick={onClose}><X aria-hidden="true" /></button>
          </div>
        </header>
        {storageError && <div className="ms-startup-error" role="alert"><span>{storageError}</span><button type="button" onClick={onBackup}><Download aria-hidden="true" /> Backup</button></div>}
        {view === 'home' ? <>
          <div className="ms-startup-columns">
            <div className="ms-startup-actions" aria-label="Start a workflow">
              <button type="button" className="ms-startup-primary" disabled={!canPrepare} title={canPrepare ? 'Prepare a new drill' : 'Create a ready scenario first'} onClick={onNewDrill}><Play aria-hidden="true" /><span>New Drill</span></button>
              <button type="button" onClick={onNewScenario}><SlidersHorizontal aria-hidden="true" /><span>New Scenario</span></button>
              <button type="button" onClick={onLibrary}><BookOpen aria-hidden="true" /><span>Scenario Library</span></button>
            </div>
            <section className="ms-startup-recent" aria-labelledby="ms-startup-recent-title">
              <h2 id="ms-startup-recent-title">Recent</h2>
              {recent.length ? <div className="ms-startup-recent-list">{recent.map(session => <button type="button" key={session.id} onClick={() => onSession(session)} title={session.scenario.title + ' / ' + subtitle(session)}>
                {session.status === 'paused' || session.status === 'ready' ? <Play aria-hidden="true" /> : <History aria-hidden="true" />}
                <span><strong>{session.scenario.title}</strong><small>{subtitle(session)}</small></span>
              </button>)}</div> : <p className="ms-startup-empty">No recent drills.</p>}
            </section>
          </div>
          <footer className="ms-startup-footer">
            <button type="button" onClick={() => fileInput.current?.click()} title="Open a MineSafe workspace backup"><FolderOpen aria-hidden="true" /> Open...</button>
            <div><button type="button" onClick={() => setView('guide')}><BookOpen aria-hidden="true" /> Guide</button><button type="button" onClick={() => setView('about')}><Info aria-hidden="true" /> About</button></div>
          </footer>
        </> : <section className="ms-startup-detail">
          <button type="button" className="ms-startup-back" onClick={back} disabled={reading}><ArrowLeft aria-hidden="true" /> Back</button>
          {view === 'guide' && <><h2>Quick guide</h2><ol><li>Register trainees and prepare a ready scenario.</li><li>Run a drill, record decisions and guide movement.</li><li>Review the saved replay, observations and results.</li></ol><p>Use Settings to back up your local workspace.</p></>}
          {view === 'about' && <><h2>MineSafe XR {packageInfo.version}</h2><p>Local, instructor-led mining emergency training and assessment.</p><p>Simulated hazards and a predefined training layout. Not a live mine monitoring or emergency navigation system.</p></>}
          {view === 'import' && <><h2>Open workspace backup</h2><p className="ms-startup-filename">{fileName}</p>
            {reading && <p role="status">Reading backup...</p>}
            {error && <p className="ms-startup-error" role="alert">{error}</p>}
            {preview && incoming && <><p>{preview.added} new records · {preview.skipped} existing records retained.</p><p>Existing records will not be overwritten.</p><button type="button" className="ms-startup-primary ms-startup-confirm" onClick={() => {
              try { onImport(incoming) } catch (reason) { setError(reason instanceof Error ? reason.message : 'The backup could not be merged.') }
            }}>Merge records</button></>}
            {!reading && <button type="button" onClick={() => fileInput.current?.click()}><FolderOpen aria-hidden="true" /> Choose another backup</button>}
          </>}
        </section>}
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; void readBackup(file) }} />
      </div>
    </dialog>
  </main>
}
