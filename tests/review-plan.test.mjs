import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/system/planMath.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}})
const {reviewPlanBounds,nicePlanStep,planDistance,displayLength}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
test('two-point measurement is horizontal Euclidean distance',()=>assert.equal(planDistance([1,2],[4,6]),5))
test('units remain distinct from metres',()=>{assert.equal(displayLength(24.125,'scene'),'24.13 su');assert.equal(displayLength(24.125,'m'),'24.13 m')})
test('scale steps are finite and use a 1-2-5 progression',()=>{assert.equal(nicePlanStep(68),50);assert.equal(nicePlanStep(2.8),2);assert.equal(nicePlanStep(.08),.05);assert.equal(nicePlanStep(0),1)})
test('plan fit includes distant geometry and equipment, with no fixed extent',()=>{const mine={joined:{footprints:[{points:[[-20000,0],[40000,8]]}]},project:{equipment:[{position:[50000,0,100]}],hazards:[],waypoints:[]}};const [x,z,w,h]=reviewPlanBounds(mine);assert.ok(x<-20000&&x+w>50000&&z<0&&z+h>100)})
test('empty plan fallback is finite',()=>assert.deepEqual(reviewPlanBounds({joined:{footprints:[]},project:{equipment:[],hazards:[],waypoints:[]}}),[-10,-10,20,20]))
