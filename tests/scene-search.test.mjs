import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const source=readFileSync(new URL('../src/system/sceneSearch.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {sceneMatches}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
test('scene search matches names case-insensitively',()=>{assert.equal(sceneMatches(' TUNNEL 5 ','Tunnel 5','Tunnels'),true);assert.equal(sceneMatches('Tunnel 5','Tunnel 4','Tunnels'),false)})
test('scene search matches group and name together',()=>{assert.equal(sceneMatches('equipment loader','LHD loader','Equipment'),true);assert.equal(sceneMatches('equipment loader','LHD loader','Hazards'),false)})
test('empty search restores all names',()=>{assert.equal(sceneMatches('  ','Tunnel 1'),true);assert.equal(sceneMatches('no match','Tunnel 1'),false)})
