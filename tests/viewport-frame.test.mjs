import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/components/viewportFrame.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } })
const { fitPerspectiveDistance } = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'))

const corners = (width, height, depth) => [-width / 2, width / 2].flatMap(x =>
  [-height / 2, height / 2].flatMap(y => [-depth / 2, depth / 2].map(z => [x, y, z])))

test('all eight bounding corners fit inside a padded perspective frustum', () => {
  for (const aspect of [0.25, 0.5, 0.75, 1, 1.33, 1.78, 2.5]) {
    for (const fov of [30, 47, 60]) {
      for (const box of [[17, 5, 14], [3, 2, 8], [25, 12, 20]]) {
        const pts = corners(...box)
        const d = fitPerspectiveDistance(pts, fov, aspect, 0.1)
        const tanY = Math.tan(fov * Math.PI / 360)
        assert.ok(Number.isFinite(d))
        for (const [x, y, z] of pts) {
          assert.ok(d - z > 0.1)
          assert.ok(Math.abs(x) / ((d - z) * tanY * aspect) <= 1 / 1.2 + 1e-10)
          assert.ok(Math.abs(y) / ((d - z) * tanY) <= 1 / 1.2 + 1e-10)
        }
      }
    }
  }
})

test('narrow viewport requires a greater distance; repeat framing is deterministic', () => {
  const pts = corners(17, 4, 12)
  const wide = fitPerspectiveDistance(pts, 47, 1.8, 0.1)
  const narrow = fitPerspectiveDistance(pts, 47, 0.5, 0.1)
  assert.ok(narrow > wide)
  assert.equal(narrow, fitPerspectiveDistance(pts, 47, 0.5, 0.1))
})
