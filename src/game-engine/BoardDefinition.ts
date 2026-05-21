/**
 * BoardDefinition — single source of truth for all board geometry.
 *
 * Grid: 5×5 (rows and cols 0–4).
 *
 * Layout:
 *   Corners = player home bases:
 *     Red    → (0,0)
 *     Blue   → (0,4)
 *     Green  → (4,4)
 *     Yellow → (4,0)
 *   Center (win): (2,2)
 *
 * Outer shared path: 16 perimeter cells, clockwise.
 *   idx  0:(0,0)  1:(0,1)  2:(0,2)  3:(0,3)  4:(0,4)
 *   idx  5:(1,4)  6:(2,4)  7:(3,4)  8:(4,4)
 *   idx  9:(4,3) 10:(4,2) 11:(4,1) 12:(4,0)
 *   idx 13:(3,0) 14:(2,0) 15:(1,0)
 *
 * Player entry indices:
 *   Red=0, Blue=4, Green=8, Yellow=12
 *
 * All players travel exactly 14 relative steps on the outer ring,
 * then enter their home column (2 cells) and finally the center.
 *
 * Home columns (2 cells each, then center):
 *   Red:    pos 100→(2,0), pos 101→(2,1), pos 999→(2,2)
 *   Blue:   pos 100→(0,2), pos 101→(1,2), pos 999→(2,2)
 *   Green:  pos 100→(2,4), pos 101→(2,3), pos 999→(2,2)
 *   Yellow: pos 100→(4,2), pos 101→(3,2), pos 999→(2,2)
 *
 * Safe outer indices (cannot be captured): {0,2,4,6,8,10,12,14} (all even)
 *
 * Path position encoding:
 *   -1       = home base (not yet entered)
 *   0–15     = outer shared path
 *   100–101  = home column (100=first cell, 101=second cell)
 *   999      = finished (center)
 */

import type { Cell, PlayerColor } from '@/types'

export const GRID_SIZE = 5

export const CENTER_CELL: Cell = { row: 2, col: 2 }

export const OUTER_PATH_LENGTH = 16

/**
 * Number of relative steps a piece must complete on the outer ring
 * before it is eligible to enter its home column.
 */
export const HOME_COL_TRIGGER = 14

export const POS_HOME_BASE     = -1
export const POS_HOME_COL_BASE = 100
export const POS_HOME_COL_MAX  = 101   // 2 home-col cells: 100, 101
export const POS_FINISHED      = 999

// ─── Home base piece positions ────────────────────────────────────────────────
// On a 5×5 board each corner holds all 4 pieces of that color.
// All four pieces start at the same corner cell; the UI renders them with
// visual offsets so they don't stack on top of each other.

export const HOME_BASE_CELLS: Record<PlayerColor, [Cell, Cell, Cell, Cell]> = {
  red: [
    { row: 0, col: 0 }, { row: 0, col: 0 },
    { row: 0, col: 0 }, { row: 0, col: 0 },
  ],
  blue: [
    { row: 0, col: 4 }, { row: 0, col: 4 },
    { row: 0, col: 4 }, { row: 0, col: 4 },
  ],
  green: [
    { row: 4, col: 4 }, { row: 4, col: 4 },
    { row: 4, col: 4 }, { row: 4, col: 4 },
  ],
  yellow: [
    { row: 4, col: 0 }, { row: 4, col: 0 },
    { row: 4, col: 0 }, { row: 4, col: 0 },
  ],
}

// ─── Outer path: 16 perimeter cells clockwise ────────────────────────────────

export const OUTER_PATH_CELLS: Cell[] = [
  // Top row, left to right (indices 0–4)
  { row: 0, col: 0 }, // 0  — Red entry / safe
  { row: 0, col: 1 }, // 1
  { row: 0, col: 2 }, // 2  — safe
  { row: 0, col: 3 }, // 3
  { row: 0, col: 4 }, // 4  — Blue entry / safe
  // Right col, top to bottom (indices 5–7)
  { row: 1, col: 4 }, // 5
  { row: 2, col: 4 }, // 6  — safe
  { row: 3, col: 4 }, // 7
  // Bottom-right corner (index 8)
  { row: 4, col: 4 }, // 8  — Green entry / safe
  // Bottom row, right to left (indices 9–11)
  { row: 4, col: 3 }, // 9
  { row: 4, col: 2 }, // 10 — safe
  { row: 4, col: 1 }, // 11
  // Bottom-left corner (index 12)
  { row: 4, col: 0 }, // 12 — Yellow entry / safe
  // Left col, bottom to top (indices 13–15)
  { row: 3, col: 0 }, // 13
  { row: 2, col: 0 }, // 14 — safe
  { row: 1, col: 0 }, // 15
]

