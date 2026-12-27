import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const w=src('DebriefWorkbench.tsx'),c=src('system.css')
test('analysis popup starts closed and persists only its selected content',()=>{
  assert.match(w,/\[analysisOpen,setAnalysisOpen\]=useState\(false\)/)
  assert.ok(w.includes('JSON.stringify({...layout,bottom:analysisKind})'))
  assert.ok(w.includes('setAnalysisKind(defaultBottom);setAnalysisOpen(false)'))
})
test('floating launcher opens native shared modal and restores focus',()=>{
  assert.ok(w.includes('className="mxr-floating-bottom-toggle"'))
  assert.ok(w.includes('aria-haspopup="dialog"'))
  assert.ok(w.includes('onClick={openAnalysis}'))
  assert.ok(w.includes('{analysisOpen&&<Modal'))
  assert.ok(w.includes('onClose={closeAnalysis}'))
  assert.ok(w.includes('analysisToggle.current?.focus()'))
  assert.ok(w.includes('content(analysisKind)'))
  assert.doesNotMatch(w.slice(w.indexOf('<footer className="mxr-wb-layout">'),w.indexOf('{analysisOpen&&<Modal')),/Bottom analysis panel/)
})
test('opening or closing cannot add a grid row or a horizontal splitter',()=>{
  assert.ok(w.includes("const rows='minmax(0,1fr)'"))
  assert.ok(w.includes('data-bottom={false}'))
  assert.doesNotMatch(w,/<DockSplitter axis="horizontal"|\{dock\('bottom'\)\}/)
  assert.match(w,/const openAnalysis=\(\)=>\{endDrag\(\);setAnalysisOpen\(true\)\}/)
  assert.match(w,/const closeAnalysis=\(\)=>\{setAnalysisOpen\(false\)/)
  assert.ok(w.includes("['left','right'] as const"))
})
test('modal follows graphite record style and honors reduced motion',()=>{
  assert.match(c,/record-dialog:has\(\.mxr-analysis-popup\)\{[^}]*border:0;border-radius:0;background:#293138;box-shadow:none/)
  assert.match(c,/prefers-reduced-motion:reduce\)\{\.sys-dialog\[open\]:has\(\.mxr-analysis-popup\)\{animation:none/)
})
