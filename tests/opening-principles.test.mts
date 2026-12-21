// Ausführen mit: npm test  (Node ≥ 22, nutzt --experimental-strip-types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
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

/** Spielt Züge und liefert die Bewertung; Zugzähler wie auf dem Arbeitsbrett immer „0 1“. */
const after = (moves: string) => {
  const chess = new Chess()
  for (const move of moves.split(' ')) chess.move(move)
  return analyzeOpeningPrinciples(chess.fen().replace(/ \d+ \d+$/, ' 0 1'))
}

test('Gute erste Züge gelten im Zentrum nicht als „Schwach“', () => {
  for (const move of ['Nf3', 'Nc3', 'e3', 'd3', 'c3', 'g3', 'b3'])
    assert.equal(after(move).whitePrinciples.center.status, 'warning', move)
  for (const reply of ['e6', 'c6', 'd6', 'Nf6', 'Nc6', 'g6', 'b6'])
    assert.equal(after(`e4 ${reply}`).blackPrinciples.center.status, 'warning', reply)
  for (const line of ['e4 e6 d4', 'e4 c6 d4', 'd4 Nf6 c4 g6 Nc3 Bg7 e4', 'Nf3 Nf6 g3 g6 Bg2 Bg7 O-O O-O'])
    assert.equal(after(line).blackPrinciples.center.badge, 'Ausbaufähig ⚠️', line)
})

test('Wer das Zentrum länger vernachlässigt, bekommt weiter „Schwach“', () => {
  const none = after('a3 e5 h3 d5 a4 Nf6 h4 Nc6').whitePrinciples.center
  assert.equal(none.badge, 'Schwach ❌')
  assert.match(none.summary, /^Kein Einfluss/)
  const little = after('a3 e5 h3 d5 c3 Nf6 g4 Nc6').whitePrinciples.center
  assert.equal(little.badge, 'Schwach ❌')
  assert.match(little.summary, /^Wenig Einfluss/)
})

test('Zentralbauern werden unverändert bewertet', () => {
  assert.equal(after('e4').whitePrinciples.center.badge, 'Solide ✅')
  assert.equal(after('e4 a6 d4').whitePrinciples.center.badge, 'Hervorragend ✅')
  assert.equal(after('c4').whitePrinciples.center.badge, 'Umkämpft ⚠️')
})

test('Die Gesamtnote erscheint erst ab drei bewegten Figuren oder Bauern', () => {
  assert.equal(after('e4').whitePrinciples.showScore, false)
  assert.equal(after('e4').blackPrinciples.showScore, false)
  assert.equal(after('e4 e5 Nf3').whitePrinciples.showScore, false)
  assert.match(after('e4').whitePrinciples.lotseTip, /^Entwickle als Nächstes/)
  const italian = after('e4 e5 Nf3 Nc6 Bc4')
  assert.equal(italian.whitePrinciples.showScore, true)
  assert.equal(italian.blackPrinciples.showScore, false)
})
