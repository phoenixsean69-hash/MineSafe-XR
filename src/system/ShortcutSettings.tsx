import { shortcutRows, cameraTips } from '../components/world/shortcutReference'

const sceneRows = [['Move','G'],['Rotate','R'],['Scale','S'],['Undo','Ctrl + Z'],['Redo','Ctrl + Shift + Z'],['Cancel drag','Escape'],['Save section','Ctrl + S'],['Save section as','Ctrl + Shift + S']] as const
const mouseRows = Object.entries(cameraTips).map(([id,tip])=>[id[0].toUpperCase()+id.slice(1),tip])

export function ShortcutSettings(){return <>
  <section className="mxr-settings-block" aria-label="Viewport shortcuts">
    <h3 className="mxr-settings-block-title">Viewport shortcuts</h3>
    <div className="mxr-settings-block-body">
      <p className="sys-muted">Focus the 3D viewport or click the 2D plan before using its shortcuts. Key bindings are fixed.</p>
      <div className="mxr-shortcut-table-wrap" role="region" aria-label="Viewport shortcut table" tabIndex={0}>
        <table className="mxr-shortcut-table"><thead><tr><th scope="col">Action</th><th scope="col">Numeric keypad</th><th scope="col">Laptop alternative</th></tr></thead><tbody>{shortcutRows.map(([name,key,laptop])=><tr key={name}><th scope="row">{name}</th><td><kbd>{key}</kbd></td><td><kbd>{laptop}</kbd></td></tr>)}</tbody></table>
      </div>
    </div>
  </section>
  <section className="mxr-settings-block" aria-label="Scene editing shortcuts">
    <h3 className="mxr-settings-block-title">Scene editing (3D)</h3>
    <div className="mxr-settings-block-body">
      <table className="mxr-shortcut-table two-cols"><thead><tr><th scope="col">Action</th><th scope="col">Shortcut</th></tr></thead><tbody>{sceneRows.map(([name,key])=><tr key={name}><th scope="row">{name}</th><td><kbd>{key}</kbd></td></tr>)}</tbody></table>
      <p className="mxr-shortcut-note">G, R and S select transform tools in Edit Scene. Drag an axis handle to transform; available axes depend on the object.</p>
    </div>
  </section>
  <section className="mxr-settings-block" aria-label="Mouse navigation">
    <h3 className="mxr-settings-block-title">Mouse navigation (3D)</h3>
    <div className="mxr-settings-block-body">
      <table className="mxr-shortcut-table two-cols"><thead><tr><th scope="col">Action</th><th scope="col">Input</th></tr></thead><tbody>{mouseRows.map(([name,key])=><tr key={name}><th scope="row">{name}</th><td>{key}</td></tr>)}</tbody></table>
      <p className="mxr-shortcut-note">The 2D plan supports cursor-centred wheel or trackpad zoom, framing, undo and redo. Its Pan tool uses left drag. Ordinary number-row keys remain available for trainee movement. Browser-reserved shortcuts may vary.</p>
    </div>
  </section>
</>}
