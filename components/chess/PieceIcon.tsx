'use client'

import dynamic from 'next/dynamic'

// Reuse the board's opaque SVGs without loading the board on the start page.
const Piece = dynamic(async () => {
  const { defaultPieces } = await import('react-chessboard')
  return function PieceSvg({ id }: { id: string }) {
    const Shape = defaultPieces[id]
    return <Shape svgStyle={{ width: '100%', height: '100%' }} />
  }
}, { ssr: false })

export function PieceIcon({ id, className = 'size-9' }: { id: string; className?: string }) {
  return <span aria-hidden="true" className={className}><Piece id={id} /></span>
}
