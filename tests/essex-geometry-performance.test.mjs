import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import ts from 'typescript';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
function moduleUrl(source,deps={}) {
  let {outputText:code}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});
  for(const [key,value] of Object.entries(deps))code=code.replaceAll(JSON.stringify(key),JSON.stringify(value)).replaceAll("'"+key+"'",JSON.stringify(value));
  return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
}
const source=read('../src/mine/compiler.ts');
const projectUrl=moduleUrl(read('../src/mine/project.ts'));
const {compileMine}=await import(moduleUrl(source,{'./project':projectUrl}));
// Independent reference: restore exhaustive intersections and unfiltered sweep
// from the pre-M15B compiler. Compare complete outputs, not only counts.
const reference=source.replace(/  \/\/ M15B: sweep bounding boxes[\s\S]*?\n  xs\.sort/, '  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const x=edgeCrossX(all[i],all[j]);if(x!==null)xs.push(x)}\n  xs.sort').replace(/  \/\/ M15B: only polygons[\s\S]*?\n    const l=left\.map/, '  let left:Band[]=[]\n  for(let i=0;i<events.length;i++){\n    const x=events[i],next=events[i+1],right=next===undefined?[]:bandsAt(polyEdges,(x+next)/2)\n    const l=left.map');
assert.ok(!reference.includes('// M15B: sweep bounding boxes')&&!reference.includes('// M15B: only polygons')&&reference!==source,'Reference reconstruction failed');
const {compileMine:referenceCompile}=await import(moduleUrl(reference,{'./project':projectUrl}));
for(const file of ['m03-branch-mine.json','essex-33-dense-v68.json']) {
 test(`M15B ${file}: full compiler output equals exhaustive reference`,()=>{
  const p=JSON.parse(read('../examples/'+file));
  let start=performance.now();const expected=referenceCompile(p);const baseline=performance.now()-start;
  start=performance.now();const actual=compileMine(p);const optimized=performance.now()-start;
  assert.deepEqual(actual,expected);
  console.log(`${file}: reference ${baseline.toFixed(1)} ms; optimized ${optimized.toFixed(1)} ms; identical geometry and route data. Single-run timing, not a browser benchmark.`);
 });
}
