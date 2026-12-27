import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source=readFileSync(new URL('../src/system/startupPreference.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {shouldShowStartup,rememberStartupDismissal,STARTUP_DISMISSED_KEY}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
function memory(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('first launch shows the startup centre',()=>assert.equal(shouldShowStartup(memory()),true))
test('dismissal survives a new initialization',()=>{const s=memory();assert.equal(rememberStartupDismissal(s),true);assert.equal(s.getItem(STARTUP_DISMISSED_KEY),'1');assert.equal(shouldShowStartup(s),false)})
test('dismissal is idempotent',()=>{const s=memory();rememberStartupDismissal(s);rememberStartupDismissal(s);assert.equal(shouldShowStartup(s),false)})
test('unavailable storage does not interrupt workspace',()=>{const s={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};assert.equal(shouldShowStartup(s),false);assert.equal(rememberStartupDismissal(s),false)})
