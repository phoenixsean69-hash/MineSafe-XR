import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const source=readFileSync(new URL('../src/system/ReviewReports.tsx',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/system/system.css',import.meta.url),'utf8')
const marker='export function Settings('
const settings=source.slice(source.indexOf(marker))
const js=ts.transpileModule(settings,{fileName:'Settings.tsx',compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020},reportDiagnostics:true})
assert.equal(js.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0)
// Isolated component wiring tests: hook and JSX doubles, not a browser render.
function harness(){
 const slots=[],calls={save:[],backup:[],merge:[],notify:[]};let cursor=0
 const data={preferences:{instructor:'Original',organisation:'Mine',autoEvents:false,showRoutes:true,showLabels:true,showGrid:true,showWarnings:true,viewStyle:'solid'},scenarios:[],incidents:[],trainees:[],sessions:[]}
 const incoming={...data,trainees:[{id:'worker'}]}
 const jsx=(type,props)=>({type,props:props??{}})
 const ctx={Error,exports:{},require:id=>{assert.equal(id,'react/jsx-runtime');return {jsx,jsxs:jsx,Fragment:'fragment'}},useState:init=>{const i=cursor++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},useRef:init=>{const i=cursor++;if(!(i in slots))slots[i]={current:init};return slots[i]},useEffect:()=>{},useMemo:f=>f(),navigator:{},Panel:'Panel',Button:'Button',Field:'Field',Icon:'Icon',Errors:'Errors',Modal:'Modal',ShortcutSettings:'ShortcutSettings',downloadBackup:d=>calls.backup.push(d),parseBackup:text=>{if(text==='invalid')throw Error('Invalid backup');return incoming},mergeData:()=>({added:1,skipped:0})}
 vm.runInNewContext(js.outputText,ctx)
 const render=()=>{cursor=0;return ctx.exports.Settings({data,onPreferences:p=>calls.save.push(p),onImport:p=>calls.merge.push(p),notify:m=>calls.notify.push(m)})}
 const flatten=node=>Array.isArray(node)?node.flatMap(flatten):node&&typeof node==='object'&&node.props?[node,...flatten(node.props.children),...flatten(node.props.footer)]:[]
 const text=node=>Array.isArray(node)?node.map(text).join(''):node&&typeof node==='object'&&node.props?text(node.props.children):typeof node==='string'?node:''
 const find=(pred)=>{const n=flatten(render()).find(pred);assert.ok(n,'Missing UI control');return n}
 const click=label=>find(n=>['Button','button'].includes(n.type)&&text(n)===label).props.onClick()
 return {calls,data,incoming,find,click,text,render}
}
test('preferences are staged across category navigation and saved explicitly',()=>{const h=harness();h.find(n=>n.type==='input'&&n.props.value==='Original').props.onChange({target:{value:'Instructor'}});h.click('Viewport');h.find(n=>n.type==='select').props.onChange({target:{value:'wireframe'}});assert.equal(h.calls.save.length,0);h.click('General');assert.equal(h.find(n=>n.type==='input'&&n.props.value==='Instructor').props.value,'Instructor');h.click('Save preferences');assert.equal(h.calls.save[0].instructor,'Instructor');assert.equal(h.calls.save[0].viewStyle,'wireframe')})
test('discard restores saved preferences without saving',()=>{const h=harness();h.find(n=>n.type==='input'&&n.props.value==='Original').props.onChange({target:{value:'Changed'}});h.click('Discard changes');assert.equal(h.find(n=>n.type==='input'&&n.props.value==='Original').props.value,'Original');assert.equal(h.calls.save.length,0);assert.equal(h.find(n=>n.type==='Button'&&h.text(n)==='Save preferences').props.disabled,true)})
test('backup export retains saved data; import requires confirmation',async()=>{const h=harness();h.click('Backups');h.click('Download workspace backup');assert.equal(h.calls.backup[0],h.data);h.find(n=>n.type==='input'&&n.props.type==='file').props.onChange({target:{files:[{size:10,text:async()=>'{valid}'}],value:'file'}});await new Promise(resolve=>setImmediate(resolve));assert.equal(h.calls.merge.length,0);h.click('Merge records');assert.equal(h.calls.merge[0],h.incoming)})
test('invalid backup shows error and never merges',async()=>{const h=harness();h.click('Backups');h.find(n=>n.type==='input'&&n.props.type==='file').props.onChange({target:{files:[{size:10,text:async()=>'invalid'}],value:'file'}});await new Promise(resolve=>setImmediate(resolve));assert.ok(h.find(n=>n.type==='Errors'&&n.props.messages.includes('Invalid backup')));assert.equal(h.calls.merge.length,0)})
test('shortcuts and storage are accessible; navigation and CSS are scoped',()=>{const h=harness();h.click('Keyboard shortcuts');assert.ok(h.find(n=>n.type==='ShortcutSettings'));h.click('Local storage');assert.ok(h.find(n=>n.type==='Button'&&h.text(n)==='Request persistent storage'));assert.match(css,/\.mxr-settings-nav button\.selected\{background:#46647b/);assert.match(css,/\.mxr-settings-layout\{grid-template-columns:1fr/);assert.doesNotMatch(settings,/sys-settings-grid/)})
