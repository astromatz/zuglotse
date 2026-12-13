/**
 * Sicherung aller lokalen Zuglotse-Daten (API-Schlüssel, Einstellungen, Verlauf, Brett) als Datei.
 * iOS kann den Speicher einer Home-Screen-App vollständig löschen; die Datei liegt außerhalb davon.
 */
// Wie STORAGE_SINCE_KEY in lib/storage-info.ts; hier wiederholt, damit die Tests ohne Pfad-Alias laufen.
// Das Speicherdatum wird nicht gesichert: Es soll zeigen, seit wann der Speicher auf diesem Gerät besteht.
const STORAGE_SINCE_KEY = 'zuglotse_storage_since_v1'

export const BACKUP_APP = 'zuglotse'
export const BACKUP_VERSION = 1

type ReadStorage = Pick<Storage, 'length' | 'key' | 'getItem'>
type WriteStorage = Pick<Storage, 'setItem'>

/** Gehört dieser localStorage-Eintrag zu Zuglotse und soll gesichert werden? */
export function isBackupKey(key: string): boolean {
  return (key.startsWith('zuglotse_') || key === 'chess_history') && key !== STORAGE_SINCE_KEY
}

export function createBackup(storage: ReadStorage, now: Date = new Date()): string {
  const data: Record<string, string> = {}
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key || !isBackupKey(key)) continue
    const value = storage.getItem(key)
    if (value !== null) data[key] = value
  }
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, created: now.toISOString(), data }, null, 2)
}

/** Schreibt eine Sicherung zurück. Gibt die Zahl der Einträge zurück, wirft bei ungültiger Datei. */
export function applyBackup(storage: WriteStorage, text: string): number {
  let parsed: any
  try { parsed = JSON.parse(text) } catch { throw new Error('Die Datei ist keine Zuglotse-Sicherung.') }
  if (parsed?.app !== BACKUP_APP || typeof parsed?.data !== 'object' || parsed.data === null)
    throw new Error('Die Datei ist keine Zuglotse-Sicherung.')
  if (parsed.version !== BACKUP_VERSION) throw new Error('Diese Sicherung stammt aus einer anderen Zuglotse-Version.')
  const entries = Object.entries(parsed.data).filter(([k, v]) => isBackupKey(k) && typeof v === 'string') as [string, string][]
  if (entries.length === 0) throw new Error('Die Sicherung enthält keine Daten.')
  for (const [k, v] of entries) storage.setItem(k, v)
  return entries.length
}

export function backupFileName(now: Date = new Date()): string {
  return `zuglotse-sicherung-${now.toISOString().slice(0, 10)}.json`
}

/** Gibt die Sicherung über das Teilen-Menü (iOS: „In Dateien sichern“) oder als Download aus. */
export async function shareBackup(text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const name = backupFileName()
  const file = new File([text], name, { type: 'application/json' })
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Zuglotse-Sicherung' }); return 'shared' }
    catch (error) { if ((error as Error)?.name === 'AbortError') return 'cancelled'; console.error('Teilen fehlgeschlagen:', error) }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
