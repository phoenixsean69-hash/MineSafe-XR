import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import ts from 'typescript';

// Load the actual TypeScript implementation, following the existing test convention.
function moduleUrl(relative, deps = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(relative, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  });
  let code = outputText;
  for (const [from, to] of Object.entries(deps)) {
    code = code.replaceAll(JSON.stringify(from), JSON.stringify(to)).replaceAll("'" + from + "'", JSON.stringify(to));
  }
  return 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}
const projectUrl = moduleUrl('../src/mine/project.ts');
const compilerUrl = moduleUrl('../src/mine/compiler.ts', { './project': projectUrl });
const editorUrl = moduleUrl('../src/mine/editor.ts', { './project': projectUrl, './compiler': compilerUrl });
const libraryUrl = moduleUrl('../src/mine/mineLibrary.ts', { './editor': editorUrl });
const { parseMineProject, reachableWaypoints } = await import(projectUrl);
const { compileMine } = await import(compilerUrl);
const { startHistory } = await import(editorUrl);
const { parseLibrary, loadMineLibrary, saveMineLibrary, upsertMine, importedCopy } = await import(libraryUrl);
const raw = readFileSync(new URL('../examples/essex-33-dense-v68.json', import.meta.url), 'utf8');

test('V68: real import, editor, compiler, reachability and library round trip', () => {
  const mine = parseMineProject(raw);
  assert.equal(mine.version, 68);
  assert.equal(mine.tunnels.length, 120);
  assert.equal(mine.waypoints.length, 310);
  assert.equal(mine.connections.length, 396);
  assert.equal(mine.equipment.length, 64);
  assert.equal(mine.hazards.length, 12);
  const history = startHistory(mine);
  assert.equal(history.present.tunnels.length, 120);
  console.log('M15A editor validation: PASS');
  const started = performance.now();
  const compiled = compileMine(history.present);
  const seconds = (performance.now() - started) / 1000;
  assert.equal(compiled.routes.length, 396);
  assert.equal(compiled.tunnels.length, 120);
  assert.ok(compiled.joined.floor.length > 0);
  assert.ok(compiled.joined.walls.length > 0);
  assert.ok(compiled.joined.footprints.length <= 1600);
  assert.equal(reachableWaypoints(mine, mine.waypoints[0].id).size, 310);
  console.log(`M15A compile: ${seconds.toFixed(2)} s; ${compiled.joined.footprints.length} footprints; ${compiled.joined.walls.length} walls; ${compiled.joined.floor.length / 9} floor triangles`);
  // Measure, rather than impose a hardware-dependent threshold in the permanent regression.
  if (process.env.MXR_M15A_PREFLIGHT === '1') {
    assert.ok(seconds <= 30, 'Dense compile exceeds the existing 30-second preflight budget');
  }
  const memory = new Map();
  const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  const empty = loadMineLibrary(storage);
  assert.equal(empty.error, null);
  const saved = saveMineLibrary(storage, empty, upsertMine(empty.data, mine));
  const reopened = loadMineLibrary(storage);
  assert.equal(reopened.error, null);
  assert.equal(reopened.data.activeId, mine.id);
  assert.deepEqual(reopened.data, saved.data);
  assert.deepEqual(parseLibrary(saved.raw).projects[0], mine);
  const copy = importedCopy(reopened.data, mine, 'm15a-copy-check');
  assert.equal(copy.id, 'm15a-copy-check');
  assert.equal(copy.version, 1);
  console.log('M15A local-storage round trip and duplicate import: PASS (in-memory Storage adapter)');
});
