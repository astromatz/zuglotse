/**
 * Gemeinsamer KI-Schlüssel mit Zuglotse Coach: localStorage „zuglotse_ai_v1“ unter derselben Adresse astromatz.github.io.
 * Der Coach kennt mehr Anbieter als Zuglotse (Claude). Den Schlüssel eines Anbieters, den Zuglotse nicht kennt, übernimmt
 * Zuglotse deshalb nicht. Bis 17.12.2026 galt jeder Anbieter außer „openai“ als Gemini, ein Claude-Schlüssel wäre an Google gegangen.
 * known: die Anbieter, die Zuglotse kennt (Object.keys(PROVIDER_LABEL)). Kommt Claude dazu, gilt das hier ohne Änderung.
 * Ohne Anbieterangabe gilt Gemini (ältestes Format).
 */
export function readSharedKey<P extends string>(raw: unknown, known: readonly P[]): { provider: P; apiKey: string; model: string } | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as { provider?: unknown; apiKey?: unknown; model?: unknown }
  const provider = (o.provider ? o.provider : 'gemini') as P
  if (!known.includes(provider)) return null
  return { provider, apiKey: typeof o.apiKey === 'string' ? o.apiKey : '', model: typeof o.model === 'string' ? o.model : '' }
}

/** Gehört der Eintrag einem Anbieter, den Zuglotse nicht kennt? Dann darf Zuglotse ihn auch nicht löschen,
 *  sonst verschwindet z. B. der Claude-Schlüssel des Coachs, sobald man in Zuglotse die Einstellungen ohne Schlüssel speichert. */
export function foreignSharedKey(raw: unknown, known: readonly string[]): boolean {
  return !!raw && typeof raw === 'object' && readSharedKey(raw, known) === null
}

/** Liest den Eintrag; ein kaputter Eintrag gilt als leer, statt die Einstellungen scheitern zu lassen. */
export function parseSharedKey(text: string | null): unknown {
  try { return JSON.parse(text ?? 'null') } catch { return null }
}
