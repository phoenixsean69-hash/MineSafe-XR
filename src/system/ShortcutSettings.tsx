import { Panel } from './ui'
import { shortcutRows, cameraTips } from '../components/world/shortcutReference'
export function ShortcutSettings(){return <Panel title="Viewport shortcuts">
  <p className="sys-muted">Blender-style navigation. Hover or focus the 3D viewport. Click the 2D plan before using its shortcuts. Key bindings are fixed in this version.</p>
  <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:12,textAlign:'left'}}><thead><tr><th>Action</th><th>Numeric keypad</th><th>Laptop alternative</th></tr></thead><tbody>{shortcutRows.map(([name,key,laptop])=><tr key={name} style={{borderTop:'1px solid #485159'}}><td style={{padding:'8px 4px'}}>{name}</td><td style={{padding:'8px 4px'}}>{key}</td><td style={{padding:'8px 4px'}}>{laptop}</td></tr>)}</tbody></table></div>
  <h3>Scene editing (3D)</h3><dl className="sys-key-values">{[['Move','G'],['Rotate','R'],['Scale','S'],['Undo','Ctrl + Z'],['Redo','Ctrl + Shift + Z'],['Cancel drag','Escape'],['Save section','Ctrl + S'],['Save section as','Ctrl + Shift + S']].map(([name,key])=><div key={name}><dt>{name}</dt><dd>{key}</dd></div>)}</dl><p className="sys-muted">G, R and S select transform tools in Edit Scene. Drag an axis handle to transform. The available axes depend on the object.</p>
  <h3>Mouse navigation (3D)</h3><dl className="sys-key-values">{Object.entries(cameraTips).map(([id,tip])=><div key={id}><dt>{id[0].toUpperCase()+id.slice(1)}</dt><dd>{tip}</dd></div>)}</dl>
  <p className="sys-muted">The 2D plan supports cursor-centred zoom with the mouse wheel or two-finger trackpad scrolling, framing, undo and redo. Its Pan tool uses left drag. Ordinary number-row keys remain available for trainee movement. Browser-reserved shortcuts may vary.</p>
</Panel>}
// M07B stable transform release
