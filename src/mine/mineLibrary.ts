import { validateEditorProject } from './editor'
import type { MineProject } from './project'

export const MINE_LIBRARY_KEY = 'minesafe.mine-library.v1'
export type MineLibrary = { schemaVersion: 1; activeId: string | null; projects: MineProject[] }
export type LibrarySnapshot = { data: MineLibrary; raw: string | null; error: string | null }
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
const empty = (): MineLibrary => ({schemaVersion:1, activeId:null, projects:[]})
const message = (e:unknown) => e instanceof Error ? e.message : String(e)
export function parseLibrary(raw:string|null):MineLibrary {
  if(raw===null)return empty()
  if(raw.length>4_000_000)throw Error('Mine library exceeds its size limit.')
  const value=JSON.parse(raw)
  if(!value||value.schemaVersion!==1||!Array.isArray(value.projects)||value.projects.length>200)throw Error('Invalid mine library.')
  const projects:MineProject[]=value.projects.map(validateEditorProject)
  const ids=new Set(projects.map(p=>p.id))
  if(ids.size!==projects.length || (value.activeId!==null && !ids.has(value.activeId)))throw Error('Invalid mine library references.')
  return {schemaVersion:1,activeId:value.activeId,projects}
}
export function loadMineLibrary(storage:StoragePort):LibrarySnapshot {
  try {const raw=storage.getItem(MINE_LIBRARY_KEY);return {data:parseLibrary(raw),raw,error:null}}
  catch(e){return {data:empty(),raw:null,error:'Cannot read saved mines: '+message(e)+'. Existing storage has not been modified.'}}
}
export function readLocalMines():LibrarySnapshot {
  try{return loadMineLibrary(window.localStorage)}catch(e){return {data:empty(),raw:null,error:'Local mine storage is unavailable: '+message(e)}}
}
export function saveMineLibrary(storage:StoragePort,previous:LibrarySnapshot,next:MineLibrary):LibrarySnapshot {
  if(previous.error)throw Error(previous.error)
  if(storage.getItem(MINE_LIBRARY_KEY)!==previous.raw)throw Error('Saved mines changed in another tab. Refresh before editing again.')
  const raw=JSON.stringify(next),data=parseLibrary(raw)
  storage.setItem(MINE_LIBRARY_KEY,raw)
  return {data,raw,error:null}
}
export function upsertMine(library:MineLibrary,project:MineProject):MineLibrary {
  const p=validateEditorProject(project)
  return {...library,activeId:p.id,projects:library.projects.some(x=>x.id===p.id)?library.projects.map(x=>x.id===p.id?p:x):[...library.projects,p]}
}
export function importedCopy(library:MineLibrary,project:MineProject,newId:string):MineProject {
  if(!library.projects.some(p=>p.id===project.id))return project
  if(library.projects.some(p=>p.id===newId))throw Error('Duplicate new mine ID.')
  return {...project,id:newId,name:(project.name.slice(0,170)+' (copy)'),version:1}
}