// ─── Player entry indices ─────────────────────────────────────────────────────

export const PLAYER_ENTRY_INDEX: Record<PlayerColor, number> = {
  red:    0,
  blue:   4,
  green:  8,
  yellow: 12,
}

// ─── Home column cells ────────────────────────────────────────────────────────
// Two cells per player; index in array = (pos - POS_HOME_COL_BASE).

export const HOME_COL_CELLS: Record<PlayerColor, [Cell, Cell]> = {
  red:    [{ row: 2, col: 0 }, { row: 2, col: 1 }],
  blue:   [{ row: 0, col: 2 }, { row: 1, col: 2 }],
  green:  [{ row: 2, col: 4 }, { row: 2, col: 3 }],
  yellow: [{ row: 4, col: 2 }, { row: 3, col: 2 }],
}

// ─── Safe squares (all even outer-path indices) ───────────────────────────────

export const SAFE_OUTER_INDICES = new Set<number>([0, 2, 4, 6, 8, 10, 12, 14])

// ─── Coordinate helpers ───────────────────────────────────────────────────────

export function positionToCell(
  pos: number,
  playerColor: PlayerColor,
  pieceIndex: number,
): Cell | null {
  if (pos === POS_HOME_BASE) return HOME_BASE_CELLS[playerColor][pieceIndex]
  if (pos === POS_FINISHED)  return CENTER_CELL
  if (pos >= POS_HOME_COL_BASE && pos <= POS_HOME_COL_MAX) {
    return HOME_COL_CELLS[playerColor][pos - POS_HOME_COL_BASE]
  }
  if (pos >= 0 && pos < OUTER_PATH_LENGTH) return OUTER_PATH_CELLS[pos]
  return null
}

export function isOuterPosSafe(absoluteIndex: number): boolean {
  return SAFE_OUTER_INDICES.has(absoluteIndex)
}

/**
 * Returns true if moving diceValue steps from currentAbsPos would take this
 * player's piece into (or past) their home column.
 *
 * A piece enters the home column once it has accumulated >= HOME_COL_TRIGGER (14)
 * relative steps from its entry square.  The condition is `relPos + diceValue > 13`
 * (equivalently `>= 14`).
 */
export function wouldEnterHomeCol(
  currentAbsPos: number,
  diceValue: number,
  playerColor: PlayerColor,
): boolean {
  const entry  = PLAYER_ENTRY_INDEX[playerColor]
  const relPos = (currentAbsPos - entry + OUTER_PATH_LENGTH) % OUTER_PATH_LENGTH
  return relPos + diceValue > (HOME_COL_TRIGGER - 1)   // > 13  ≡  >= 14
}

/**
 * Returns the home-column position (100 or 101), POS_FINISHED (999),
 * or null if the move would overshoot.
 *
 * stepsInto = how many steps the piece has moved INTO the home column:
 *   stepsInto == 0 → pos 100 (first home-col cell)
 *   stepsInto == 1 → pos 101 (second home-col cell)
 *   stepsInto == 2 → pos 999 (center — finished)
 *   stepsInto  > 2 → null   (overshoot — invalid)
 */
export function computeHomeColPosition(
  currentAbsPos: number,
  diceValue: number,
  playerColor: PlayerColor,
): number | null {
  const entry     = PLAYER_ENTRY_INDEX[playerColor]
  const relPos    = (currentAbsPos - entry + OUTER_PATH_LENGTH) % OUTER_PATH_LENGTH
  const stepsInto = relPos + diceValue - HOME_COL_TRIGGER   // relPos + dice - 14

  if (stepsInto > 2)   return null          // overshoot
  if (stepsInto === 2) return POS_FINISHED  // center
  return POS_HOME_COL_BASE + stepsInto      // 100 (stepsInto=0) or 101 (stepsInto=1)
}

/**
 * Advance a piece that is already in the home column.
 * Returns the new position, POS_FINISHED, or null on overshoot.
 *
 * Home-column layout (2 cells + center):
 *   colIndex 0 → pos 100
 *   colIndex 1 → pos 101
 *   colIndex 2 → center (999)
 */
export function advanceInHomeCol(currentPos: number, diceValue: number): number | null {
  const colIndex = currentPos - POS_HOME_COL_BASE  // 0 or 1
  const newIndex = colIndex + diceValue

  if (newIndex === 2) return POS_FINISHED   // reached center exactly
  if (newIndex > 2)  return null            // overshoot
  return POS_HOME_COL_BASE + newIndex       // still in home col
}
