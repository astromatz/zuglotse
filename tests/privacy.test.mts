import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

// Beim Öffnen darf keine IP-Adresse an Google gehen: Schriften kommen aus app/fonts.
const root = join(import.meta.dirname, '..')
const files = ['app', 'components', 'hooks', 'lib'].flatMap((dir) =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(tsx?|css)$/.test(f))
    .map((f) => join(dir, f)),
)

test('keine Schriften von Google Fonts', () => {
  const hits = files.filter((f) => /fonts\.(googleapis|gstatic)\.com\/|https:\/\/fonts\./.test(
    readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
  ))
  assert.deepEqual(hits, [])
})

test('alle eingebundenen Schriftdateien liegen im Repo', () => {
  const css = readFileSync(join(root, 'app/globals.css'), 'utf8')
  const urls = [...css.matchAll(/url\('(\.\/fonts\/[^']+)'\)/g)].map((m) => m[1])
  assert.equal(urls.length, 4)
  for (const u of urls) assert.ok(existsSync(join(root, 'app', u)), u)
})
