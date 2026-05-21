/**
 * BoardSVG — renders the complete Asta Chamma board as SVG.
 *
 * Coordinate system: each cell is CELL_SIZE × CELL_SIZE pixels (100px).
 * Total SVG size: 5 × 100 = 500px
 *
 * 5×5 board layout:
 *
 *   (0,0)RED   (0,1)path  (0,2)BLUE* (0,3)path  (0,4)BLUE
 *   (1,0)path  (1,1)deco  (1,2)BLUE  (1,3)deco  (1,4)path
 *   (2,0)RED*  (2,1)RED   (2,2)★★★  (2,3)GREEN (2,4)GREEN*
 *   (3,0)path  (3,1)deco  (3,2)YELL  (3,3)deco  (3,4)path
 *   (4,0)YELL  (4,1)path  (4,2)YELL* (4,3)path  (4,4)GREEN
 *
 * Layers (bottom to top):
 *   1. Board background
 *   2. Corner home base quadrants (colored, with 4 piece slot circles)
 *   3. Outer path cells (cream squares)
 *   4. Decorative inner corner cells (1,1),(1,3),(3,1),(3,3)
 *   5. Home column cross cells (colored lighter)
 *   6. Center cell (2,2) — gold/maroon
 *   7. Safe square markers
 *   8. Grid lines
 *   9. Player name labels on corners
 *  10. Children (pieces layer)
 */

import { memo, useMemo } from 'react'
import type { PlayerColor, Cell } from '@/types'

// ─── Constants ────────────────────────────────────────────────────────────────

export const CELL_SIZE = 100
export const SVG_SIZE  = 500   // 5 × 100

// ─── Color palette ────────────────────────────────────────────────────────────

const BOARD = {
  background:    '#F5E0A0',   // warm parchment / saffron
  outerBorder:   '#6B3F00',   // deep brown
  innerBorder:   '#A0622A',   // mid brown
  gridLine:      '#C8921A',   // golden grid
  pathCell:      '#FFF8E1',   // ivory / cream
  pathStroke:    '#D4A017',   // golden border on path cells
  decoFill:      '#ECD07A',   // decorative cell fill
  decoPattern:   '#B8860B',   // diagonal pattern lines
  centerFill:    '#4A0E00',   // deep maroon center
  centerStar:    '#FFD700',   // gold star
  safeFlower:    '#FF8C00',   // orange safe marker
  cornerRed:     '#D63031',
  cornerRedLight:'#FF7675',
  cornerBlue:    '#0984E3',
  cornerBlueLt:  '#74B9FF',
  cornerGreen:   '#00B894',
  cornerGreenLt: '#55EFC4',
  cornerYellow:  '#FDCB6E',
  cornerYellowLt:'#FFF4C2',
} as const

const CORNER_COLORS: Record<PlayerColor, { main: string; light: string; homecol: string }> = {
  red:    { main: BOARD.cornerRed,    light: BOARD.cornerRedLight,  homecol: '#FFAAAA' },
  blue:   { main: BOARD.cornerBlue,   light: BOARD.cornerBlueLt,    homecol: '#A8D8FF' },
  green:  { main: BOARD.cornerGreen,  light: BOARD.cornerGreenLt,   homecol: '#A0F5DC' },
  yellow: { main: BOARD.cornerYellow, light: BOARD.cornerYellowLt,  homecol: '#FFF0A0' },
}

// ─── Board topology ───────────────────────────────────────────────────────────

/** Corner cells: each is both a home-base and a safe square */
const CORNER_CELLS: Record<PlayerColor, Cell> = {
  red:    { row: 0, col: 0 },
  blue:   { row: 0, col: 4 },
  green:  { row: 4, col: 4 },
  yellow: { row: 4, col: 0 },
}

/** Home-column (cross) cells per player — NOT including the center */
const HOME_COL_CELLS: Record<PlayerColor, Cell[]> = {
  red:    [{ row: 2, col: 0 }, { row: 2, col: 1 }],
  blue:   [{ row: 0, col: 2 }, { row: 1, col: 2 }],
  green:  [{ row: 2, col: 3 }, { row: 2, col: 4 }],
  yellow: [{ row: 3, col: 2 }, { row: 4, col: 2 }],
}

