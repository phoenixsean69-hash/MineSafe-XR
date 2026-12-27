import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
function moduleUrl(relative,deps={}) {
  let {outputText:code}=ts.transpileModule(readFileSync(new URL(relative,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
  for(const [s,u] of Object.entries(deps))code=code.replaceAll(JSON.stringify(s),JSON.stringify(u)).replaceAll("'"+s+"'",JSON.stringify(u))
  return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')
}
const project=moduleUrl('../src/mine/project.ts'),compiler=moduleUrl('../src/mine/compiler.ts',{'./project':project}),types=moduleUrl('../src/system/types.ts'),layout=moduleUrl('../src/components/world/layout.ts')
const baseline=moduleUrl('../src/mine/baseline.ts',{'../components/world/layout':layout,'../system/types':types,'./project':project})
const {baselineMine}=await import(baseline)
const {resolveReplayLayout}=await import(moduleUrl('../src/system/replayLayout.ts',{'../mine/baseline':baseline,'../mine/compiler':compiler,'./types':types}))
test('legacy records reconstruct the known training layout',()=>{const r=resolveReplayLayout({});assert.equal(r.reconstructed,true);assert.equal(r.mine.project.tunnels.length,3);assert.equal(r.mine.project.waypoints.length,7);assert.equal(r.mine.routes.length,6)})
test('saved layout is used instead of the default geometry',()=>{const p=baselineMine();p.name='Recorded mine';p.version=8;p.equipment[0].name='Recorded loader';const r=resolveReplayLayout({layoutSnapshot:p});assert.equal(r.reconstructed,false);assert.equal(r.mine.project.version,8);assert.equal(r.mine.project.name,'Recorded mine');assert.equal(r.mine.project.equipment[0].name,'Recorded loader');p.equipment[0].name='Changed';assert.equal(r.mine.project.equipment[0].name,'Recorded loader')})
test('invalid recorded layout fails explicitly, not silently replaced',()=>assert.throws(()=>resolveReplayLayout({layoutSnapshot:{}})))
test('recorded graph mismatch is rejected',()=>{const p=baselineMine();p.waypoints[0].position[0]+=.1;assert.throws(()=>resolveReplayLayout({layoutSnapshot:p}),/does not match/)})
test('JSON round trip preserves a saved layout',()=>{const p=baselineMine();p.version=9;const r=resolveReplayLayout(JSON.parse(JSON.stringify({layoutSnapshot:p})));assert.equal(r.mine.project.version,9);assert.equal(r.reconstructed,false)})
