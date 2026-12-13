/**
 * Hilft, den lokalen Speicher (API-Schlüssel, Verlauf, Brett) möglichst dauerhaft zu halten,
 * und macht sichtbar, seit wann er besteht. Löscht iOS/Safari den Speicher, beginnt das Datum neu.
 */
export const STORAGE_SINCE_KEY = 'zuglotse_storage_since_v1'

export interface StorageInfo {
  /** Zeitpunkt (ISO), seit dem dieser Speicher besteht. */
  since: string | null
  /** true: Browser hält die Daten dauerhaft; false: kann sie bei Platzmangel/Inaktivität löschen; null: unbekannt. */
  persisted: boolean | null
}

/** Liest oder setzt den Anlagezeitpunkt dieses Speichers. */
export function readStorageSince(storage: Pick<Storage, 'getItem' | 'setItem'>, now: Date = new Date()): string | null {
  try {
    const existing = storage.getItem(STORAGE_SINCE_KEY)
    if (existing && !Number.isNaN(Date.parse(existing))) return existing
    const since = now.toISOString()
    storage.setItem(STORAGE_SINCE_KEY, since)
    return since
  } catch {
    return null
  }
}

/** Bittet den Browser, den Speicher dieser Seite nicht automatisch zu löschen. */
export async function requestPersistence(): Promise<boolean | null> {
  try {
    const sm = typeof navigator !== 'undefined' ? navigator.storage : undefined
    if (!sm?.persist) return null
    if (sm.persisted && (await sm.persisted())) return true
    return await sm.persist()
  } catch (error) {
    console.error('Dauerhafter Speicher konnte nicht angefragt werden:', error)
    return null
  }
}
