// A section preview is not a training session. Never replace a live session's geometry.
export function canInspectSections(session:{status:string;earlierRecord:unknown}|null):boolean {
  return session===null || session.status==='complete' || session.earlierRecord!=null
}
