import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyBackup, createBackup, isBackupKey } from '../lib/backup.ts'

const memory = (init: Record<string, string> = {}) => {
  const data = new Map(Object.entries(init))
  return {
    get length() { return data.size },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  }
}

test('Sicherung enthält Schlüssel, Verlauf und Einstellungen, aber keine fremden Einträge', () => {
  const s = memory({
    zuglotse_ai_v1: '{"apiKey":"AIza1"}', chess_history: '[]', zuglotse_preferences_v1: '{}',
    zuglotse_storage_since_v1: '2026-01-01T00:00:00Z', anderes_app_feld: 'x',
  })
  const backup = JSON.parse(createBackup(s))
  assert.deepEqual(Object.keys(backup.data).sort(), ['chess_history', 'zuglotse_ai_v1', 'zuglotse_preferences_v1'])
})

test('Wiederherstellen schreibt die Daten in einen leeren Speicher zurück', () => {
  const text = createBackup(memory({ zuglotse_ai_v1: '{"apiKey":"AIza1"}', chess_history: '[{"fen":"x"}]' }))
  const target = memory()
  assert.equal(applyBackup(target, text), 2)
  assert.equal(target.getItem('zuglotse_ai_v1'), '{"apiKey":"AIza1"}')
})

test('Fremde oder kaputte Dateien werden abgelehnt', () => {
  const target = memory()
  assert.throws(() => applyBackup(target, 'kein json'))
  assert.throws(() => applyBackup(target, '{"app":"anders","version":1,"data":{}}'))
  assert.throws(() => applyBackup(target, '{"app":"zuglotse","version":1,"data":{"fremd":"x"}}'))
  assert.equal(target.data.size, 0)
  assert.equal(isBackupKey('zuglotse_storage_since_v1'), false)
})
