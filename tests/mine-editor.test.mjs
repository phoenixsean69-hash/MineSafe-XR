import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function moduleUrl(relative,deps={}){let {outputText:code}=ts.transpileModule(readFileSync(new URL(relative,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});for(const [s,u] of Object.entries(deps))code=code.replaceAll(JSON.stringify(s),JSON.stringify(u)).replaceAll("'"+s+"'",JSON.stringify(u));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')}
const pUrl=moduleUrl('../src/mine/project.ts'),cUrl=moduleUrl('../src/mine/compiler.ts',{'./project':pUrl})
const {emptyMine,startHistory,commitHistory,undoHistory,redoHistory,snapPoint,appendTunnel,moveTunnel,planBounds}=await import(moduleUrl('../src/mine/editor.ts',{'./project':pUrl,'./compiler':cUrl}))
const {compileMine}=await import(cUrl)
const base=()=>startHistory(emptyMine('test-mine'))
test('blank project has one level and no invented objects',()=>{const p=base().present;assert.equal(p.tunnels.length,0);assert.equal(p.waypoints.length,0);assert.equal(p.units,'m');assert.throws(()=>compileMine(p),/1–128/);assert.deepEqual(planBounds(p),[-20,-15,40,30])})
test('snap positive and negative coordinates',()=>{assert.deepEqual(snapPoint([2.24,-3.74],.5),[2,-3.5]);assert.throws(()=>snapPoint([0,0],0))})
test('draw diagonal tunnel and compile exact coordinates',()=>{const h=commitHistory(base(),p=>appendTunnel(p,'t1',[0,0],[12,9]));assert.equal(h.present.version,2);assert.equal(compileMine(h.present).tunnels[0].scale[0],15);assert.deepEqual(h.past[0].tunnels,[])})
test('reject zero length and out of range dimensions without mutation',()=>{const h=base();assert.throws(()=>commitHistory(h,p=>appendTunnel(p,'bad',[0,0],[0,0])));assert.equal(h.present.tunnels.length,0);const a=commitHistory(h,p=>appendTunnel(p,'a',[0,0],[10,0]));assert.throws(()=>commitHistory(a,p=>{p.tunnels[0].width=99}));assert.equal(a.present.tunnels[0].width,4)})
test('move undo redo and branch edits',()=>{const a=commitHistory(base(),p=>appendTunnel(p,'a',[0,0],[10,0]));const b=commitHistory(a,p=>moveTunnel(p.tunnels[0],2,3));assert.deepEqual(b.present.tunnels[0].from,[2,0,3]);const u=undoHistory(b);assert.deepEqual(u.present,a.present);assert.deepEqual(redoHistory(u).present,b.present);assert.equal(commitHistory(u,p=>{p.name='Branch'}).future.length,0)})
test('delete final tunnel is allowed as draft, not as compiled mine',()=>{const a=commitHistory(base(),p=>appendTunnel(p,'a',[0,0],[10,0]));const b=commitHistory(a,p=>{p.tunnels=[]});assert.equal(b.present.tunnels.length,0);assert.throws(()=>compileMine(b.present));assert.equal(undoHistory(b).present.tunnels.length,1)})
test('no-op does not create history and edit limits apply',()=>{const h=base();assert.equal(commitHistory(h,()=>{}),h);assert.throws(()=>commitHistory(h,p=>{for(let i=0;i<129;i++)appendTunnel(p,'t'+i,[0,i],[2,i])}),/128/)})
test('editor reloads an unfinished but structurally valid project',()=>{const h=base();assert.deepEqual(startHistory(JSON.parse(JSON.stringify(h.present))).present,h.present);const p=JSON.parse(JSON.stringify(h.present));p.levels.push({id:'other',name:'Other level',elevation:5});assert.throws(()=>startHistory(p),/one horizontal level/)})

test('large single-level projects can be authored beyond the former tunnel ceiling',()=>{const h=commitHistory(base(),p=>{for(let i=0;i<60;i++)appendTunnel(p,'expanded-'+i,[0,i*6],[12,i*6])});assert.equal(h.present.tunnels.length,60);assert.equal(compileMine(h.present).tunnels.length,60)})
