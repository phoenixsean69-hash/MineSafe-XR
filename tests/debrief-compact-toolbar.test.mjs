import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const plan=src('ReviewPlan.tsx'),section=src('DebriefSectionPlan.tsx'),replay=src('ReplayViewport.tsx'),workbench=src('DebriefWorkbench.tsx'),reports=src('ReviewReports.tsx'),css=src('system.css')
test('display controls are direct accessible buttons, not a native display menu',()=>{
 assert.doesNotMatch(plan,/aria-label="Plan display options"/)
 for(const name of ['Dimensions','Grid','Routes','Essential labels','All labels','No labels','Fit plan','Measure between two points'])assert.ok(plan.includes('aria-label="'+name+'"'),name)
 for(const state of ['dimensions','grid','routes','measure'])assert.ok(plan.includes('aria-pressed={'+state+'}'),state)
 for(const mode of ['essential','all','off'])assert.ok(plan.includes("aria-pressed={labels==='"+mode+"'}"),mode)
})
test('both plan modes mount their controls in a single parent toolbar',()=>{
 assert.ok(plan.includes('createPortal(planTools,toolbarHost)'))
 assert.ok(section.includes('toolbarHost={toolbarHost}'))
 assert.ok(replay.includes('renderPlan={toolbarHost=>'))
 assert.ok(workbench.includes('renderPlan(toolbarHost)'))
 assert.ok(css.includes('.review-plan.review-plan-external-toolbar{grid-template-rows:minmax(0,1fr) auto;}'))
 assert.ok(css.includes('.sys-debrief.mxr-debrief-compact{grid-template-rows:minmax(0,1fr);}'))
 assert.doesNotMatch(reports,/debrief-section-inspection mxr-debrief-compact">\s*<header/)
})
test('heatmap options, measure, fit and dock configuration remain available',()=>{
 for(const label of ['Analysis layer','Heatmap time range','Heatmap grid cell size'])assert.ok(plan.includes('aria-label="'+label+'"'))
 assert.ok(plan.includes('onClick={toggleMeasure}'))
 assert.ok(plan.includes('onClick={()=>setBox(fit)}'))
 assert.ok(workbench.includes('Right analysis panel')&&workbench.includes('Bottom analysis panel'))
 assert.ok(reports.includes('aria-label="Repeat drill"')&&reports.includes('aria-label="Export record"'))
})
