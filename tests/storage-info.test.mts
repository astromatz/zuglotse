import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readStorageSince, STORAGE_SINCE_KEY } from '../lib/storage-info.ts'

const memory = () => {
  const data = new Map<string, string>()
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), data }
}

test('readStorageSince setzt das Datum beim ersten Aufruf und behält es danach', () => {
  const s = memory()
  const first = readStorageSince(s, new Date('2026-12-01T10:00:00Z'))
  assert.equal(first, '2026-12-01T10:00:00.000Z')
  assert.equal(readStorageSince(s, new Date('2026-12-13T10:00:00Z')), first)
})

test('readStorageSince ersetzt ungültige Werte und übersteht gesperrten Speicher', () => {
  const s = memory()
  s.data.set(STORAGE_SINCE_KEY, 'kaputt')
  assert.equal(readStorageSince(s, new Date('2026-12-13T10:00:00Z')), '2026-12-13T10:00:00.000Z')
  const locked = { getItem: () => { throw new Error('gesperrt') }, setItem: () => {} }
  assert.equal(readStorageSince(locked), null)
})
