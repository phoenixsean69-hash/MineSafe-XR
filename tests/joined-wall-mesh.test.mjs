import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
function moduleUrl(relative,deps={}){let {outputText:code}=ts.transpileModule(readFileSync(new URL(relative,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}});for(const [s,u] of Object.entries(deps))code=code.replaceAll(JSON.stringify(s),JSON.stringify(u)).replaceAll("'"+s+"'",JSON.stringify(u));return 'data:text/javascript;base64,'+Buffer.from(code).toString('base64')}
const pUrl=moduleUrl('../src/mine/project.ts'),cUrl=moduleUrl('../src/mine/compiler.ts',{'./project':pUrl})
const {emptyMine,appendTunnel}=await import(moduleUrl('../src/mine/editor.ts',{'./project':pUrl,'./compiler':cUrl}))
const {compileMine}=await import(cUrl)
const {buildJoinedWallMesh,joinedWallSelection,nearestWallPoint}=await import(moduleUrl('../src/mine/joinedWallMesh.ts'))
const edge=(a,b,height=4)=>({a,b,height})
function mine(segments){const p=emptyMine('shell');segments.forEach(([a,b,c],i)=>appendTunnel(p,'t'+i,a,b,c));return p}
const close=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`)
const pointClose=(a,b)=>a.forEach((v,i)=>close(v,b[i]))
function verify(m){
 assert.equal(m.positions.length,m.normals.length);assert.equal(m.uvs.length,m.positions.length/3*2)
 assert.ok(m.positions.every(Number.isFinite));assert.ok(m.uvs.every(Number.isFinite))
 for(let i=0;i<m.normals.length;i+=3)close(Math.hypot(...m.normals.subarray(i,i+3)),1,1e-4)
 for(const indices of [m.base,m.upper,m.cutCap,m.topCap]){assert.equal(indices.length%3,0);assert.ok(indices.every(i=>i<m.positions.length/3))}
}
test('empty wall shell has no vertices or caps',()=>{const m=buildJoinedWallMesh([],0);assert.equal(m.positions.length,0);assert.equal(m.endCaps,0)})
test('connected straight and angled segments share their complete selection rails',()=>{const m=buildJoinedWallMesh([edge([0,0],[8,0]),edge([8,0],[10,2])],0);verify(m);assert.equal(m.chains,1);assert.equal(m.endCaps,2);for(const b of ['base','upper'])for(let k=0;k<4;k++)pointClose(m.rails[0][b][k].at(-1),m.rails[1][b][k][0])})
test('curved tunnel removes per-segment end caps',()=>{const g=compileMine(mine([[[0,0],[20,0],[10,4]]])).joined,m=buildJoinedWallMesh(g.walls,0);assert.ok(g.walls.length>4);assert.equal(m.chains,2);assert.equal(m.endCaps,4);verify(m)})
test('T and X junctions render only the actual joined boundaries',()=>{for(const branch of [[[0,0],[0,10]],[[0,-10],[0,10]]]){const g=compileMine(mine([[[-10,0],[10,0]],branch])).joined;const before=JSON.stringify(g);const m=buildJoinedWallMesh(g.walls,0);verify(m);assert.equal(m.endCaps,branch[0][1]===0?6:8);assert.equal(JSON.stringify(g),before)}})
test('a closed ring needs no end caps and closes the UV seam spatially',()=>{const e=[edge([0,0],[10,0]),edge([10,0],[10,10]),edge([10,10],[0,10]),edge([0,10],[0,0])],m=buildJoinedWallMesh(e,0);assert.equal(m.chains,1);assert.equal(m.endCaps,0);for(const b of ['base','upper'])for(let k=0;k<4;k++)pointClose(m.rails[3][b][k].at(-1),m.rails[0][b][k][0]);verify(m)})
test('different wall heights meet without gaps at a junction',()=>{const m=buildJoinedWallMesh([edge([0,0],[8,0],3),edge([8,0],[12,3],6)],0);for(let k=0;k<4;k++)pointClose(m.rails[0].upper[k].at(-1),m.rails[1].upper[k][0]);assert.ok(m.rails[1].upper[2].at(-1)[1]>m.rails[0].upper[2][0][1]+2);verify(m)})
test('base and upper bands share exact interface rails and explicit floor contact',()=>{const m=buildJoinedWallMesh([edge([0,0],[8,0])],5);for(let k=0;k<2;k++)assert.deepEqual(m.rails[0].base[k+2],m.rails[0].upper[k]);const p=m.positions;let contact=0;for(let i=0;i<p.length;i+=3)if(Math.abs(p[i+1]-5)<1e-6&&Math.abs(p[i+2])<1e-6)contact++;assert.ok(contact>10);verify(m)})
test('wall and top-cap normals have the correct orientation',()=>{const m=buildJoinedWallMesh([edge([0,0],[12,0])],0);const normals=m.normals;const yAvg=Array.from(m.topCap).reduce((a,i)=>a+normals[3*i+1],0)/m.topCap.length;assert.ok(yAvg>.9);const cutAvg=Array.from(m.cutCap).reduce((a,i)=>a+normals[3*i+1],0)/m.cutCap.length;assert.ok(cutAvg>.9);const interior=Array.from(m.upper).filter(i=>m.positions[3*i]>3&&m.positions[3*i]<9&&m.positions[3*i+2]>-.25);assert.ok(interior.length>10);assert.ok(interior.reduce((s,i)=>s+normals[3*i+2],0)/interior.length>.75)})
test('manual openings and disconnected islands are not bridged',()=>{const p=mine([[[0,0],[10,0]],[[14,0],[20,0]]]);p.tunnels[0].opening={side:1,center:0,width:4};const g=compileMine(p).joined,m=buildJoinedWallMesh(g.walls,0);assert.equal(m.chains,5);assert.equal(m.endCaps,10);verify(m)})
test('selected outlines clip the actual surface rails and wall picking maps to the boundary',()=>{const e=edge([0,0],[10,0]),m=buildJoinedWallMesh([e],0);const lines=joinedWallSelection(m.rails[0].upper,[[.2,.7]]);assert.equal(lines.length,4);for(const l of lines){close(l[0][0],2);close(l.at(-1)[0],7)}assert.deepEqual(nearestWallPoint([e],[5,-.4]),[5,0])})
test('mesh quality is deterministic, detail adds samples, and indexing reuses vertices',()=>{const w=[edge([0,0],[30,0])],a=buildJoinedWallMesh(w,0),b=buildJoinedWallMesh(w,0),c=buildJoinedWallMesh(w,0,'detail');assert.deepEqual(a.positions,b.positions);assert.deepEqual(a.upper,b.upper);assert.ok(c.stations>a.stations);assert.ok((a.base.length+a.upper.length)>a.positions.length/3*3);verify(c)})
test('large supported layouts stay within a bounded vertex budget',()=>{const p=mine(Array.from({length:12},(_,i)=>[[0,i*9],[50,i*9]])),g=compileMine(p).joined;const m=buildJoinedWallMesh(g.walls,0);verify(m);assert.ok(m.positions.length/3<100000,`vertices: ${m.positions.length/3}`)})

test('M09B interior relief has physical depth without entering the designed floor',()=>{
 const m=buildJoinedWallMesh([edge([0,0],[12,0])],0,'detail');verify(m)
 // Straight boundary outward direction is -Z. Inner surface has outward recesses.
 const ids=new Set(m.upper);const relief=[]
 for(const i of ids){const x=m.positions[3*i],y=m.positions[3*i+1],z=m.positions[3*i+2],nz=m.normals[3*i+2];assert.ok(z<=1e-6,'Wall crosses the floor boundary');if(x>2&&x<10&&y>1&&y<3&&nz>.45)relief.push(-z)}
 assert.ok(relief.length>100);const variation=Math.max(...relief)-Math.min(...relief);assert.ok(variation>.20,`Relief variation ${variation}`)
})
test('M09B detail increases horizontal and vertical tessellation on a small section',()=>{
 const w=[edge([0,0],[12,0])],a=buildJoinedWallMesh(w,0),b=buildJoinedWallMesh(w,0,'detail');
 assert.ok(a.stations>=50);assert.ok(b.stations>=100);assert.ok(b.upper.length>a.upper.length*2);verify(a);verify(b)
})
test('M09B height map and relief stay deterministic on a curved connected boundary',()=>{
 const w=compileMine(mine([[[0,0],[20,0],[10,4]]])).joined.walls;
 const a=buildJoinedWallMesh(w,0,'detail'),b=buildJoinedWallMesh(w,0,'detail');assert.deepEqual(a.positions,b.positions);assert.deepEqual(a.normals,b.normals);verify(a)
})
