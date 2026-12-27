import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/components/world/assetMeshData.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {loftData,chamferRing,airfoilRing}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const normal=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]}
const p=(m,i)=>m.positions.slice(i*3,i*3+3)
const rings=[chamferRing(0,-1,1,1,.2),chamferRing(2,-1,1,1,.2)]
test('indexed chamfer loft has valid positions, UVs, indices and seams',()=>{const m=loftData(rings);assert.equal(m.uvs.length,m.positions.length/3*2);assert.ok(m.positions.every(Number.isFinite));assert.ok(m.indices.every(i=>i>=0&&i<m.positions.length/3));for(const [a,b] of m.seams)assert.deepEqual(p(m,a),p(m,b));assert.equal(m.indices.length,96)})
test('side normals face out and cap normals face opposite axial directions',()=>{const m=loftData(rings);for(let i=0;i<48;i+=3){const [a,b,c]=m.indices.slice(i,i+3).map(k=>p(m,k));const n=normal(a,b,c),y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;assert.ok(n[1]*y+n[2]*z>0)}for(let i=48;i<m.indices.length;i+=3){const [a,b,c]=m.indices.slice(i,i+3).map(k=>p(m,k));assert.ok(normal(a,b,c)[0]*(i<72?-1:1)>0)}})
test('uncapped strips exclude end surfaces',()=>{assert.equal(loftData(rings,false).indices.length,48)})
test('twisted airfoil has finite vertices and deterministic geometry',()=>{const r=[airfoilRing(.11,.11,.055,.5,0),airfoilRing(.24,.21,.06,.58,.03),airfoilRing(.61,.15,.027,.3,.11)];const a=loftData(r),b=loftData(r);assert.deepEqual(a,b);assert.ok(a.positions.every(Number.isFinite));for(let i=0;i<a.indices.length;i+=3){const v=a.indices.slice(i,i+3).map(k=>p(a,k));assert.ok(Math.hypot(...normal(...v))>1e-8)}})
test('invalid ring inputs rejected',()=>{assert.throws(()=>loftData([rings[0]]));assert.throws(()=>loftData([rings[1],rings[0]]));assert.throws(()=>chamferRing(1,1,0,.5,.2));assert.throws(()=>loftData([rings[0],{x:2,points:[[NaN,1],[1,2],[3,4]]}]))})
