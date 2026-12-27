import type { CompiledMine } from './compiler'
import { validateEditorProject } from './editor'
import type { MineProject } from './project'
import type { MineLibrary } from './mineLibrary'

// Preserve immutable geometry references on non-geometric revisions.
export function reuseSectionGeometry(previous:CompiledMine,next:CompiledMine):CompiledMine {
  const same=JSON.stringify(previous.project.tunnels)===JSON.stringify(next.project.tunnels)&&JSON.stringify(previous.project.levels)===JSON.stringify(next.project.levels)&&JSON.stringify(previous.joined.walls)===JSON.stringify(next.joined.walls)
  if(!same)return next
  return {...next,project:{...next.project,tunnels:previous.project.tunnels,levels:previous.project.levels},tunnels:previous.tunnels,joined:previous.joined,grid:JSON.stringify(previous.grid)===JSON.stringify(next.grid)?previous.grid:next.grid}
}
export function namedSectionCopy(library:MineLibrary,project:MineProject,id:string,name:string):MineProject {
  const title=name.trim()
  if(!title||title.length>180)throw Error('Enter a section name of 1-180 characters.')
  if(!id||id===project.id||library.projects.some(p=>p.id===id))throw Error('Section ID already exists.')
  return validateEditorProject({...project,id,name:title,version:1})
}
export function sectionSaveCommand(e:Pick<KeyboardEvent,'code'|'ctrlKey'|'metaKey'|'altKey'|'shiftKey'>):'save'|'saveAs'|null {
  return e.code==='KeyS'&&(e.ctrlKey||e.metaKey)&&!e.altKey?(e.shiftKey?'saveAs':'save'):null
}
/* M11 wall waypoints and infrastructure */
