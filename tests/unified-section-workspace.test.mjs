import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const drill=src('DrillWorkspace.tsx'),app=src('SystemApp.tsx'),css=src('system.css'),properties=src('SectionProperties.tsx')
test('both section types render the same Drill workspace, not the legacy inspection component',()=>{
  assert.match(drill,/<UnifiedDrillWorkspace\b/)
  assert.doesNotMatch(drill,/<SectionInspection\b/)
  assert.match(drill,/custom \? \(compiled \? <CompiledMineScene/)
  assert.match(drill,/: <MineScene\b/)
})
test('custom inspection isolates session state and retains an empty timeline',()=>{
  assert.match(drill,/const session = custom \? null : props\.session/)
  assert.match(app,/<SystemTimeline session=\{sectionInspection\?null:active\}/)
  assert.doesNotMatch(app,/page === 'Drill' && !sectionInspection && <SystemTimeline/)
})
test('scene tree and property styles are shared without browser-default buttons',()=>{
  for(const cls of ['setup-tree-title','setup-tree-group-heading','setup-tree-item']) assert.ok(css.includes(':is(.setup-workspace-v1,.sys-drill) .'+cls),cls)
  assert.match(css,/\.sys-drill \.section-inspection-properties \.record-section-heading \{[^}]*background:#293138/)
  assert.match(drill,/<SetupSceneTree\b/)
})
test('inspection uses real project counts and does not invent training results',()=>{
  assert.match(properties,/project\.tunnels\.length/)
  assert.match(properties,/project\.waypoints\.length/)
  assert.match(properties,/No active simulation/)
  assert.match(drill,/custom && <div className="exercise-controls"><Button[^>]+disabled/)
  assert.match(drill,/disabled=\{custom \|\| view === 'firstPerson'\}/)
})
