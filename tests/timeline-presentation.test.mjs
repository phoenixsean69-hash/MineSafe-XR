import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source = readFileSync(new URL('../src/system/timelinePresentation.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } })
const { timelineTime, recordedPhase, phaseState, eventGlyph } = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'))
const event = (phase, kind, title, atMs = 0) => ({ phase, kind, title, atMs })
test('elapsed time has fixed hours, minutes and seconds without 60-minute rollover', () => {
  assert.equal(timelineTime(0), '00:00:00')
  assert.equal(timelineTime(2999), '00:00:02')
  assert.equal(timelineTime(3661000), '01:01:01')
  assert.equal(timelineTime(360000000), '100:00:00')
  assert.equal(timelineTime(-1), '00:00:00')
})
test('no session does not mark phases reached', () => {
  for (const phase of ['idle','alarm','blocked','reroute','complete']) assert.equal(phaseState(null, phase).reached, false)
})
test('ready is an initial state, not a fabricated log record', () => {
  const s = { phase: 'idle', events: [] }
  assert.equal(phaseState(s, 'idle').current, true)
  assert.equal(phaseState(s, 'idle').reached, true)
  assert.equal(recordedPhase(s, 'idle'), undefined)
})
test('phase inspection uses actual phase event, not later pause or movement record', () => {
  const alarm = event('alarm','phase','Underground fire introduced', 0)
  const s = { phase: 'alarm', events: [event('alarm','control','Drill paused',2000), alarm] }
  assert.equal(recordedPhase(s, 'alarm'), alarm)
  assert.equal(phaseState(s, 'blocked').reached, false)
})
test('early ending does not claim route loss or reroute occurred', () => {
  const end = event('complete','control','Exercise ended',8000)
  const s = { phase: 'complete', events: [event('alarm','phase','Hazard introduced'), end] }
  assert.equal(recordedPhase(s, 'complete'), end)
  assert.equal(phaseState(s, 'blocked').reached, false)
  assert.equal(phaseState(s, 'reroute').reached, false)
  assert.equal(phaseState(s, 'complete').current, true)
})
test('earlier incomplete record retains current phase without invented timestamp', () => {
  const s = { phase: 'complete', events: [] }
  assert.equal(phaseState(s, 'complete').current, true)
  assert.equal(recordedPhase(s, 'complete'), undefined)
})
test('all event types select appropriate custom glyphs', () => {
  for (const [phase,kind,title,want] of [
    ['alarm','phase','Fire introduced','alarm'], ['blocked','phase','Route A withdrawn','blocked'],
    ['reroute','phase','Alternate route introduced','reroute'], ['alarm','control','Drill paused','pause'],
    ['alarm','control','Drill resumed','resume'], ['complete','control','Exercise ended','stop'],
    ['alarm','control','Timed events enabled','control'], ['alarm','movement','Moving','movement'],
    ['alarm','decision','Raise the alarm','decision'], ['alarm','observation','Observation','observation']
  ]) assert.equal(eventGlyph(event(phase,kind,title)),want)
})
