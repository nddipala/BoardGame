/**
 * GamePiece — animates a single piece on the 5×5 Asta Chamma board.
 *
 * Pieces in home base (status === 'home') sit inside the corner cell at
 * four fixed sub-positions (2×2 grid with ±18px offsets from cell center).
 *
 * Pieces on the outer path or home column are centered on their cell,
 * with small stacking offsets when multiple pieces share a cell.
 *
 * Finished pieces (status === 'finished') sit on the center cell (2,2)
 * with stacking offsets by pieceIndex.
 *
 * Visual states:
 *   - Default:   filled circle with player color
 *   - Selected:  golden glow ring + enlarged radius
 *   - Movable:   pulsing scale animation
 *   - Finished:  gold star label
 *   - Home:      slightly dimmed
 */

import { memo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Piece } from '@/types'
import { CELL_SIZE, cellCenter } from '@/components/board/BoardSVG'
import { PLAYER_COLORS } from '@/utils/colors'

// ─── Piece radius constants ────────────────────────────────────────────────────

const HOME_RADIUS     = 18   // piece sitting in its home corner base
const PATH_RADIUS     = 20   // piece on the outer path / home column / center
const SELECTED_BONUS  =  4   // extra radius when selected

// ─── Sub-position offsets inside the 100×100 corner cell ─────────────────────

const HOME_OFFSETS: Array<{ dx: number; dy: number }> = [
  { dx: -18, dy: -18 },  // pieceIndex 0: top-left slot
  { dx:  18, dy: -18 },  // pieceIndex 1: top-right slot
  { dx: -18, dy:  18 },  // pieceIndex 2: bottom-left slot
  { dx:  18, dy:  18 },  // pieceIndex 3: bottom-right slot
]

// ─── Stacking offsets for multiple pieces on the same non-home cell ───────────

const STACK_OFFSETS: Array<{ dx: number; dy: number }> = [
  { dx:  0, dy:  0 },   // slot 0: dead-center
  { dx:  8, dy:  0 },   // slot 1: slightly right
  { dx: -8, dy:  0 },   // slot 2: slightly left
  { dx:  0, dy:  8 },   // slot 3: slightly down
]

// ─── Corner cells that serve as home-base positions ───────────────────────────

const HOME_CORNER: Record<string, { row: number; col: number }> = {
  red:    { row: 0, col: 0 },
  blue:   { row: 0, col: 4 },
  green:  { row: 4, col: 4 },
  yellow: { row: 4, col: 0 },
}

// ─── Compute piece visual position (cx, cy) ───────────────────────────────────

function getPiecePosition(piece: Piece): { cx: number; cy: number; r: number } {
  if (piece.status === 'home') {
    // Sit in one of the four slots in the corner cell
    const corner  = HOME_CORNER[piece.playerColor]
    const base    = cellCenter(corner)
    const offset  = HOME_OFFSETS[piece.pieceIndex] ?? HOME_OFFSETS[0]
    return {
      cx: base.cx + offset.dx,
      cy: base.cy + offset.dy,
      r:  HOME_RADIUS,
    }
  }

  // Active or finished — use piece.cell for position
  const base   = cellCenter(piece.cell)
  const slot   = piece.pieceIndex % 4
  const offset = STACK_OFFSETS[slot] ?? STACK_OFFSETS[0]
  return {
    cx: base.cx + offset.dx,
    cy: base.cy + offset.dy,
    r:  PATH_RADIUS,
  }
}

// ─── GamePiece ────────────────────────────────────────────────────────────────

interface GamePieceProps {
  piece:      Piece
  isSelected: boolean
  isMovable:  boolean
  onClick:    (pieceId: string) => void
}

export const GamePiece = memo(function GamePiece({
  piece,
  isSelected,
  isMovable,
  onClick,
}: GamePieceProps) {
  const colors = PLAYER_COLORS[piece.playerColor]
  const { cx, cy, r: baseR } = getPiecePosition(piece)

  const handleClick = useCallback(() => {
    if (isMovable) onClick(piece.id)
  }, [isMovable, onClick, piece.id])

  const r       = isSelected ? baseR + SELECTED_BONUS : baseR
  const opacity = piece.status === 'home' ? 0.80 : 1
  const cursor  = isMovable ? 'pointer' : 'default'

  // Framer Motion animates to the logical SVG position.
  // We animate the group's translate so cx/cy are the actual coords.
  return (
    <motion.g
      key={piece.id}
      initial={false}
      animate={{ x: cx - CELL_SIZE / 2, y: cy - CELL_SIZE / 2 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      style={{ originX: '50%', originY: '50%' }}
      onClick={handleClick}
      aria-label={`${piece.playerColor} piece ${piece.pieceIndex + 1}`}
      role="button"
      tabIndex={isMovable ? 0 : -1}
    >
      {/* Main piece body */}
      <motion.circle
        cx={CELL_SIZE / 2}
        cy={CELL_SIZE / 2}
        r={r}
        fill={colors.fill}
        stroke={isSelected ? '#FFD700' : 'rgba(0,0,0,0.3)'}
        strokeWidth={isSelected ? 3 : 1.5}
        opacity={opacity}
        animate={
          isMovable
            ? { scale: [1, 1.13, 1], transition: { repeat: Infinity, duration: 1.1, ease: 'easeInOut' } }
            : { scale: 1 }
        }
        whileHover={isMovable ? { scale: 1.15 } : {}}
        whileTap={isMovable   ? { scale: 0.93 } : {}}
        style={{ cursor }}
      />

      {/* Inner specular highlight */}
      <circle
        cx={CELL_SIZE / 2 - r * 0.24}
        cy={CELL_SIZE / 2 - r * 0.28}
        r={r * 0.27}
        fill="white"
        opacity={0.38}
        pointerEvents="none"
      />

      {/* Piece label: number while active, star when finished */}
      <text
        x={CELL_SIZE / 2}
        y={CELL_SIZE / 2 + r * 0.35}
        textAnchor="middle"
        fontSize={r * 0.85}
        fill="white"
        fontWeight="bold"
        pointerEvents="none"
        style={{ userSelect: 'none' }}
      >
        {piece.status === 'finished' ? '★' : piece.pieceIndex + 1}
      </text>

      {/* Golden glow ring when selected */}
      <AnimatePresence>
        {isSelected && (
          <motion.circle
            cx={CELL_SIZE / 2}
            cy={CELL_SIZE / 2}
            r={r + 6}
            fill="none"
            stroke="#FFD700"
            strokeWidth={2.5}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{
              opacity: [0.9, 0.3, 0.9],
              scale:   [1,   1.1, 1],
            }}
            exit={{ opacity: 0 }}
            transition={{ repeat: Infinity, duration: 1.4 }}
          />
        )}
      </AnimatePresence>
    </motion.g>
  )
})

// ─── AllPieces ────────────────────────────────────────────────────────────────

/** Renders all pieces for all players */
export function AllPieces({
  pieces,
  selectedPieceId,
  movablePieceIds,
  onPieceClick,
}: {
  pieces:          Piece[]
  selectedPieceId: string | null
  movablePieceIds: Set<string>
  onPieceClick:    (id: string) => void
}) {
  return (
    <>
      {pieces.map(piece => (
        <GamePiece
          key={piece.id}
          piece={piece}
          isSelected={piece.id === selectedPieceId}
          isMovable={movablePieceIds.has(piece.id)}
          onClick={onPieceClick}
        />
      ))}
    </>
  )
}
