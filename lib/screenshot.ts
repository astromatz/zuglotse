/** Local recognition of axis-aligned 8×8 diagrams. No model, network or browser dependency. */
type Pixels = Pick<ImageData, 'width' | 'height' | 'data'>
export type Crop = { x: number; y: number; size: number }
export type Orientation = 'white' | 'black'
export type Cell = { piece: string | null; uncertain: boolean }
export type Scan = { crop: Crop; cells: Cell[]; orientation: Orientation }

function median(values: number[]) {
  values.sort((a, b) => a - b)
  return values[Math.floor(values.length / 2)]
}

function offset(image: Pixels, x: number, y: number) {
  return 4 * (Math.floor(y) * image.width + Math.floor(x))
}

// Project edges onto each axis. Cap the contribution of a single pixel so that
// long, faint grid lines (e.g. Duolingo) outweigh short high-contrast lettering.
function edges({ width, height, data }: Pixels) {
  const columns = new Float32Array(width), rows = new Float32Array(height)
  for (let y = 2; y < height - 1; y++) {
    for (let x = 2; x < width - 1; x++) {
      const i = (y * width + x) * 4 + 1
      columns[x] += Math.min(20, Math.abs(data[i + 4] - data[i - 8]))
      rows[y] += Math.min(20, Math.abs(data[i + width * 4] - data[i - width * 8]))
    }
  }
  return { columns, rows }
}

function bestOrigin(line: Float32Array, size: number) {
  const step = size / 8
  let start = 0, score = 0
  // Allow a slight trim on the outside of a screenshot.
  const margin = Math.floor(step * 0.06)
  for (let p = -margin; p <= line.length - size + margin; p++) {
    let sum = 0, peak = 0
    for (let n = 1; n <= 7; n++) {
      const v = line[p + Math.round(n * step)]
      peak = Math.max(peak, v)
      sum += v
    }
    sum -= peak
    if (sum > score) {
      score = sum
      start = p
    }
  }
  return { start, score: score / size }
}

function background(image: Pixels, crop: Crop, index: number) {
  const step = crop.size / 8
  const x = crop.x + index % 8 * step
  const y = crop.y + Math.floor(index / 8) * step
  const r = [], g = [], b = []
  for (const u of [0.09, 0.16, 0.84, 0.91]) {
    for (const v of [0.09, 0.16, 0.84, 0.91]) {
      const i = offset(image, x + u * step, y + v * step)
      r.push(image.data[i])
      g.push(image.data[i + 1])
      b.push(image.data[i + 2])
    }
  }
  return [median(r), median(g), median(b)]
}

function checkerScore(image: Pixels, crop: Crop) {
  const values = []
  const groups: number[][] = [[], []]
  for (let i = 0; i < 64; i++) {
    const [r, g, b] = background(image, crop, i)
    values.push((r + 2 * g + b) / 4)
    groups[(i + Math.floor(i / 8)) % 2].push(values[i])
  }
  const [light, dark] = groups.map(median)
  if (light - dark < 6) return 0
  const tolerance = (light - dark) * 0.4
  const rows = new Uint8Array(8), columns = new Uint8Array(8)
  let matches = 0
  values.forEach((v, i) => {
    const row = Math.floor(i / 8), col = i % 8
    if (Math.abs(v - ((row + col) % 2 ? dark : light)) < tolerance) {
      rows[row]++
      columns[col]++
      matches++
    }
  })
  // Reject partial boards (e.g. a mobile overlay hiding the back rank).
  if (Math.min(...rows, ...columns) < 3 || matches < 48) return 0
  return matches / 64
}

export function locateBoard(image: Pixels): Crop | null {
  const { columns, rows } = edges(image)
  const limit = Math.min(image.width, image.height)
  const candidates = []
  for (let size = Math.floor(limit * 1.01); size >= Math.max(160, limit * 0.28); size -= 2) {
    const x = bestOrigin(columns, size), y = bestOrigin(rows, size)
    const strength = Math.sqrt(x.score * y.score) * size / limit
    candidates.push({ x: x.start, y: y.start, size, strength })
  }
  candidates.sort((a, b) => b.strength - a.strength)
  let best: Crop | null = null, bestScore = 0
  for (const { x, y, size, strength } of candidates.slice(0, 40)) {
    if (strength <= bestScore) break
    // Toolbar edges can line up with the grid and shift it by an even
    // number of ranks/files. Verify the alternating colors in the image.
    for (const shift of [0, -0.25, 0.25, -0.5, 0.5]) {
      const delta = Math.round(shift * size)
      const crop = image.height > image.width ? { x, y: y + delta, size } : { x: x + delta, y, size }
      if (crop.x < -size / 128 || crop.y < -size / 128 ||
          crop.x + size > image.width + size / 128 || crop.y + size > image.height + size / 128) continue
      const score = strength * checkerScore(image, crop)
      if (score > bestScore) {
        best = crop
        bestScore = score
      }
    }
  }
  return best
}

