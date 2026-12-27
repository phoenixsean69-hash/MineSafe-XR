import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const {outputText}=ts.transpileModule(src('debriefEvidence.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {eventCounts,responseEvidence,motionTiming,finiteRange}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
test('event counts distinguish cursor and unsuccessful recorded events',()=>{const events=[{atMs:0,success:null},{atMs:900,success:false},{atMs:1100,success:true}];assert.deepEqual(eventCounts(events,1000),{total:3,atCursor:2,unsuccessful:1});assert.equal(eventCounts(events,-1).atCursor,0)})
test('response distinguishes missing evidence and later decisions',()=>{const s={scenario:{requiredActions:['acknowledge','report','refuge']},decisions:{acknowledge:0,report:1200,refuge:null}};const r=responseEvidence(s,1000);assert.deepEqual(r.rows.map(r=>r.state),['recorded','later','unrecorded']);assert.equal(r.recorded,2);assert.equal(r.atCursor,1);assert.equal(responseEvidence(s,-1).atCursor,0)})
const track={available:true,elapsed:5000,spans:[{a:[0,0],b:[0,0],start:0,end:1000},{a:[0,0],b:[4,0],start:1000,end:3000},{a:[10,0],b:[10,0],start:3000,end:5000}]}
test('motion timing measures partial travel and excludes reset displacement',()=>{assert.deepEqual(motionTiming(track,2000),{moving:1000,stationary:1000,distance:2,meanSpeed:2});assert.deepEqual(motionTiming(track,5000),{moving:2000,stationary:3000,distance:4,meanSpeed:2})})
test('unavailable movement never yields a fabricated chart or zero reading',()=>{assert.equal(motionTiming(undefined,100),null);assert.equal(motionTiming({...track,available:false},100),null);assert.equal(motionTiming(track,-1).meanSpeed,null)})
test('geometry ranges do not fabricate values for empty sections',()=>{assert.equal(finiteRange([]),null);assert.deepEqual(finiteRange([NaN,4,3,7]),{min:3,max:7})})
test('workbench shares analytical components between modal and side dock',()=>{const w=src('DebriefWorkbench.tsx');for(const component of ['ChronologyPanel','ResponsePanel','MovementPanel','RecordSummaryPanel'])assert.match(w,new RegExp('<'+component+'\\b'));assert.match(w,/content\(analysisKind\)/);assert.match(w,/content\(layout.side\)/)})
test('evidence UI keeps missing records explicit and preserves searchable chronology',()=>{const p=src('DebriefEvidencePanels.tsx');assert.match(p,/Search recorded events/);assert.match(p,/No recorded events match/);assert.match(p,/Movement history unavailable/);assert.match(p,/Missing entries are not proof of failure/);assert.match(p,/aria-current=/);assert.match(p,/onInspect\(e.atMs\)/)})
