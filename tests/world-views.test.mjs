import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source=readFileSync(new URL('../src/components/world/viewMath.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {VIEW_OPTIONS,isOrtho,viewDirection,orthoZoom}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
test('ten distinct camera options and eight orthographic projections',()=>{assert.equal(VIEW_OPTIONS.length,10);assert.equal(new Set(VIEW_OPTIONS.map(v=>v.value)).size,10);assert.equal(VIEW_OPTIONS.filter(v=>isOrtho(v.value)).length,8)})
test('orthographic preset directions are finite and nonparallel to world up',()=>{for(const {value} of VIEW_OPTIONS){const [x,y,z]=viewDirection(value);assert.ok([x,y,z].every(Number.isFinite));assert.ok(Math.hypot(x,z)>0);assert.ok(Math.hypot(x,y,z)>0)}})
test('top, front and side views use their intended axes',()=>{assert.deepEqual(viewDirection('front'),[0,0,1]);assert.deepEqual(viewDirection('side'),[1,0,0]);assert.ok(viewDirection('top')[1]>0);assert.ok(Math.abs(viewDirection('top')[2])<.001)})
test('orthographic fitting covers each point with a 20 percent margin',()=>{for(const width of [120,320,640,1280,1920])for(const height of [100,250,480,900])for(const extent of [1,5,12,30]){const points=[[-extent,-3,0],[extent,3,0],[0,-6,2],[0,6,-2]];const zoom=orthoZoom(points,width,height);assert.ok(zoom>0);for(const [x,y] of points){assert.ok(Math.abs(x)*zoom<=width/2/1.2+1e-8);assert.ok(Math.abs(y)*zoom<=height/2/1.2+1e-8)}}})
test('degenerate dimensions never return a nonfinite zoom',()=>{assert.ok(Number.isFinite(orthoZoom([],0,0)));assert.ok(orthoZoom([[0,0,0]],1,1)>0)})
