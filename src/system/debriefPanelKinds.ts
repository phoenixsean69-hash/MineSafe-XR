// Only analytical content belongs in the detached modal.
export const ANALYSIS_KINDS = ['events','response','movement','summary'] as const
export type AnalysisKind = typeof ANALYSIS_KINDS[number]
export function isAnalysisKind(value:unknown):value is AnalysisKind {
  return ANALYSIS_KINDS.some(kind=>kind===value)
}
export function restoreAnalysisKind(value:unknown,fallback:AnalysisKind):AnalysisKind {
  return isAnalysisKind(value)?value:fallback
}
