/**
 * MoveScorer — heuristic scoring for Medium and Hard AI.
 *
 * Score weights (tuned for fun, not perfection):
 *   Finish a piece:       +1000  (highest priority)
 *   Capture opponent:     +500   (very desirable)
 *   Enter home column:    +200   (advancing to safety)
 *   Enter from home base: +150   (getting on the board)
 *   Advance on safe sq:   +100   (good but risky pieces may reconsider)
 *   Normal advance:        +10 * steps (prefer larger moves)
 *   Piece in danger:      -200   (sitting on unsafe square near opponent)
 *
 * Hard AI additionally simulates 1-ply lookahead.
 */

import type { GameState, Move, Piece, PlayerColor } from '@/types'
import {
  SAFE_OUTER_INDICES,
} from '@/game-engine/BoardDefinition'

export function scoreMove(move: Move, state: GameState): number {
  let score = 0
  const player = state.players.find(p => p.color === state.players[state.currentPlayerIndex].color)!

  // ── Priority bonuses ──────────────────────────────────────────────────────
  if (move.type === 'finish') {
    score += 1000
  }
  if (move.type === 'capture') {
    score += 500
    // Bonus if captured piece has traveled far (high value target)
    const captured = findPiece(state, move.capturedPieceId!)
    if (captured && captured.pathPosition > 30) score += 100
  }
  if (move.type === 'enter-home-col') {
    score += 200
  }
  if (move.type === 'enter') {
    score += 150
  }

  // ── Distance bonus (prefer moves that advance further) ───────────────────
  if (move.type === 'advance' || move.type === 'enter') {
    score += move.diceValue * 10
  }

  // ── Safety bonus for landing on safe square ───────────────────────────────
  if (
    move.toPathPosition >= 0 &&
    move.toPathPosition < 52 &&
    SAFE_OUTER_INDICES.has(move.toPathPosition)
  ) {
    score += 50
  }

  // ── Danger penalty: is the piece being moved currently in danger? ─────────
  const piece = findPiece(state, move.pieceId)
  if (piece && piece.pathPosition >= 0 && piece.pathPosition < 52) {
    if (isPieceInDanger(piece, state)) {
      score += 80  // bonus for moving a piece that's under threat
    }
  }

  // ── Penalty: landing on a square near an opponent (unless safe) ───────────
  if (
    move.type === 'advance' &&
    move.toPathPosition >= 0 &&
    !SAFE_OUTER_INDICES.has(move.toPathPosition)
  ) {
    const opponentNearby = opponentsNearPosition(move.toPathPosition, state, player.color, 3)
    if (opponentNearby > 0) {
      score -= 50 * opponentNearby
    }
  }

  return score
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function findPiece(state: GameState, pieceId: string): Piece | undefined {
  for (const p of state.players) {
    const piece = p.pieces.find(pc => pc.id === pieceId)
    if (piece) return piece
  }
  return undefined
}

/** Is the given piece sitting on an unsafe square where opponents can reach it? */
function isPieceInDanger(piece: Piece, state: GameState): boolean {
  const pos = piece.pathPosition
  if (pos < 0 || pos >= 52) return false
  if (SAFE_OUTER_INDICES.has(pos)) return false

  // Check if any opponent piece could land here with 1–4 or 8 steps
  for (const player of state.players) {
    if (player.color === piece.playerColor) continue
    for (const op of player.pieces) {
      if (op.pathPosition < 0 || op.pathPosition >= 52) continue
      for (const steps of [1, 2, 3, 4, 8]) {
        const dest = (op.pathPosition + steps) % 52
        if (dest === pos) return true
      }
    }
  }
  return false
}

/** Count opponent pieces within `radius` steps behind a target position */
function opponentsNearPosition(
  targetPos: number,
  state: GameState,
  playerColor: PlayerColor,
  radius: number
): number {
  let count = 0
  for (const player of state.players) {
    if (player.color === playerColor) continue
    for (const op of player.pieces) {
      if (op.pathPosition < 0 || op.pathPosition >= 52) continue
      for (let steps = 1; steps <= radius; steps++) {
        if ((op.pathPosition + steps) % 52 === targetPos) count++
      }
    }
  }
  return count
}
