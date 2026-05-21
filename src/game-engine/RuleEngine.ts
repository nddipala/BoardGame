/**
 * RuleEngine — applies a validated Move to GameState, producing a new GameState.
 *
 * All state transitions are immutable (deep clone + modify).
 * This enables the undo stack: just keep the previous state.
 *
 * Responsibilities:
 *   - Move piece to new position
 *   - Handle captures (send opponent piece home)
 *   - Update finishedCount
 *   - Update captureCount
 *   - Record history entry
 *   - Push state snapshot for undo
 */

import type { GameState, Move, Piece, Player, HistoryEntry } from '@/types'
import { POS_HOME_BASE, POS_FINISHED, HOME_BASE_CELLS, positionToCell } from './BoardDefinition'

// ─── Deep clone helpers ───────────────────────────────────────────────────────

function clonePiece(piece: Piece): Piece {
  return { ...piece }
}

function clonePlayer(player: Player): Player {
  return {
    ...player,
    pieces: player.pieces.map(clonePiece),
  }
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map(clonePlayer),
    currentTurn: {
      ...state.currentTurn,
      availableMoves: [...state.currentTurn.availableMoves],
    },
    moveHistory:    [...state.moveHistory],
    stateSnapshots: [...state.stateSnapshots],
  }
}

// ─── Apply Move ───────────────────────────────────────────────────────────────

/**
 * Applies a validated move to the game state.
 * Returns a new GameState (original is not mutated).
 * Throws if the move references pieces not found in state.
 */
export function applyMove(state: GameState, move: Move): GameState {
  const next = cloneState(state)

  // Save snapshot for undo (keep last 20)
  const snapshot = cloneStateWithoutSnapshots(state)
  next.stateSnapshots = [...state.stateSnapshots.slice(-19), snapshot]

  const movingPiece = findPiece(next, move.pieceId)
  if (!movingPiece) throw new Error(`Piece ${move.pieceId} not found`)

  // ── 1. Handle capture ─────────────────────────────────────────────────────
  if (move.capturedPieceId) {
    const capturedPiece = findPiece(next, move.capturedPieceId)
    if (!capturedPiece) throw new Error(`Captured piece ${move.capturedPieceId} not found`)

    // Send captured piece back to home base
    capturedPiece.pathPosition = POS_HOME_BASE
    capturedPiece.status       = 'home'
    capturedPiece.cell         = HOME_BASE_CELLS[capturedPiece.playerColor][capturedPiece.pieceIndex]

    // Credit capture to the moving player
    const movingPlayer = findPlayer(next, movingPiece.playerColor)
    if (movingPlayer) movingPlayer.captureCount++
  }

  // ── 2. Update piece position ──────────────────────────────────────────────
  movingPiece.pathPosition = move.toPathPosition

  if (move.toPathPosition === POS_FINISHED) {
    movingPiece.status = 'finished'
    const owner = findPlayer(next, movingPiece.playerColor)
    if (owner) owner.finishedCount++
  } else if (move.fromPathPosition === POS_HOME_BASE) {
    movingPiece.status = 'active'
  }

  // ── 3. Update visual cell ─────────────────────────────────────────────────
  const newCell = positionToCell(
    move.toPathPosition,
    movingPiece.playerColor,
    movingPiece.pieceIndex,
  )
  if (newCell) movingPiece.cell = newCell

  // ── 4. Record history ─────────────────────────────────────────────────────
  if (next.currentTurn.roll) {
    const entry: HistoryEntry = {
      turnNumber:  next.moveHistory.length + 1,
      playerColor: state.players[state.currentPlayerIndex].color,
      roll:        next.currentTurn.roll,
      move,
      timestamp:   Date.now(),
    }
    next.moveHistory = [...next.moveHistory, entry]
  }

  next.updatedAt = Date.now()
  return next
}

/**
 * Records a "no move" turn (player rolled but had no valid moves).
 */
export function applyPassTurn(state: GameState): GameState {
  const next = cloneState(state)

  if (next.currentTurn.roll) {
    const entry: HistoryEntry = {
      turnNumber:  next.moveHistory.length + 1,
      playerColor: state.players[state.currentPlayerIndex].color,
      roll:        next.currentTurn.roll,
      move:        null,
      timestamp:   Date.now(),
    }
    next.moveHistory = [...next.moveHistory, entry]
  }

  next.updatedAt = Date.now()
  return next
}

// ─── Undo support ─────────────────────────────────────────────────────────────

/**
 * Restores the previous state from the snapshot stack.
 * Returns null if there's nothing to undo.
 */
export function undoLastMove(state: GameState): GameState | null {
  if (state.stateSnapshots.length === 0) return null

  const snapshots = [...state.stateSnapshots]
  const previous  = snapshots.pop()!

  return {
    ...previous,
    stateSnapshots: snapshots,
  }
}

// ─── Private helpers ──────────────────────────────────────────────────────────

function findPiece(state: GameState, pieceId: string): Piece | undefined {
  for (const player of state.players) {
    const piece = player.pieces.find(p => p.id === pieceId)
    if (piece) return piece
  }
  return undefined
}

function findPlayer(state: GameState, color: string): Player | undefined {
  return state.players.find(p => p.color === color)
}

function cloneStateWithoutSnapshots(
  state: GameState,
): Omit<GameState, 'stateSnapshots'> {
  const { stateSnapshots: _omit, ...rest } = state
  return {
    ...rest,
    players: state.players.map(clonePlayer),
    currentTurn: {
      ...state.currentTurn,
      availableMoves: [...state.currentTurn.availableMoves],
    },
    moveHistory: [...state.moveHistory],
  }
}
