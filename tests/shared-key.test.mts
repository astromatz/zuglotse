import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foreignSharedKey, parseSharedKey, readSharedKey } from '../lib/shared-key.ts'

const ZL = ['gemini', 'openai'] as const

test('Gemini und OpenAI werden wie bisher gelesen', () => {
  assert.deepEqual(readSharedKey({ provider: 'openai', apiKey: 'sk-1', model: 'gpt-4o-mini' }, ZL), { provider: 'openai', apiKey: 'sk-1', model: 'gpt-4o-mini' })
  assert.deepEqual(readSharedKey({ provider: 'gemini', apiKey: 'AIza1' }, ZL), { provider: 'gemini', apiKey: 'AIza1', model: '' })
})

test('ohne Anbieterangabe gilt Gemini (ältestes Format)', () => {
  assert.equal(readSharedKey({ apiKey: 'AIza-alt' }, ZL)?.provider, 'gemini')
})

test('Claude-Schlüssel aus Zuglotse Coach geht nicht als Gemini-Schlüssel an Google', () => {
  assert.equal(readSharedKey({ provider: 'anthropic', apiKey: 'sk-ant-1', model: '' }, ZL), null)
})

test('kennt Zuglotse Claude, wird der Schlüssel als Claude-Schlüssel gelesen', () => {
  assert.equal(readSharedKey({ provider: 'anthropic', apiKey: 'sk-ant-1' }, [...ZL, 'anthropic'])?.provider, 'anthropic')
})

test('leerer oder kaputter Eintrag', () => {
  assert.equal(readSharedKey(null, ZL), null)
  assert.equal(readSharedKey('x', ZL), null)
  assert.equal(readSharedKey({ provider: 'gemini', apiKey: 5 }, ZL)?.apiKey, '')
})

test('Speichern ohne Schlüssel löscht einen Claude-Eintrag des Coachs nicht, eigene und kaputte Einträge schon', () => {
  assert.equal(foreignSharedKey({ provider: 'anthropic', apiKey: 'sk-ant-1' }, ZL), true)
  assert.equal(foreignSharedKey({ provider: 'gemini', apiKey: 'AIza1' }, ZL), false)
  assert.equal(foreignSharedKey({ apiKey: 'AIza-alt' }, ZL), false)
  assert.equal(foreignSharedKey(parseSharedKey('{kaputt'), ZL), false)
  assert.equal(foreignSharedKey(parseSharedKey(null), ZL), false)
})
