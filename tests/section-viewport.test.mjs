import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
async function load(p){const {outputText}=ts.transpileModule(readFileSync(new URL(p,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});return import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))}
const {wheelFactor,zoomPlan}=await load('../src/mine/planZoom.ts')
const {canInspectSections}=await load('../src/system/sectionAccess.ts')
test('wheel up zooms in, wheel down zooms out, zero is neutral',()=>{assert.ok(wheelFactor(-100,0)<1);assert.ok(wheelFactor(100,0)>1);assert.equal(wheelFactor(0,0),1)})
test('line and page scrolling are normalized',()=>{assert.equal(wheelFactor(1,1),wheelFactor(16,0));assert.equal(wheelFactor(1,2),wheelFactor(400,0))})
test('cursor anchor stays at same relative position after zoom',()=>{const box=[-20,-15,40,30],anchor=[-8,10];for(const delta of [-100,-1,1,100]){const b=zoomPlan(box,wheelFactor(delta,0),anchor);for(const i of [0,1])assert.ok(Math.abs((anchor[i]-box[i])/box[i+2]-(anchor[i]-b[i])/b[i+2])<1e-10)}})
test('wheel zoom remains finite and within normal limits',()=>{let b=[-20,-15,40,30];for(let i=0;i<100;i++)b=zoomPlan(b,wheelFactor(-10000,0));assert.ok(Math.min(b[2],b[3])>=5-1e-9);for(let i=0;i<100;i++)b=zoomPlan(b,wheelFactor(10000,0));assert.ok(Math.max(b[2],b[3])<=1e7+1e-6&&Math.max(b[2],b[3])>1400);assert.ok(b.every(Number.isFinite));assert.equal(wheelFactor(NaN,0),1)})
test('ready running and paused live drills are locked to their layout',()=>{for(const status of ['ready','running','paused'])assert.equal(canInspectSections({status,earlierRecord:null}),false)})
test('no session, complete and read-only legacy sessions permit inspection',()=>{assert.equal(canInspectSections(null),true);assert.equal(canInspectSections({status:'complete',earlierRecord:null}),true);assert.equal(canInspectSections({status:'paused',earlierRecord:{}}),true)})
