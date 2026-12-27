import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const section=src('DebriefSectionPlan.tsx'),replay=src('ReplayViewport.tsx'),wb=src('DebriefWorkbench.tsx'),report=src('ReviewReports.tsx'),plan=src('ReviewPlan.tsx')
test('saved sections and recordings use the shared docked workbench',()=>{
 assert.match(section,/<DebriefWorkbench session=\{null\}/);assert.match(replay,/<DebriefWorkbench session=\{session\}/)
 assert.match(section,/export function useDebriefGeometry/);assert.match(replay,/useDebriefGeometry\(resolved\?\.mine/)
 assert.equal((report.match(/selector=\{workspaceSelector\}/g)||[]).length,2)
})
test('inspection never passes the selected replay record into the saved section',()=>{
 assert.match(section,/session=\{null\}/);assert.match(wb,/if\(!session\)\{/);assert.match(wb,/No recorded simulation/)
 assert.match(wb,/session\?\.events\?\?\[\]/);assert.match(report,/mxr-inspection-transport/)
 assert.match(report,/disabled=\{!!sectionId\|\|!session\}/)
})
test('both modes retain plan controls and configurable dock selection',()=>{
 assert.match(plan,/aria-label="Analysis layer"/);assert.match(plan,/disabled=\{!track\?\.available\}/)
 assert.match(wb,/properties:'Section properties'/);assert.match(wb,/Right analysis panel/);assert.match(wb,/Bottom analysis panel/)
 assert.match(wb,/key\+'\.inspection'/)
})
