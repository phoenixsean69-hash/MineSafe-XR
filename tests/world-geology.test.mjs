import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
async function load(relative) {
  const source = readFileSync(new URL(relative, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } })
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'))
}
const { rockBand, wallSpans, supportStations, showUpperWall } = await load('../src/components/world/geology.ts')
const { TUNNELS, onTunnelFloor } = await load('../src/components/world/layout.ts')
const { NODES, EDGES } = await load('../src/system/types.ts')
test('tunnel walls and arches leave declared junctions open', () => {
  for (const t of TUNNELS) {
    const length = t.along === 'x' ? t.scale[0] : t.scale[2]
    const spans = wallSpans(length,t.opening)
    assert.ok(spans.every(s=>s.start<s.end))
    if (!t.opening) continue
    const { side, center, width } = t.opening
    for (const s of spans.filter(s=>s.side===side)) assert.ok(s.end <= center-width/2+1e-8 || s.start >= center+width/2-1e-8)
    for (const station of supportStations(length,t.opening)) assert.ok(Math.abs(station-center)>width/2+0.35)
  }
})
test('rock geometry is finite, deterministic and outside the walking footprint', () => {
  for (const t of TUNNELS) {
    const length=t.along==='x'?t.scale[0]:t.scale[2], half=(t.along==='x'?t.scale[2]:t.scale[0])/2
    for(const span of wallSpans(length,t.opening)) for(const band of ['base','upper']) {
      const result=rockBand(span,half,t.scale[1],t.along,band)
      assert.deepEqual(result,rockBand(span,half,t.scale[1],t.along,band))
      assert.equal(result.positions.length, result.shades.length*9)
      assert.ok(result.positions.every(Number.isFinite))
      assert.ok(result.shades.every(x=>x>0 && x<=1.18))
      for(let i=0;i<result.positions.length;i+=3) assert.ok(span.side*result.positions[i+(t.along==='x'?2:0)]>=half)
      // Each triangle has nonzero area.
      for(let i=0;i<result.positions.length;i+=9){
        const p=result.positions.slice(i,i+9), a=[p[3]-p[0],p[4]-p[1],p[5]-p[2]], b=[p[6]-p[0],p[7]-p[1],p[8]-p[2]]
        assert.ok(Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])>1e-9)
      }
    }
  }
})
test('cutaway visibility removes camera-facing walls and both walls in top view', () => {
  assert.equal(showUpperWall(-1,5,5,10),true)
  assert.equal(showUpperWall(1,5,5,10),false)
  assert.equal(showUpperWall(-1,-5,5,10),false)
  assert.equal(showUpperWall(1,-5,5,10),true)
  for (const side of [-1,1]) assert.equal(showUpperWall(side,0.1,30,1),false)
})
test('route centerlines and 0.5-unit shoulder clearance remain on floor', () => {
  assert.equal(NODES.length,7); assert.equal(EDGES.length,6)
  for(const e of EDGES){
    const a=NODES.find(n=>n.id===e.from).position,b=NODES.find(n=>n.id===e.to).position
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)
    for(let i=0;i<=100;i++)for(const offset of [-0.5,0,0.5]){
      const x=a[0]+dx*i/100-dz/length*offset,z=a[2]+dz*i/100+dx/length*offset
      assert.ok(onTunnelFloor([x,0,z]),`${e.id} ${i} ${offset}`)
    }
  }
})
