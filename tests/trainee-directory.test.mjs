import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const source=readFileSync(new URL('../src/system/traineeDirectory.ts',import.meta.url),'utf8')
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {filterTrainees,rosterSelection,traineeHistory}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const t=(id,name,active=true,department='',role='',employeeNumber='')=>({id,name,active,department,role,employeeNumber})
const trainees=[t('3','Worker 017',true,'Operations','Miner','EMP-017'),t('1','Anna Moyo',false,'Safety'),t('2','Beatrice Dube',true,'Engineering')]
test('status and multi-term search preserve real records and alphabetical ordering',()=>{
 assert.deepEqual(filterTrainees(trainees,'active','').map(t=>t.id),['2','3'])
 assert.deepEqual(filterTrainees(trainees,'inactive','safety').map(t=>t.id),['1'])
 assert.deepEqual(filterTrainees(trainees,'all','  MINER  emp-017 ').map(t=>t.id),['3'])
 assert.deepEqual(trainees.map(t=>t.id),['3','1','2'])
})
test('selection follows the visible roster and clears when empty',()=>{
 assert.equal(rosterSelection(trainees,'2').id,'2')
 assert.equal(rosterSelection([trainees[0]],'2').id,'3')
 assert.equal(rosterSelection([],null),null)
})
test('history indexes real participant IDs once and keeps newest sessions first',()=>{
 const sessions=[{id:'a',createdAt:1,participants:[{id:'3'},{id:'3'}],status:'complete'},{id:'b',createdAt:2,participants:[{id:'3'},{id:'2'}],status:'paused'}]
 const h=traineeHistory(sessions)
 assert.deepEqual(h.get('3').map(s=>s.id),['b','a'])
 assert.equal(h.get('3').filter(s=>s.status==='complete').length,1)
 assert.equal(h.get('1'),undefined)
 assert.deepEqual(sessions.map(s=>s.id),['a','b'])
})
test('trainee view keeps existing validation and archive confirmation, scoped styling and real history navigation',()=>{
 const catalog=readFileSync(new URL('../src/system/Catalogs.tsx',import.meta.url),'utf8')
 const section=catalog.slice(catalog.indexOf('export function Trainees'),catalog.indexOf('export function Incidents'))
 assert.match(section,/validateTrainee\(/);assert.match(section,/onSave\(record\)/);assert.match(section,/onOpenSession\(s\)/)
 assert.match(section,/archive\.active \? 'Deactivate trainee\?'/);assert.match(section,/aria-pressed=\{detail\?\.id === t\.id\}/)
 assert.match(section,/className="mxr-trainee-inspector"/);assert.doesNotMatch(section,/setDetail\(/)
 const css=readFileSync(new URL('../src/system/system.css',import.meta.url),'utf8').split('/* M16B-UI1:')[1]
 assert.ok(css);assert.doesNotMatch(css,/gradient\(|box-shadow:\s*(?!none)[^;]+/)
 assert.match(css,/tr\.is-selected td \{ background:#46647b/)
})
