// Ausführen mit: npm test  (Node ≥ 22, nutzt --experimental-strip-types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeOpeningPrinciples } from '../lib/opening-principles.ts'

const PRINCIPLES = ['center', 'development', 'kingSafety', 'harmony'] as const

test('Startstellung: beide Seiten sind „Noch offen“, unabhängig vom Zugrecht', () => {
  for (const turn of ['w', 'b']) {
    const result = analyzeOpeningPrinciples(`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR ${turn} KQkq - 0 1`)
    for (const report of [result.whitePrinciples, result.blackPrinciples]) {
      assert.equal(report.notStarted, true)
      for (const key of PRINCIPLES) {
        assert.equal(report[key].status, 'open')
        assert.equal(report[key].badge, 'Noch offen')
      }
    }
  }
})

test('Nach 1. e4 wird Weiß bewertet, Schwarz ist noch offen', () => {
  const result = analyzeOpeningPrinciples('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1')
  assert.equal(result.whitePrinciples.notStarted, false)
  assert.equal(result.whitePrinciples.center.badge, 'Solide ✅')
  assert.ok(result.whitePrinciples.overallScore > 0)
  assert.equal(result.blackPrinciples.notStarted, true)
})

test('Hat der Gegner schon mehrere Figuren bewegt, wird auch die Ausgangsaufstellung bewertet', () => {
  const result = analyzeOpeningPrinciples('rnbqkbnr/pppppppp/8/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 1')
  assert.equal(result.blackPrinciples.notStarted, false)
  assert.equal(result.blackPrinciples.center.status, 'alert')
})

test('Fehlt eine Figur, gilt das nicht als Ausgangsaufstellung', () => {
  const result = analyzeOpeningPrinciples('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1')
  assert.equal(result.whitePrinciples.notStarted, false)
})
