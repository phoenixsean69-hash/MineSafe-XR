import type { MineProject } from '../mine/project'
import type { CompiledMine } from '../mine/compiler'
import type { SceneTreeItem } from './SetupSceneTree'
import { RecordSection } from './ui'

export const sectionTabs: readonly (readonly [string,string,string])[] = [
  ['geometry','precision_manufacturing','Geometry'], ['equipment','air','Equipment'],
  ['routes','route','Navigation'], ['safety','health_and_safety','Safety'],
]

type Props={project?:MineProject;compiled:CompiledMine|null;selected:SceneTreeItem|null;tab:string;error:string}
export function SectionProperties({project,compiled,selected,tab,error}:Props){
  if(!project)return <div className="sys-inspector-body"><p className="sys-muted">{error || 'Select a saved section.'}</p></div>
  const units=project.units==='m'?'m':'scene units'
  const tunnel=project.tunnels.find(t=>'tunnel:'+t.id===selected?.id)
  return <div className="section-inspection-properties">
    <RecordSection title="Section information"><dl className="sys-key-values"><div><dt>Name</dt><dd>{project.name}</dd></div><div><dt>Version</dt><dd>{project.version}</dd></div><div><dt>Units</dt><dd>{units}</dd></div><div><dt>Mode</dt><dd>Inspection only</dd></div></dl></RecordSection>
    {tab==='geometry' && <>
      <RecordSection title="Geometry"><dl className="sys-key-values"><div><dt>Tunnels</dt><dd>{project.tunnels.length}</dd></div><div><dt>Shafts</dt><dd>{project.shafts.length}</dd></div><div><dt>Levels</dt><dd>{project.levels.length}</dd></div><div><dt>Preview</dt><dd>{compiled?'Available':'Unavailable'}</dd></div></dl>{error&&<p className="sys-muted">{error}</p>}</RecordSection>
      {selected && <RecordSection title="Selected object"><dl className="sys-key-values"><div><dt>Name</dt><dd>{selected.name}</dd></div>{tunnel&&<><div><dt>Width</dt><dd>{tunnel.width.toFixed(2)} {units}</dd></div><div><dt>Height</dt><dd>{tunnel.height.toFixed(2)} {units}</dd></div><div><dt>Profile</dt><dd>{tunnel.profile}</dd></div></>}<div><dt>Centre X / Y / Z</dt><dd>{selected.center.map(n=>n.toFixed(2)).join(' / ')}</dd></div></dl></RecordSection>}
    </>}
    {tab==='equipment' && <RecordSection title="Infrastructure"><dl className="sys-key-values"><div><dt>Equipment</dt><dd>{project.equipment.filter(e=>e.kind!=='lamp').length}</dd></div><div><dt>Lighting</dt><dd>{project.equipment.filter(e=>e.kind==='lamp').length}</dd></div></dl>{project.equipment.length?<div className="section-object-list">{project.equipment.map(e=><div key={e.id}>{e.name}</div>)}</div>:<p className="sys-muted">No equipment placed.</p>}</RecordSection>}
    {tab==='routes' && <RecordSection title="Navigation"><dl className="sys-key-values"><div><dt>Waypoints</dt><dd>{project.waypoints.length}</dd></div><div><dt>Connections</dt><dd>{project.connections.length}</dd></div></dl><p className="sys-muted">Routes are for inspection only. Trainee navigation is not yet available for custom sections.</p></RecordSection>}
    {tab==='safety' && <RecordSection title="Safety configuration"><dl className="sys-key-values"><div><dt>Hazard placements</dt><dd>{project.hazards.length}</dd></div><div><dt>Refuge equipment</dt><dd>{project.equipment.filter(e=>e.kind==='refuge').length}</dd></div></dl><p className="sys-muted">No active simulation. Airflow, risk and assessment results are not calculated for this section.</p></RecordSection>}
  </div>
}
