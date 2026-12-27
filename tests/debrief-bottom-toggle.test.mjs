import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const w=src('DebriefWorkbench.tsx'),c=src('system.css')
test('bottom dock starts and resets closed, preserving last selected content',()=>{
  assert.ok(w.includes("useState<Layout>(()=>({...initialLayout,bottom:'none'}))"))
  assert.ok(w.includes("side:session?defaults.side:'properties',bottom:'none'"))
  assert.ok(w.includes('JSON.stringify({...layout,bottom:lastBottom.current})'))
})
test('floating toggle is the only permanent bottom control and exposes accessible state',()=>{
  assert.ok(w.includes('className="mxr-floating-bottom-toggle"'))
  assert.ok(w.includes('aria-controls="mxr-debrief-bottom-dock"'))
  assert.ok(w.includes("aria-expanded={bottomOpen&&focus!=='plan'}"))
  assert.doesNotMatch(w.slice(w.indexOf('<footer className="mxr-wb-layout">')),/Bottom analysis panel/)
  assert.match(c,/mxr-floating-bottom-toggle\{position:absolute/)
})
test('hidden dock has no height or splitter; existing drag targets remain',()=>{
  assert.ok(w.includes("focus||!bottomOpen?'minmax(0,1fr)'"))
  assert.ok(w.includes('!focus&&bottomOpen&&<DockSplitter axis="horizontal"'))
  assert.ok(w.includes("['left','right','bottom'] as const"))
  assert.ok(w.includes("slot==='bottom'&&<select"))
})
