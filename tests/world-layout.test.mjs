import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
async function load(relative) {
  const source = readFileSync(new URL(relative, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } })
  return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'))
}
const { TUNNELS, onTunnelFloor } = await load('../src/components/world/layout.ts')
const { NODES, EDGES } = await load('../src/system/types.ts')
test('existing training layout has three sections, seven nodes and six edges', () => {
  assert.equal(TUNNELS.length, 3)
  assert.equal(NODES.length, 7)
  assert.equal(EDGES.length, 6)
  assert.equal(new Set(TUNNELS.map(t => t.id)).size, 3)
})
test('every training waypoint lies on the existing tunnel footprint', () => {
  for (const node of NODES) assert.ok(onTunnelFloor(node.position), node.id)
})
test('each graph edge remains within the floor footprint', () => {
  for (const edge of EDGES) {
    const a = NODES.find(n => n.id === edge.from).position
    const b = NODES.find(n => n.id === edge.to).position
    for (let i=0; i<=100; i++) assert.ok(onTunnelFloor(a.map((v,j)=>v+(b[j]-v)*i/100)), edge.id + ' sample ' + i)
  }
})
