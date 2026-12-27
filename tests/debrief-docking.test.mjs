import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const {outputText}=ts.transpileModule(src('dockingLayout.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {clampSplit,resizeDock,moveDock}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const layout={side:'properties',bottom:'summary',edge:'right',width:29,height:27}
test('vertical splitter respects left and right orientation',()=>{assert.equal(resizeDock('vertical','right',30,-100,1000),40);assert.equal(resizeDock('vertical','left',30,100,1000),40)})
test('horizontal splitter increases height when dragged upward',()=>assert.equal(resizeDock('horizontal','right',30,-50,500),40))
test('resize bounds protect plan space and handle invalid dimensions',()=>{assert.equal(clampSplit('vertical',99),55);assert.equal(clampSplit('horizontal',0),15);assert.equal(resizeDock('vertical','right',30,20,0),30);assert.equal(resizeDock('vertical','right',30,NaN,1000),30)})
test('moving a side dock left does not replace its contents',()=>assert.deepEqual(moveDock(layout,'side','left'),{...layout,edge:'left'}))
test('occupied destinations exchange the two panels',()=>{assert.deepEqual(moveDock(layout,'side','bottom'),{...layout,side:'summary',bottom:'properties'});assert.deepEqual(moveDock(layout,'bottom','left'),{...layout,side:'summary',bottom:'properties',edge:'left'})})
test('empty destinations are supported without losing panel content',()=>{const l={...layout,bottom:'none'};assert.deepEqual(moveDock(l,'side','bottom'),{...l,side:'none',bottom:'properties'});assert.deepEqual(moveDock(l,'bottom','left'),l)})
test('side splitter retains pointer capture, keyboard and accessible state',()=>{const w=src('DebriefWorkbench.tsx'),s=src('DockSplitter.tsx');assert.match(w,/<DockSplitter axis="vertical"/);assert.doesNotMatch(w,/<DockSplitter axis="horizontal"/);assert.match(s,/setPointerCapture/);assert.match(s,/role="separator"/);assert.match(s,/onKeyDown/);assert.match(s,/onLostPointerCapture/);assert.doesNotMatch(w,/aria-label="Right panel width"|aria-label="Bottom panel height"/)})
test('docking destinations and compact metadata styles are present',()=>{const w=src('DebriefWorkbench.tsx'),c=src('system.css');assert.ok(w.includes("['left','right'] as const"));assert.ok(w.includes("moveDock(l,'side',target)"));assert.match(w,/edge:v.edge==='left'/);assert.ok(c.includes('grid-template-columns:minmax(0,150px) minmax(0,1fr)'));assert.ok(c.includes('dd{text-align:left'))})
