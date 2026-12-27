import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source = readFileSync(new URL('../src/components/world/geology.ts', import.meta.url), 'utf8')
const {outputText} = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {rockBand} = await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
test('G03 rock bands have valid UVs, unit normals and unchanged walking clearance',()=>{
  for(const along of ['x','z'])for(const side of [-1,1])for(const length of [.002,.1,.75,2,5,18])for(const height of [1,2.5,4,8]){
    const span={side,start:-length/2,end:length/2}
    const a=rockBand(span,2,height,along,'base'),b=rockBand(span,2,height,along,'upper')
    assert.deepEqual(a.selectionRails[2],b.selectionRails[0]);assert.deepEqual(a.selectionRails[3],b.selectionRails[1])
    for(const g of [a,b]){
      assert.equal(g.positions.length,g.shades.length*9);assert.equal(g.normals.length,g.positions.length);assert.equal(g.uvs.length,g.positions.length/3*2)
      assert.ok(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.uvs.every(Number.isFinite))
      for(let i=0;i<g.positions.length;i+=3){assert.ok(side*g.positions[i+(along==='x'?2:0)]>=2);assert.ok(Math.abs(Math.hypot(...g.normals.slice(i,i+3))-1)<1e-7)}
    }
  }
})
test('G03 provides genuine geometric relief along the inner rock face',()=>{
  const g=rockBand({side:1,start:-5,end:5},2,4,'x','upper')
  const rail=g.selectionRails[2];const depths=rail.map(p=>p[2]);assert.ok(Math.max(...depths)-Math.min(...depths)>.08)
  assert.ok(rail.length>30)
})