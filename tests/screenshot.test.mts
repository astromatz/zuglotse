import { test } from 'node:test'
import assert from 'node:assert/strict'
import { locateBoard, scanBoard, toSquares } from '../lib/screenshot.ts'
import { squareMapToFen } from '../lib/chess-utils.ts'

// Synthetic raster fixtures. Each character describes the half-width of one
// horizontal strip. No user images, external files or image library required.
const classic: Record<string, string> = {
  p: '3443357888877abcdeffff',
  n: '2345689abccddeddaaabbb',
  b: '233235678999866888ffff',
  q: '369cfhggfeedccbbbbaaaa',
  k: '243377bdfgggfeedbbbaaa',
  r: 'ccccbbb88888888899aacc',
}
const rounded: Record<string, string> = {
  r: '5abccccccccba99998876',
  n: '8aaaabccccccb99999987',
  b: '333346789bbccccba9864',
  q: '69aabfgdcba9887777764',
  k: '2556ceffffedca9877764',
  p: '467888766689aaa999864',
}

const green = '2r3k1/1q4pp/p3p3/1p6/3PnQ2/5p2/2P5/2R1K2R'
const wood = '2r2r2/p5p1/1p5p/3B2q1/6p1/4Qbk1/PPPK4/R4R2'
const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'

function diagram(fen: string, style: 'green' | 'wood' | 'dark', flipped = false) {
  const dark = style === 'dark'
  const board = [...fen.replaceAll('/', '').replace(/[1-8]/g, s => '.'.repeat(Number(s)))]
  if (flipped) board.reverse()
  const size = dark ? 708 : style === 'green' ? 567 : 603
  const x = dark ? 249 : style === 'green' ? 18 : 0
  const y = dark ? 226 : style === 'green' ? -1 : 5
  const width = size + 2 * x, height = dark ? 1024 : size + 10
  const data = new Uint8ClampedArray(width * height * 4)
  const palette = dark ? [0x24353d, 0x151f26] : style === 'green' ? [0xe8eddf, 0x6f997f] : [0xefcea4, 0xb86837]
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const fx = (px - x) * 8 / size, fy = (py - y) * 8 / size
      const col = Math.floor(fx), row = Math.floor(fy)
      let rgb = py < y - 10 && px > 470 && px < 945 && (py % 48 < 10) ? 0xeeeeee : 0x151e24
      if (col >= 0 && col < 8 && row >= 0 && row < 8) {
        const index = row * 8 + col
        const piece = board[index]
        rgb = palette[(row + col) % 2]
        if (style === 'green' && index === 27) rgb = 0xede6ac
        if (style === 'green' && index === 42) rgb = 0xa2b16f
        const u = fx - col, v = fy - row
        if (col === 0 && u < 0.13 && v < 0.16 && !dark) rgb = 0x5d665e
        if (piece !== '.') {
          const key = piece.toLowerCase(), white = key !== piece
          const shape = (dark ? rounded : classic)[key]
          const scale = dark ? key === 'p' ? 0.7 : 0.81 : style === 'green' ? 0.56 : 0.75
          const strip = Math.floor(((v - 0.5) / scale + 0.5) * shape.length)
          const half = parseInt(shape[strip], 20)
          const nose = key === 'n' && v > 0.35 && v < 0.56 ? -0.07 : key === 'n' ? 0.06 : 0
          const dx = Math.abs(u - 0.5 - nose) * 32 / scale
          if (dx <= half) {
            const border = dx > half - 1 || strip === 0 || strip === shape.length - 1
            // Empty space between the crown points must not determine queen color.
            const crown = key === 'q' && v < 0.5 && dx < half - 2
            rgb = crown ? (white ? 0x121c19 : 0xfdfdfb) : dark ? white ? 0xc3d7e3 : 0x526d7d : white && !border ? 0xfdfdfb : 0x121c19
          }
        }
      }
      const i = 4 * (py * width + px)
      const grain = style === 'wood' ? Math.round(6 * Math.sin(px / 4 + py / 73)) : 0
      data[i] = (rgb >> 16) + grain
      data[i + 1] = ((rgb >> 8) & 255) + grain
      data[i + 2] = (rgb & 255) + grain
      data[i + 3] = 255
    }
  }
  return { width, height, data }
}

for (const [style, fen, flipped] of [['green', green, true], ['wood', wood, false], ['dark', start, false]] as const) {
  test('Screenshot mit Rand, Stellung und Blickrichtung: ' + style, () => {
    const image = diagram(fen, style, flipped)
    const crop = locateBoard(image)
    assert.ok(crop)
    const { cells, orientation } = scanBoard(image, crop)
    assert.equal(orientation, flipped ? 'black' : 'white')
    assert.equal(squareMapToFen(toSquares(cells, orientation), 'w', '-', '-').split(' ')[0], fen)
    const other = toSquares(cells, flipped ? 'white' : 'black')
    assert.equal(other.a8, toSquares(cells, orientation).h1)
  })
}

test('Kein Import ohne erkennbares Raster oder mit verdeckter Grundreihe', () => {
  const image = diagram(wood, 'wood')
  image.data.fill(255, image.width * 4 * 527)
  assert.equal(locateBoard(image), null)
  image.data.fill(255)
  assert.equal(locateBoard(image), null)
})