// Sample at a fixed resolution. A horizontal envelope includes the white
// interiors even when the light square almost matches the piece fill.
const SIDE = 64
function silhouette(image: Pixels, crop: Crop, index: number) {
  const bg = background(image, crop, index)
  const step = crop.size / 8
  const x = crop.x + index % 8 * step
  const y = crop.y + Math.floor(index / 8) * step
  const widths: number[] = []
  let light = 0, area = 0, baseLight = 0, baseArea = 0
  const centers: number[] = []
  for (let row = 0; row < SIDE; row++) {
    let left = SIDE, right = -1
    const py = y + (row + 0.5) * step / SIDE
    for (let col = 4; col < SIDE - 4; col++) {
      if (row < 3 || row >= SIDE - 3) continue
      if (index % 8 === 0 && col < 15 && row < 21) continue
      if ((row < 14 || row >= SIDE - 14) && (col < 11 || col >= SIDE - 11)) continue
      const i = offset(image, x + (col + 0.5) * step / SIDE, py)
      const r = image.data[i], g = image.data[i + 1], b = image.data[i + 2]
      if (Math.max(r, g, b) - Math.min(r, g, b) > 65 || g - r > 20 && g - b > 20) continue
      if (Math.max(Math.abs(r - bg[0]), Math.abs(g - bg[1]), Math.abs(b - bg[2])) < (bg[1] < 65 ? 32 : 45)) continue
      left = Math.min(left, col)
      right = col
    }
    const width = Math.max(0, right - left + 1)
    widths.push(width)
    if (width > 8) centers.push((left + right) / 2)

    for (let col = left; col <= right; col++) {
      const i = offset(image, x + (col + 0.5) * step / SIDE, py)
      const bright = image.data[i + 1] > 160
      if (bright) light++
      // Between the points of a queen's crown we see the square itself.
      // Measure the solid core below it separately.
      if (row > SIDE / 2 && col >= left + width * 0.16 && col <= right - width * 0.16) {
        if (bright) baseLight++
        baseArea++
      }
      area++
    }
  }

  const top = widths.findIndex(w => w >= 4)
  const bottom = SIDE - 1 - [...widths].reverse().findIndex(w => w >= 4)
  const height = bottom - top + 1
  if (top < 0 || area < 360 || height < 31) return null
  const profile = Array.from({ length: 12 }, (_, i) => {
    const start = top + Math.floor(i * height / 12)
    const end = top + Math.floor((i + 1) * height / 12)
    return Math.round(median(widths.slice(start, end)) * 40 / height)
  })
  // Knights are asymmetric. Compare the upper and lower parts relative
  // to each other so that a slightly off-center crop still works.
  const quarter = Math.floor(centers.length / 4)
  const skew = Math.abs(median(centers.slice(quarter, 2 * quarter)) - median(centers.slice(-quarter)))
  return { profile, white: light / area, base: baseArea ? baseLight / baseArea : light / area, skew }
}

// Width of the outline in twelve bands, from crown to base, relative to a
// height of 40. Alternatives cover both flat diagrams and rounded icons.
const profiles: Record<string, number[][]> = {
  P: [
    [9,12,12,17,19,19,16,22,26,29,31,31],
    [8,11,9,17,20,20,17,25,30,34,36,36],
    [11,17,20,20,18,15,19,23,26,26,23,16],
  ],
  R: [
    [31,31,30,24,23,23,23,23,26,28,36,36],
    [31,31,31,21,21,21,21,21,22,25,26,31],
    [12,26,29,30,30,30,29,25,22,22,21,15],
  ],
  B: [
    [7,7,11,18,21,22,21,17,19,20,33,34],
    [8,9,10,16,19,27,30,30,29,26,20,13],
  ],
  Q: [
    [24,41,42,36,35,34,33,31,27,27,28,27],
    [9,25,36,34,31,29,26,23,22,22,22,22],
    [23,25,26,39,33,27,23,20,19,19,18,13],
  ],
  K: [
    [7,4,10,36,41,43,41,36,28,26,26,21],
    [5,14,29,37,39,39,36,31,25,19,18,12],
    [7,9,27,36,39,40,36,30,25,25,25,25],
    [7,8,17,28,37,40,40,35,32,27,26,25],
  ],
  N: [
    [13,19,26,30,34,37,39,39,38,28,28,28],
    [7,12,20,24,26,28,30,30,26,23,25,26],
    [22,24,25,29,31,31,30,23,24,24,24,16],
  ],
}

function classify(shape: ReturnType<typeof silhouette>): Cell {
  if (!shape) return { piece: null, uncertain: false }
  const scores = Object.entries(profiles).map(([type, samples]) => {
    const score = Math.min(...samples.map(sample =>
      sample.reduce((sum, w, i) => sum + Math.min(8, Math.abs(w - shape.profile[i])) * (i < 6 ? 1.2 : 0.8), 0) / sample.length
    ))
    const knightBias = shape.skew >= 3 ? -1.3 : 1
    return { type, score: type === 'N' ? score + knightBias : score }
  }).sort((a, b) => a.score - b.score)
  const [first, second] = scores
  const white = first.type === 'Q' ? shape.base : shape.white
  const color = white > 0.36 ? 'w' : 'b'
  return {
    piece: color + first.type,
    uncertain: first.score > 3.5 || second.score - first.score < 1 || Math.abs(white - 0.36) < 0.08,
  }
}

export function scanBoard(image: Pixels, crop: Crop): Scan {
  const cells = Array.from({ length: 64 }, (_, i) => classify(silhouette(image, crop, i)))
  // A viewpoint suggestion only. In endgames the pieces can be anywhere.
  const balance = cells.reduce((sum, { piece }, index) => {
    if (!piece) return sum
    const weight = piece[1] === 'K' ? 3 : piece[1] === 'P' ? 2 : 1
    return sum + weight * (piece[0] === 'w' ? 1 : -1) * (Math.floor(index / 8) - 3.5)
  }, 0)
  return { crop, cells, orientation: balance < 0 ? 'black' : 'white' }
}

export function squareAt(index: number, orientation: Orientation) {
  const i = orientation === 'white' ? index : 63 - index
  return 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8))
}

export function toSquares(cells: Cell[], orientation: Orientation) {
  return Object.fromEntries(cells.map((cell, i) => [squareAt(i, orientation), cell.piece]))
}
