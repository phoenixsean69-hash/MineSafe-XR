import type { Trainee, TrainingSession } from './types'

export type RosterFilter = 'all' | 'active' | 'inactive'
export function filterTrainees(trainees: readonly Trainee[], filter: RosterFilter, query: string): Trainee[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return trainees.filter(t => {
    const fields = [t.name, t.employeeNumber, t.department, t.role].join(' ').toLowerCase()
    return (filter === 'all' || t.active === (filter === 'active')) && terms.every(term => fields.includes(term))
  }).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}
export function rosterSelection(visible: readonly Trainee[], selectedId: string | null): Trainee | null {
  return visible.find(t => t.id === selectedId) ?? visible[0] ?? null
}
export function traineeHistory(sessions: readonly TrainingSession[]): Map<string, TrainingSession[]> {
  const history = new Map<string, TrainingSession[]>()
  for (const session of [...sessions].sort((a, b) => b.createdAt - a.createdAt)) {
    for (const id of new Set(session.participants.map(p => p.id))) {
      const records = history.get(id) ?? []
      records.push(session); history.set(id, records)
    }
  }
  return history
}