/** Outer path cells (16 perimeter cells, NOT the four corners) */
const OUTER_PATH_CELLS: Cell[] = [
  { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, // top edge (non-corner)
  { row: 1, col: 4 },                                            // right column top
  { row: 2, col: 4 },                                            // right mid  (home-col green entry)
  { row: 3, col: 4 },                                            // right column bot
  { row: 4, col: 3 }, { row: 4, col: 2 }, { row: 4, col: 1 }, // bottom edge (non-corner)
  { row: 3, col: 0 },                                            // left column bot
  { row: 2, col: 0 },                                            // left mid   (home-col red entry)
  { row: 1, col: 0 },                                            // left column top
  { row: 1, col: 1 }, { row: 1, col: 3 },                       // inner path adjacents
  { row: 3, col: 1 }, { row: 3, col: 3 },
]

/** Safe squares: the four home-column-entry squares on the outer path + corners */
const SAFE_CELLS: Cell[] = [
  { row: 0, col: 2 },  // blue home-col entry
  { row: 2, col: 0 },  // red home-col entry
  { row: 2, col: 4 },  // green home-col entry
  { row: 4, col: 2 },  // yellow home-col entry
]

/** Decorative non-path inner cells */
const DECO_CELLS: Cell[] = [
  { row: 1, col: 1 },
  { row: 1, col: 3 },
  { row: 3, col: 1 },
  { row: 3, col: 3 },
]

const CENTER_CELL: Cell = { row: 2, col: 2 }

// ─── Geometry helpers ─────────────────────────────────────────────────────────

export function cellToSVG(cell: Cell): { x: number; y: number } {
  return {
    x: cell.col * CELL_SIZE,
    y: cell.row * CELL_SIZE,
  }
}

export function cellCenter(cell: Cell): { cx: number; cy: number } {
  return {
    cx: cell.col * CELL_SIZE + CELL_SIZE / 2,
    cy: cell.row * CELL_SIZE + CELL_SIZE / 2,
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Corner home-base quadrant — large colored area with 4 piece-slot circles */
function CornerHomeBase({ color }: { color: PlayerColor }) {
  const cell    = CORNER_CELLS[color]
  const { x, y } = cellToSVG(cell)
  const cc      = CORNER_COLORS[color]
  const cx      = x + CELL_SIZE / 2
  const cy      = y + CELL_SIZE / 2

  // Four piece slots, each offset from the cell center
  const slots = [
    { dx: -18, dy: -18 },
    { dx:  18, dy: -18 },
    { dx: -18, dy:  18 },
    { dx:  18, dy:  18 },
  ]

  return (
    <g>
      {/* Colored square */}
      <rect
        x={x} y={y}
        width={CELL_SIZE} height={CELL_SIZE}
        fill={cc.main}
        stroke={BOARD.outerBorder}
        strokeWidth={1.5}
      />
      {/* Inner lighter disc */}
      <circle
        cx={cx} cy={cy}
        r={38}
        fill={cc.light}
        opacity={0.7}
      />
      {/* Decorative ring */}
      <circle
        cx={cx} cy={cy}
        r={42}
        fill="none"
        stroke={BOARD.outerBorder}
        strokeWidth={1}
        opacity={0.5}
      />
      {/* Piece slots */}
      {slots.map(({ dx, dy }, i) => (
        <circle
          key={i}
          cx={cx + dx}
          cy={cy + dy}
          r={14}
          fill="white"
          stroke={cc.main}
          strokeWidth={2}
          opacity={0.9}
        />
      ))}
    </g>
  )
}

/** Outer path cell — ivory/cream square */
function PathCell({ cell }: { cell: Cell }) {
  const { x, y } = cellToSVG(cell)
  return (
    <rect
      x={x + 1} y={y + 1}
      width={CELL_SIZE - 2} height={CELL_SIZE - 2}
      fill={BOARD.pathCell}
      stroke={BOARD.pathStroke}
      strokeWidth={1}
      rx={4}
    />
  )
}

/** Decorative inner corner cell — diagonal-hatch pattern */
function DecoCell({ cell, id }: { cell: Cell; id: string }) {
  const { x, y } = cellToSVG(cell)
  return (
    <g>
      <defs>
        <pattern
          id={`hatch-${id}`}
          patternUnits="userSpaceOnUse"
          width={12} height={12}
          patternTransform="rotate(45)"
        >
          <line
            x1={0} y1={0}
            x2={0} y2={12}
            stroke={BOARD.decoPattern}
            strokeWidth={2.5}
            opacity={0.45}
          />
        </pattern>
      </defs>
      <rect
        x={x + 1} y={y + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2}
        fill={BOARD.decoFill}
        rx={4}
      />
      <rect
        x={x + 1} y={y + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2}
        fill={`url(#hatch-${id})`}
        rx={4}
      />
    </g>
  )
}

/** Home column cross cell — player-colored lighter shade */
function HomeColCell({ cell, color }: { cell: Cell; color: PlayerColor }) {
  const { x, y } = cellToSVG(cell)
  const cc = CORNER_COLORS[color]
  return (
    <rect
      x={x + 1} y={y + 1}
      width={CELL_SIZE - 2} height={CELL_SIZE - 2}
      fill={cc.homecol}
      stroke={cc.main}
      strokeWidth={1.5}
      rx={4}
    />
  )
}

/** Center winning square — deep maroon with golden star */
function CenterSquare() {
  const { x, y } = cellToSVG(CENTER_CELL)
  const cx        = x + CELL_SIZE / 2
  const cy        = y + CELL_SIZE / 2
  return (
    <g>
      <rect
        x={x} y={y}
        width={CELL_SIZE} height={CELL_SIZE}
        fill={BOARD.centerFill}
        stroke={BOARD.outerBorder}
        strokeWidth={2}
      />
      {/* Golden glow disc */}
      <circle
        cx={cx} cy={cy}
        r={40}
        fill="#7B0000"
        opacity={0.8}
      />
      {/* Star text */}
      <text
        x={cx} y={cy + 18}
        textAnchor="middle"
        fontSize={56}
        fill={BOARD.centerStar}
        fontWeight="bold"
        style={{ filter: 'drop-shadow(0 0 6px #FFD700)' }}
      >
        ★
      </text>
      {/* Secondary small stars */}
      <text x={cx - 32} y={cy - 12} textAnchor="middle" fontSize={16} fill={BOARD.centerStar} opacity={0.7}>★</text>
      <text x={cx + 32} y={cy - 12} textAnchor="middle" fontSize={16} fill={BOARD.centerStar} opacity={0.7}>★</text>
    </g>
  )
}

/** Safe square — decorative flower / star marker */
function SafeMarker({ cell }: { cell: Cell }) {
  const { cx, cy } = cellCenter(cell)
  // Eight-pointed flower using two squares (rotated)
  return (
    <g pointerEvents="none" opacity={0.9}>
      {[0, 45].map(rot => (
        <rect
          key={rot}
          x={cx - 14} y={cy - 14}
          width={28} height={28}
          fill={BOARD.safeFlower}
          stroke="#CC5500"
          strokeWidth={1}
          rx={4}
          transform={`rotate(${rot}, ${cx}, ${cy})`}
          opacity={0.75}
        />
      ))}
      <circle
        cx={cx} cy={cy}
        r={10}
        fill="white"
        stroke="#CC5500"
        strokeWidth={1}
      />
      <text
        x={cx} y={cy + 5}
        textAnchor="middle"
        fontSize={12}
        fill={BOARD.safeFlower}
        fontWeight="bold"
      >
        ✿
      </text>
    </g>
  )
}

/** Full grid lines over all 5×5 cells */
function GridLines() {
  const lines: JSX.Element[] = []
  for (let i = 0; i <= 5; i++) {
    const pos = i * CELL_SIZE
    lines.push(
      <line
        key={`v${i}`}
        x1={pos} y1={0} x2={pos} y2={SVG_SIZE}
        stroke={BOARD.gridLine}
        strokeWidth={0.75}
        opacity={0.5}
      />,
      <line
        key={`h${i}`}
        x1={0} y1={pos} x2={SVG_SIZE} y2={pos}
        stroke={BOARD.gridLine}
        strokeWidth={0.75}
        opacity={0.5}
      />
    )
  }
  return <g>{lines}</g>
}

/** Outer border with double-line + dot pattern */
function BoardBorder() {
  // Dot pattern on the border strip
  const dots: JSX.Element[] = []
  const N = 20
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N
    const positions = [
      { x: t * SVG_SIZE, y: 5 },
      { x: t * SVG_SIZE, y: SVG_SIZE - 5 },
      { x: 5,             y: t * SVG_SIZE },
      { x: SVG_SIZE - 5,  y: t * SVG_SIZE },
    ]
    positions.forEach((pos, j) => {
      dots.push(
        <circle
          key={`d${i}-${j}`}
          cx={pos.x} cy={pos.y}
          r={2.5}
          fill={BOARD.outerBorder}
          opacity={0.6}
        />
      )
    })
  }

  return (
    <g>
      {/* Outer rect */}
      <rect
        x={0} y={0}
        width={SVG_SIZE} height={SVG_SIZE}
        fill="none"
        stroke={BOARD.outerBorder}
        strokeWidth={6}
        rx={6}
      />
      {/* Inner rect */}
      <rect
        x={4} y={4}
        width={SVG_SIZE - 8} height={SVG_SIZE - 8}
        fill="none"
        stroke={BOARD.innerBorder}
        strokeWidth={2}
        rx={4}
      />
      {/* Dots */}
      {dots}
    </g>
  )
}

/** Player name label on each corner */
function CornerLabels({ activeColors }: { activeColors: PlayerColor[] }) {
  const labelConfig: Array<{
    color: PlayerColor
    x: number
    y: number
    anchor: 'start' | 'middle' | 'end'
  }> = [
    { color: 'red',    x:  10, y: 14,           anchor: 'start' },
    { color: 'blue',   x: 490, y: 14,           anchor: 'end'   },
    { color: 'green',  x: 490, y: SVG_SIZE - 6, anchor: 'end'   },
    { color: 'yellow', x:  10, y: SVG_SIZE - 6, anchor: 'start' },
  ]

  return (
    <g>
      {labelConfig
        .filter(lc => activeColors.includes(lc.color))
        .map(lc => (
          <text
            key={lc.color}
            x={lc.x} y={lc.y}
            textAnchor={lc.anchor}
            fontSize={10}
            fill="white"
            fontWeight="bold"
            fontFamily="serif"
            style={{ textShadow: '0 1px 2px #000' }}
          >
            {lc.color.charAt(0).toUpperCase() + lc.color.slice(1)}
          </text>
        ))}
    </g>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface BoardSVGProps {
  activeColors: PlayerColor[]
  children?: React.ReactNode
}

export const BoardSVG = memo(function BoardSVG({ activeColors, children }: BoardSVGProps) {
  const allColors: PlayerColor[] = ['red', 'blue', 'green', 'yellow']

  // Build list of home-col assignments for rendering
  const homeColAssignments = useMemo(() => {
    const list: Array<{ cell: Cell; color: PlayerColor }> = []
    for (const color of allColors) {
      for (const cell of HOME_COL_CELLS[color]) {
        list.push({ cell, color })
      }
    }
    return list
  }, [])

  return (
    <svg
      width={SVG_SIZE}
      height={SVG_SIZE}
      viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
      className="max-w-full max-h-full"
      style={{ fontFamily: 'Georgia, serif', display: 'block' }}
    >
      {/* ── Layer 1: Board background ────────────────────────────── */}
      <rect width={SVG_SIZE} height={SVG_SIZE} fill={BOARD.background} />

      {/* ── Layer 2: Corner home-base quadrants ─────────────────── */}
      {allColors.map(color => (
        <CornerHomeBase key={color} color={color} />
      ))}

      {/* ── Layer 3: Outer path cells (cream squares) ────────────── */}
      {OUTER_PATH_CELLS.map((cell, i) => (
        <PathCell key={`path-${i}`} cell={cell} />
      ))}

      {/* ── Layer 4: Decorative inner corner cells ───────────────── */}
      {DECO_CELLS.map((cell, i) => (
        <DecoCell key={`deco-${i}`} cell={cell} id={`${i}`} />
      ))}

      {/* ── Layer 5: Home column cross cells ─────────────────────── */}
      {homeColAssignments.map(({ cell, color }, i) => (
        <HomeColCell key={`hc-${i}`} cell={cell} color={color} />
      ))}

      {/* ── Layer 6: Center cell ─────────────────────────────────── */}
      <CenterSquare />

      {/* ── Layer 7: Safe square markers ─────────────────────────── */}
      {SAFE_CELLS.map((cell, i) => (
        <SafeMarker key={`safe-${i}`} cell={cell} />
      ))}

      {/* ── Layer 8: Grid lines ───────────────────────────────────── */}
      <GridLines />

      {/* ── Layer 9: Player name labels ──────────────────────────── */}
      <CornerLabels activeColors={activeColors} />

      {/* ── Layer 10: Board border ───────────────────────────────── */}
      <BoardBorder />

      {/* ── Layer 11: Pieces (passed as children) ────────────────── */}
      {children}
    </svg>
  )
})
