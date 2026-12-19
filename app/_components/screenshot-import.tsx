'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Loader2, ScanLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { squareMapToFen } from '@/lib/chess-utils'
import { START_FEN } from '@/hooks/useChessBoard'
import { findPositionIssues } from '@/lib/position-issues'
import { locateBoard, scanBoard, squareAt, toSquares, type Orientation, type Scan } from '@/lib/screenshot'
import { PieceIcon } from '@/components/chess/PieceIcon'
import { pieces, names } from './piece-palette'

interface Props {
  onStart: () => void
  onImport: (squares: ReturnType<typeof toSquares>, orientation: Orientation, turn: 'w' | 'b', start: boolean) => void
}

async function readScreenshot(file: File) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  try {
    if (!ctx) throw new Error()
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  } finally {
    bitmap.close()
  }
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const crop = locateBoard(image)
  if (!crop) return null
  const scan = scanBoard(image, crop)
  if (!scan.cells.some(c => c.piece)) return null
  // Only keep the board in memory for comparison, never the surrounding UI.
  const { x, y, size } = crop
  canvas.width = canvas.height = size
  ctx.putImageData(image, -x, -y)
  return { ...scan, original: canvas.toDataURL('image/png') }
}

export function ScreenshotImport({ onStart, onImport }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [scan, setScan] = useState<(Scan & { original: string }) | null>(null)
  const [error, setError] = useState('')
  const [original, setOriginal] = useState(false)
  const [turn, setTurn] = useState<'w' | 'b'>('w')
  const [selected, setSelected] = useState<number | null>(null)

  function choose(next: File | null) {
    if (next) onStart()
    setFile(next)
    setScan(null)
    setError('')
    setOriginal(false)
    setSelected(null)
  }

  useEffect(() => {
    function paste(event: ClipboardEvent) {
      if (document.querySelector('[role="dialog"]')) return
      const image = event.clipboardData?.files[0]
      if (image?.type.startsWith('image/')) {
        event.preventDefault()
        choose(image)
      }
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  })

  useEffect(() => {
    if (!file) return
    let cancelled = false
    readScreenshot(file).then(result => {
      if (cancelled) return
      if (!result) {
        setError('Kein vollständiges Brett erkannt. Schneide das Bild auf alle 64 Felder zu und vermeide überdeckte Reihen.')
        return
      }
      const squares = toSquares(result.cells, result.orientation)
      const inCheck = findPositionIssues(squares, 'w').some(i => i.fix.kind === 'turn')
      setTurn(inCheck ? 'b' : 'w')
      setScan(result)
    }).catch(() => {
      if (!cancelled) setError('Das Bild konnte nicht geöffnet werden. Versuche eine PNG- oder JPEG-Datei.')
    })
    return () => { cancelled = true }
  }, [file])

  function edit(piece: string | null) {
    if (!scan) return
    const cells = scan.cells.map((cell, i) => i === selected ? { piece, uncertain: false } : cell)
    setScan({ ...scan, cells })
    setSelected(null)
  }

  const squares = scan ? toSquares(scan.cells, scan.orientation) : {}
  const start = squareMapToFen(squares, turn, 'KQkq', '-') === START_FEN
  const uncertain = scan?.cells.flatMap((c, i) => c.uncertain ? [squareAt(i, scan.orientation)] : [])
  return <>
    <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="hidden"
      ref={input} aria-label="Screenshot auswählen" onChange={event => {
        const image = event.target.files?.[0]
        if (image) choose(image)
        event.target.value = ''
      }} />
    <button className="zl-panel p-4 sm:p-6 text-left group hover:shadow-md transition-shadow flex-1"
      onClick={() => input.current?.click()}>
      <h2 className="text-lg font-display font-bold tracking-tight flex items-center gap-2">
        <ScanLine className="size-5 text-primary" />
        Screenshot einlesen
        <ArrowUpRight className="size-5 ml-auto text-muted-foreground group-hover:text-primary" />
      </h2>
      <p className="text-sm text-muted-foreground leading-relaxed mt-2">
        Digitales Brett auswählen oder einfügen. Das Bild bleibt auf deinem Gerät, ganz ohne KI.
      </p>
    </button>
    <Dialog open={!!file} onOpenChange={open => { if (!open) choose(null) }}>
      <DialogContent className="zuglotse-sheet">
        <DialogHeader className="text-left pr-8">
          <DialogTitle className="text-xl font-display">Screenshot prüfen</DialogTitle>
          <DialogDescription>
            {scan ? 'Tippe zum Korrigieren auf ein Feld. Prüfe auch die Ausrichtung und das Zugrecht.' : 'Lokale Bilderkennung ohne KI'}
          </DialogDescription>
        </DialogHeader>
        {error ? <>
          <p role="alert" className="text-sm">{error}</p>
          <Button onClick={() => input.current?.click()}>Anderes Bild wählen</Button>
        </> : !scan ? <p role="status" className="flex items-center gap-2">
          <Loader2 className="animate-spin size-5" /> Brett wird gesucht …
        </p> : <>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-sm">
              <strong>{scan.cells.filter(c => c.piece).length} Figuren</strong>
              <Button variant="secondary" size="sm" aria-pressed={original}
                onClick={() => { setSelected(null); setOriginal(!original) }}>
                {original ? 'Erkennung zeigen' : 'Original zeigen'}
              </Button>
            </div>
            <div className="mx-auto w-full max-w-[clamp(240px,42dvh,380px)] aspect-square overflow-hidden rounded-xl"
              style={{ containerType: 'inline-size' }}>
              {original ? <img src={scan.original} alt="Brett im Screenshot" className="w-full" /> :
                <div className="grid grid-cols-8 grid-rows-8 h-full">
                  {scan.cells.map(({ piece, uncertain }, i) => {
                    const square = squareAt(i, scan.orientation)
                    const label = piece ? (piece[0] === 'w' ? 'Weiß ' : 'Schwarz ') + names[piece[1]] : 'leer'
                    return <button key={i} aria-label={square + ' ' + label + (uncertain ? ', bitte prüfen' : '')}
                      aria-pressed={selected === i} onClick={() => setSelected(selected === i ? null : i)}
                      className="relative grid place-items-center text-[#10231b] focus-visible:z-10"
                      style={{
                        background: (i + Math.floor(i / 8)) % 2 ? '#85ae95' : '#ecf1e4',
                        boxShadow: selected === i ? 'inset 0 0 0 3px #1862d4' : uncertain ? 'inset 0 0 0 3px #db7300' : '',
                      }}>
                      {piece && <PieceIcon id={piece} className="size-full" />}
                      {i % 8 === 0 && <span className="absolute left-px top-0 text-[2.4cqw]">{square[1]}</span>}
                      {i >= 56 && <span className="absolute right-px bottom-0 text-[2.4cqw]">{square[0]}</span>}
                    </button>
                  })}
                </div>}
            </div>
            {!!uncertain?.length && <p className="text-xs font-medium">Orange markiert · Bitte prüfen: {uncertain.join(', ')}</p>}
          </div>
          {selected !== null ? <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <strong>{squareAt(selected, scan.orientation)} ändern</strong>
              <Button size="sm" variant="secondary" onClick={() => edit(null)}>Feld leeren</Button>
            </div>
            <div className="grid grid-cols-6 gap-1">
              {['w', 'b'].flatMap(color => pieces.map(type => color + type)).map(id =>
                <button key={id} className="zl-piece bg-muted" onClick={() => edit(id)}
                  aria-label={(id[0] === 'w' ? 'Weiß ' : 'Schwarz ') + names[id[1]]}><PieceIcon id={id} /></button>)}
            </div>
            <Button className="w-full mt-2" variant="ghost" onClick={() => setSelected(null)}>Abbrechen</Button>
          </div> : <>
            <div className="space-y-2">
              {(['Unten im Bild', 'Am Zug'] as const).map((label, i) =>
                <div key={label} role="group" aria-label={label} className="flex items-center gap-2 text-sm">
                  <span className="flex-1">{label}</span>
                  {(['white', 'black'] as const).map(side => {
                    const color = side === 'white' ? 'w' : 'b'
                    const active = i === 0 ? scan.orientation === side : turn === color
                    return <Button key={side} aria-pressed={active} variant={active ? 'default' : 'secondary'}
                      className="w-[30%] px-1" onClick={() => i === 0 ? setScan({ ...scan, orientation: side }) : setTurn(color)}>
                      {side === 'white' ? 'Weiß' : 'Schwarz'}
                    </Button>
                  })}
                </div>)}
              <p className="text-xs text-muted-foreground">{start ? 'Startaufstellung mit Rochaderechten.' : 'Rochade und En passant sind zunächst aus.'} Bei Bedarf unter „Details“ einstellen.</p>
            </div>
            <div className="zl-sheet-footer">
              <Button className="zl-primary w-full" onClick={() => onImport(squares, scan.orientation, turn, start)}>
                Stellung übernehmen
              </Button>
            </div>
          </>}
        </>}
      </DialogContent>
    </Dialog>
  </>
}
