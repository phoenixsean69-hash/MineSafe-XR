import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const source=readFileSync(new URL('../src/system/ReviewReports.tsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/system/system.css',import.meta.url),'utf8')
const reports=source.slice(source.indexOf('export function Reports('),source.indexOf('// M16B-UI2: Settings workstation.'))
const js=ts.transpileModule(reports,{fileName:'Reports.tsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true})
assert.equal(js.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0)
function harness(empty=false){
 const slots=[],calls={csv:[],printed:0,opened:[]};let cursor=0
 const s=(id,status,outcome,n,day)=>({id,status,outcome,score:n,scenario:{id:'sc-'+id,title:'Exercise '+id,area:'Mine',version:1,code:'MXR-'+id},createdAt:new Date(2026,0,day,12).getTime(),participants:[{id:'person-'+id,name:'Worker '+id}],instructor:'Instructor',events:[{}],notes:'Note '+id,mistakes:1,elapsedMs:2000,earlierRecord:outcome==='Earlier drill'?{}:null})
 const data={preferences:{organisation:'Mine'},sessions:empty?[]:[s('A','complete','Refuge reached',90,1),s('B','complete','Ended early',40,2),s('C','paused','In progress',25,3),s('D','complete','Earlier drill',null,4)]}
 const jsx=(type,props)=>({type,props:props??{}})
 const ctx={exports:{},require:id=>{assert.equal(id,'react/jsx-runtime');return {jsx,jsxs:jsx,Fragment:'fragment'}},useState:init=>{const i=cursor++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},Button:'Button',Field:'Field',Errors:'Errors',dateLabel:n=>String(n),duration:n=>String(n),drillScore:s=>s.score,sessionsCsv:records=>records.map(s=>s.id).join(','),download:(name,content)=>calls.csv.push(content),window:{print:()=>calls.printed++}}
 vm.runInNewContext(js.outputText,ctx)
 const render=()=>{cursor=0;return ctx.exports.Reports({data,onOpenSession:s=>calls.opened.push(s.id)})}
 const flat=node=>Array.isArray(node)?node.flatMap(flat):node&&typeof node==='object'&&node.props?[node,...flat(node.props.children)]:[]
 const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'&&node.props?text(node.props.children):['string','number'].includes(typeof node)?String(node):''
 const find=pred=>{const n=flat(render()).find(pred);assert.ok(n,'Missing control');return n}
 const button=label=>find(n=>['Button','button'].includes(n.type)&&text(n)===label)
 const filter=(label,value)=>find(n=>n.type==='select'&&n.props['aria-label']===label).props.onChange({target:{value}})
 const fact=label=>{const row=find(n=>n.type==='div'&&Array.isArray(n.props.children)&&n.props.children[0]?.type==='dt'&&text(n.props.children[0])===label);return text(row.props.children[1])}
 return {calls,render,find,button,filter,fact,text,flat}
}
test('empty report disables exports and shows zero totals without invented scores',()=>{const h=harness(true);assert.equal(h.button('Export CSV').props.disabled,true);assert.equal(h.button('Print report').props.disabled,true);assert.equal(h.fact('Recorded drills'),'0');assert.equal(h.fact('Average drill score'),'—')})
test('completed totals exclude paused and unscored earlier drills from average',()=>{const h=harness();assert.equal(h.fact('Recorded drills'),'3');assert.equal(h.fact('Average drill score'),'65%');assert.equal(h.fact('Refuge reached'),'1');h.filter('Report status filter','all');assert.equal(h.fact('Recorded drills'),'4');assert.equal(h.fact('Average drill score'),'65%')})
test('selected record opens only its Debrief and CSV retains all filtered records',()=>{const h=harness();h.button('Exercise A').props.onClick();assert.equal(h.fact('Instructor'),'Instructor');h.button('Open Debrief').props.onClick();assert.deepEqual(h.calls.opened,['A']);h.button('Export CSV').props.onClick();assert.equal(h.calls.csv[0],'D,B,A');h.button('Print report').props.onClick();assert.equal(h.calls.printed,1);h.button('Summary').props.onClick();assert.equal(h.fact('Recorded drills'),'3')})
test('filtering removes hidden selection and clear filters restores register',()=>{const h=harness();h.button('Exercise A').props.onClick();h.filter('Report trainee filter','person-B');assert.equal(h.fact('Recorded drills'),'1');assert.equal(h.flat(h.render()).some(n=>n.type==='Button'&&h.text(n)==='Open Debrief'),false);h.button('Clear filters').props.onClick();assert.equal(h.fact('Recorded drills'),'3')})
test('invalid dates disable export and print and remove records',()=>{const h=harness();for(const [label,value] of [['From','2026-02-01'],['To','2026-01-01']])h.find(n=>n.type==='Field'&&n.props.label===label).props.children.props.onChange({target:{value}});assert.equal(h.fact('Recorded drills'),'0');assert.equal(h.button('Export CSV').props.disabled,true);assert.equal(h.button('Print report').props.disabled,true);assert.ok(h.find(n=>n.type==='Errors'))})
test('reports use scoped register and print styles, not dashboard widgets',()=>{assert.doesNotMatch(reports,/sys-metrics|sys-outcome-bars|sys-report-panels/);assert.match(reports,/mxr-report-register/);assert.match(css,/\.mxr-report-layout\{display:grid/);assert.match(css,/\.mxr-reports-workbench \.mxr-report-summary-print-only\{display:block!important/);assert.match(css,/\.mxr-reports-workbench \.mxr-report-table\{min-width:0!important/)})
