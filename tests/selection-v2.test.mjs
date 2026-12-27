import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const load=async path=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText).toString('base64'))
const {selectedIntervals,nearestTunnel,selectionClick}=await load('src/mine/selectionMath.ts')
const poly=(a,b)=>({points:[[a,0],[b,0],[b,2],[a,2]]})
test('shared wall is clipped to the selected tunnel only',()=>{const r=selectedIntervals([poly(2,5)],[0,0],[10,0]);assert.equal(r.length,1);assert.ok(Math.abs(r[0][0]-.2)<1e-6);assert.ok(Math.abs(r[0][1]-.5)<1e-6)})
test('overlapping footprint pieces merge without duplicated intervals',()=>{const r=selectedIntervals([poly(1,4),poly(3,6)],[0,1],[10,1]);assert.equal(r.length,1);assert.ok(Math.abs(r[0][0]-.1)<1e-6);assert.ok(Math.abs(r[0][1]-.6)<1e-6)})
test('disjoint pieces stay separate and unrelated wall has no outline',()=>{assert.equal(selectedIntervals([poly(1,2),poly(5,6)],[0,1],[10,1]).length,2);assert.deepEqual(selectedIntervals([poly(1,2)],[0,3],[10,3]),[])})
test('nearest centreline resolves a junction deterministically',()=>{const paths=[{id:'z',path:[[0,-5],[0,5]]},{id:'a',path:[[-5,0],[5,0]]}];assert.equal(nearestTunnel([0,0],paths),'a');assert.equal(nearestTunnel([0,4],paths),'z');assert.equal(nearestTunnel([4,0],paths),'a');assert.equal(nearestTunnel([0,0],[]),null)})
test('drag and non-primary mouse clicks do not select',()=>{assert.equal(selectionClick(0,2),true);assert.equal(selectionClick(0,10),false);assert.equal(selectionClick(1,0),false);assert.equal(selectionClick(0,NaN),false)})
