import { compileMine } from '../mine/compiler'
import { snapshotMine, type MineProject } from '../mine/project'
import { sectionTrainingErrors } from '../mine/sectionTraining'
import { graphFromProject, makeScenario, newTraining, scenarioErrors, startTraining } from './model'
import { validateSession } from './validation'
import type { Scenario, Trainee, TrainingSession } from './types'

/** Compile and freeze the saved section and assignment before creating a real drill. */
export function prepareSectionTraining(project:MineProject,trainees:readonly Trainee[],now=Date.now()):TrainingSession {
  const layoutSnapshot=snapshotMine(project),config=layoutSnapshot.training
  if(!config)throw Error('Save a section training configuration first.')
  const active=trainees.filter(t=>t.active)
  const issues=sectionTrainingErrors(layoutSnapshot,config,active.map(t=>t.id))
  if(issues.length)throw Error(issues.join(' '))
  compileMine(layoutSnapshot)
  const graph=graphFromProject(layoutSnapshot),hazard=layoutSnapshot.hazards.find(h=>h.id===config.hazardId)!
  const scenario:Scenario={...makeScenario(hazard.kind,now),code:config.code,title:config.title,area:layoutSnapshot.name,
    brief:config.brief,objectives:config.objectives,instructorNotes:config.instructorNotes,status:'ready',version:layoutSnapshot.version,
    routeLossSeconds:config.routeLossSeconds,alternateSeconds:config.alternateSeconds,timeLimitSeconds:config.timeLimitSeconds,
    speed:config.speed,startingNode:config.startingNode,refugeNode:config.refugeNode,blockedEdges:[...config.blockedEdges],
    requiredActions:[...config.requiredActions],mistakePenalty:config.mistakePenalty,normalAirflow:config.normalAirflow,
    hazardAirflow:config.hazardAirflow,hazardVisibility:config.hazardVisibility}
  const errors=scenarioErrors(scenario,graph)
  if(errors.length)throw Error(errors.join(' '))
  const participants=config.participantIds.map(id=>{const t=active.find(t=>t.id===id)!;return {id:t.id,name:t.name,employeeNumber:t.employeeNumber,department:t.department}})
  const session:TrainingSession={...newTraining(scenario,participants,config.instructor.trim(),config.automatic,now),layoutSnapshot,customSection:true}
  const running=startTraining(session,now)
  if(running.status!=='running')throw Error('Unable to start the configured section drill.')
  return validateSession(running)
}
