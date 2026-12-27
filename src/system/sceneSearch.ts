// All terms must match the object name or its group; no fake entries.
export function sceneMatches(query:string,...values:string[]):boolean {
  const haystack=values.join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every(term=>haystack.includes(term))
}
