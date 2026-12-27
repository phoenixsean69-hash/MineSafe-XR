import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const src=f=>readFileSync(new URL('../src/system/'+f,import.meta.url),'utf8')
const {outputText}=ts.transpileModule(src('debriefPanelKinds.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {ANALYSIS_KINDS,isAnalysisKind,restoreAnalysisKind}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const w=src('DebriefWorkbench.tsx')
test('only four analytical panels are permitted in the modal',()=>{assert.deepEqual(ANALYSIS_KINDS,['events','response','movement','summary']);for(const k of ANALYSIS_KINDS)assert.equal(isAnalysisKind(k),true);for(const k of ['properties','none','unknown',null,undefined,42])assert.equal(isAnalysisKind(k),false)})
test('legacy invalid modal selections fall back without modifying valid choices',()=>{for(const k of ['properties','none',null,'invalid']){assert.equal(restoreAnalysisKind(k,'summary'),'summary');assert.equal(restoreAnalysisKind(k,'response'),'response')}for(const k of ANALYSIS_KINDS)assert.equal(restoreAnalysisKind(k,'summary'),k)})
test('side selector is in the dock header, not the footer, and retains all options',()=>{const side=w.slice(w.indexOf('const sideDock='),w.indexOf('return <div className="mxr-wb mxr-dock-v2"'));assert.match(side,/<header[\s\S]*className="mxr-side-panel-select"/);assert.match(side,/Object.entries\(labels\).map/);const footer=w.slice(w.indexOf('<footer className="mxr-wb-layout">'),w.indexOf('{analysisOpen&&<Modal'));assert.doesNotMatch(footer,/<select/);assert.match(footer,/Reopen side panel/);assert.match(w,/properties:'Section properties'/)})
test('modal uses validated selection and cannot render structural inspector content',()=>{const modal=w.slice(w.indexOf('{analysisOpen&&<Modal'));assert.match(modal,/ANALYSIS_KINDS.map/);assert.match(modal,/if\(isAnalysisKind\(value\)\)setAnalysisKind\(value\)/);assert.match(w,/restoreAnalysisKind\(initialLayout.bottom,defaultBottom\)/);assert.match(w,/useState<AnalysisKind>/);assert.doesNotMatch(modal,/Object.entries\(labels\)/)})
