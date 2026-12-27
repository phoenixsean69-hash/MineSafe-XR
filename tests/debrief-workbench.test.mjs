import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/system/workbenchMath.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {summarizeTrack,cursorAt}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const track={available:true,elapsed:5000,attempts:[],spans:[{a:[0,0],b:[0,0],start:0,end:1000},{a:[0,0],b:[4,0],start:1000,end:3000},{a:[10,0],b:[10,0],start:3000,end:5000}]}
test('legacy and absent movement remain unavailable',()=>{assert.equal(summarizeTrack(undefined,5000),null);assert.equal(summarizeTrack({...track,available:false},5000),null)})
test('partial replay is measured without inventing teleport distance',()=>{assert.deepEqual(summarizeTrack(track,2000),{distance:2,stationary:1000,peakSpeed:2});assert.deepEqual(summarizeTrack(track,5000),{distance:4,stationary:3000,peakSpeed:2})})
test('cursor bounds and baseline',()=>{assert.equal(cursorAt(-1,5000),0);assert.equal(cursorAt(6000,5000),5000);assert.deepEqual(summarizeTrack(track,-1),{distance:0,stationary:0,peakSpeed:0})})
