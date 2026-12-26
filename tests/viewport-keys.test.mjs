import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/components/world/viewportKeys.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {viewportAction,oppositePreset}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const key=(code,options={})=>viewportAction({code,key:'',ctrlKey:false,altKey:false,shiftKey:false,metaKey:false,...options})
test('axis keys and inverse axes',()=>{for(const [code,normal,reverse] of [['Numpad1','front','back'],['Numpad3','side','left'],['Numpad7','top','bottom']]){assert.deepEqual(key(code),{type:'preset',view:normal});assert.deepEqual(key(code,{ctrlKey:true}),{type:'preset',view:reverse});assert.equal(oppositePreset(normal),reverse);assert.equal(oppositePreset(reverse),normal)}})
test('physical numpad codes work with Num Lock off',()=>assert.deepEqual(key('Numpad1',{key:'End'}),{type:'preset',view:'front'}))
test('ordinary number row is not intercepted; Alt provides laptop mapping',()=>{for(let n=1;n<=9;n++){assert.equal(key('Digit'+n),null);assert.deepEqual(key('Digit'+n,{altKey:true}),key('Numpad'+n))}})
test('orbit and pan directions',()=>{for(const [n,x,y] of [[2,0,-1],[4,-1,0],[6,1,0],[8,0,1]]){assert.deepEqual(key('Numpad'+n),{type:'orbit',x,y});assert.deepEqual(key('Numpad'+n,{ctrlKey:true}),{type:'pan',x,y})}})
test('projection and opposite view',()=>{assert.equal(key('Numpad5').type,'projection');assert.equal(key('Numpad9').type,'opposite');assert.equal(key('Numpad0'),null);assert.equal(oppositePreset('orthographic'),null)})
test('zoom factors are inverse',()=>assert.ok(Math.abs(key('NumpadAdd').factor*key('NumpadSubtract').factor-1)<1e-9))
test('framing and focus shortcuts',()=>{assert.equal(key('Home').type,'frameAll');assert.equal(key('NumpadDecimal').type,'frameSelected');assert.equal(key('Period',{altKey:true}).type,'frameSelected');assert.equal(key('Space',{ctrlKey:true}).type,'maximize')})
test('unrelated and modified commands are not intercepted',()=>{for(const code of ['KeyG','Space','Tab','Escape','ArrowUp','Digit1'])assert.equal(key(code),null);assert.equal(key('Numpad5',{shiftKey:true}),null);assert.equal(key('Numpad1',{metaKey:true}),null);assert.equal(key('Home',{ctrlKey:true}),null)})
