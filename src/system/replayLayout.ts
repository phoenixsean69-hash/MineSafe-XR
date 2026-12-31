import { baselineMine } from '../mine/baseline'
import { compileMine, type CompiledMine } from '../mine/compiler'
import { NODES, EDGES, type TrainingSession } from './types'

export type ReplayLayout = { mine:CompiledMine; reconstructed:boolean }

/** The current live drill engine uses the shared training graph only.
 * Reject mismatched snapshots rather than applying that graph to custom geometry.
 */
export function resolveReplayLayout(session: Pick<TrainingSession,'layoutSnapshot'|'customSection'>): ReplayLayout {
  if(session.customSection===true && !session.layoutSnapshot?.training)throw Error('Custom drill layout snapshot is missing.')
  const reconstructed=session.layoutSnapshot===undefined
  const mine=compileMine(reconstructed?baselineMine():session.layoutSnapshot)
  if(session.customSection===true)return {mine,reconstructed:false}
  if(mine.project.waypoints.length!==NODES.length || mine.project.connections.length!==EDGES.length ||
     !NODES.every(n=>mine.project.waypoints.some(p=>p.id===n.id&&p.position.every((v,i)=>Math.abs(v-n.position[i])<1e-6))) ||
     !EDGES.every(e=>mine.project.connections.some(p=>p.id===e.id&&p.from===e.from&&p.to===e.to&&p.route===e.route))) {
    throw new Error('This layout does not match the recorded training graph. Custom-section replay requires the dynamic drill engine.')
  }
  return {mine,reconstructed}
}
