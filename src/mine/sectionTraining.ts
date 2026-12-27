import { reachableWaypoints, validateSectionTraining, type MineProject, type SectionTraining } from './project'
import { mineFootprints, pointOnJoinedFloor, routeOnJoinedFloors } from './compiler'

export function newSectionTraining(p:MineProject):SectionTraining {
  return {code:'',title:p.name,brief:'',objectives:'',instructorNotes:'',hazardId:'',routeLossSeconds:30,alternateSeconds:60,timeLimitSeconds:300,normalAirflow:2,hazardAirflow:1,hazardVisibility:40,speed:1.5,startingNode:'',refugeNode:'',blockedEdges:[],requiredActions:['acknowledge','report','reject','refuge'],mistakePenalty:10,instructor:'',participantIds:[],automatic:false}
}
export function sectionTrainingErrors(p:MineProject,c:SectionTraining,activeIds:readonly string[]):string[] {
  try {validateSectionTraining(c)}catch(e){return [e instanceof Error?e.message:String(e)]}
  const errors:string[]=[]
  if(!c.code.trim()||!c.title.trim()||!c.brief.trim()||!c.objectives.trim())errors.push('Complete the scenario code, title, brief and learning objectives.')
  const hazard=p.hazards.find(h=>h.id===c.hazardId)
  if(!hazard)errors.push('Select an existing hazard placement.')
  if(c.alternateSeconds<c.routeLossSeconds||c.timeLimitSeconds<c.alternateSeconds)errors.push('Event order must be withdrawal, alternate route, then time limit.')
  const start=p.waypoints.find(n=>n.id===c.startingNode),end=p.waypoints.find(n=>n.id===c.refugeNode)
  if(!start||!end||start.id===end.id)errors.push('Choose distinct existing starting and refuge waypoints.')
  if(!p.equipment.some(e=>e.kind==='refuge'))errors.push('Place a refuge chamber and verify the destination waypoint matches it.')
  if(!c.blockedEdges.length||c.blockedEdges.some(id=>!p.connections.some(e=>e.id===id&&e.route==='primary')))errors.push('Choose at least one existing primary route connection to withdraw.')
  if(!p.tunnels.length)errors.push('Create tunnel geometry.')
  else {
    try {
      const floors=mineFootprints(p),xy=(v:[number,number,number]):[number,number]=>[v[0],v[2]]
      if(p.waypoints.some(n=>!pointOnJoinedFloor(floors,xy(n.position))))errors.push('One or more waypoints lie outside the tunnel floor.')
      if(hazard&&!pointOnJoinedFloor(floors,xy(hazard.position)))errors.push('The selected hazard lies outside the tunnel floor.')
      if(p.connections.some(e=>{const a=p.waypoints.find(n=>n.id===e.from),b=p.waypoints.find(n=>n.id===e.to);return !a||!b||!routeOnJoinedFloors(floors,xy(a.position),xy(b.position))}))errors.push('One or more route connections leave the tunnel floor.')
      if(start&&end&&!reachableWaypoints(p,start.id,c.blockedEdges).has(end.id))errors.push('No connected route to the refuge remains after withdrawal.')
    }catch(e){errors.push(e instanceof Error?e.message:'Unable to validate geometry.')}
  }
  if(!c.instructor.trim())errors.push('Enter an instructor name.')
  if(!c.participantIds.length||c.participantIds.some(id=>!activeIds.includes(id)))errors.push('Choose active trainee records for the assignment.')
  return errors
}
