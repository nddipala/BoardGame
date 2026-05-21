/**
 * MoveValidator — computes all valid moves for a player given a dice roll.
 *
 * Asta Chamma movement rules (5×5 board):
 *
 * 1. ENTER: A piece in home base can enter the board ONLY on a power roll (1, 4, 8).
 *    It enters at that player's entry square (PLAYER_ENTRY_INDEX).
 *
 * 2. ADVANCE: An active piece moves forward by diceValue steps along the outer
 *    path (16 cells). Cannot overshoot the home column.
 *
 * 3. CAPTURE: If a piece lands on a square occupied by one or more opponent
 *    pieces, those opponents are captured (sent back to home base), UNLESS the
 *    square is safe OR is protected by a BLOCKADE.
 *
 * 4. BLOCKADE: 2 or more pieces of the SAME OPPONENT color on the same outer-path
 *    square form a blockade. Opponent pieces cannot LAND on a blockaded square
 *    even if it is not safe. Own pieces can always stack.
 *
 * 5. HOME COLUMN: Once a piece has completed HOME_COL_TRIGGER (14) relative steps
 *    on the outer path it turns into the player's 2-cell home column.
 *    A piece CANNOT overshoot — exact count (or exact count to center) required,
 *    otherwise the roll must be used for another piece.
 *
 * 6. FINISH: Advancing to position 2 of the home column (stepsInto == 3 from the
 *    outer path, or moving from pos 101 by 1) = POS_FINISHED (999).
 *
 * 7. NO VALID MOVES: If no piece can legally move, the turn is forfeited.
 */

import type { GameState, Player, Piece, Move, DiceRoll, DiceValue, PlayerColor } from '@/types'
import {
  PLAYER_ENTRY_INDEX,
  SAFE_OUTER_INDICES,
  POS_HOME_BASE,
  POS_FINISHED,
  POS_HOME_COL_BASE,
  POS_HOME_COL_MAX,
  OUTER_PATH_LENGTH,
  advanceInHomeCol,
  wouldEnterHomeCol,
  computeHomeColPosition,
} from './BoardDefinition'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Get all active pieces on the outer path at a given absolute index */
function piecesAtOuterPos(players: Player[], absPos: number): Piece[] {
  return players
    .flatMap(p => p.pieces)
    .filter(piece => piece.pathPosition === absPos && piece.status === 'active')
}

function isOwnPiece(piece: Piece, playerColor: PlayerColor): boolean {
  return piece.playerColor === playerColor
}

/**
 * Returns true when 2 or more pieces of the same OPPONENT color occupy absPos
 * on the outer path, forming a blockade that the current player cannot land on.
 */
function isBlockade(
  players: Player[],
  absPos: number,
  currentPlayerColor: PlayerColor,
): boolean {
  const pieces = piecesAtOuterPos(players, absPos)
  const opponentColors = pieces
    .filter(p => p.playerColor !== currentPlayerColor)
    .map(p => p.playerColor)

  // Count occurrences of each opponent color
  const colorCount: Partial<Record<PlayerColor, number>> = {}
  for (const color of opponentColors) {
    colorCount[color] = (colorCount[color] ?? 0) + 1
    if ((colorCount[color] as number) >= 2) return true
  }
  return false
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Compute all valid moves for the current player given the roll.
 * Returns an empty array if no moves are possible.
 */
export function computeValidMoves(state: GameState, roll: DiceRoll): Move[] {
  const currentPlayer = state.players[state.currentPlayerIndex]
  const diceValue     = roll.value
  const moves: Move[] = []

  for (const piece of currentPlayer.pieces) {
    const pieceMoves = computeMovesForPiece(
      piece,
      diceValue,
      roll,
      state.players,
      currentPlayer.color,
    )
    moves.push(...pieceMoves)
  }

  return moves
}

function computeMovesForPiece(
  piece: Piece,
  diceValue: DiceValue,
  roll: DiceRoll,
  allPlayers: Player[],
  playerColor: PlayerColor,
): Move[] {
  const moves: Move[] = []

  // ── Case 1: Piece is finished — no moves ──────────────────────────────────
  if (piece.status === 'finished') return []

  // ── Case 2: Piece is in home base ─────────────────────────────────────────
  if (piece.status === 'home') {
    if (!roll.grantsEntry) return []  // can only enter on power rolls 1, 4, 8

    const entryAbsIndex = PLAYER_ENTRY_INDEX[playerColor]
    const piecesAtEntry = piecesAtOuterPos(allPlayers, entryAbsIndex)
    const ownPiecesAtEntry = piecesAtEntry.filter(p => isOwnPiece(p, playerColor))

    // Guard: cannot enter if all 4 own pieces are somehow already there
    if (ownPiecesAtEntry.length >= 4) return []

    const opponentPiecesAtEntry = piecesAtEntry.filter(p => !isOwnPiece(p, playerColor))
    const isEntryBlockaded = isBlockade(allPlayers, entryAbsIndex, playerColor)

    // Entry square is Red's home (index 0), which is always safe — no captures.
    // But if opponent has a blockade there, entry is also blocked.
    if (isEntryBlockaded) return []

    const isDestSafe = SAFE_OUTER_INDICES.has(entryAbsIndex)
    const isCapture  = opponentPiecesAtEntry.length > 0 && !isDestSafe

    const move: Move = {
      pieceId:          piece.id,
      type:             isCapture ? 'capture' : 'enter',
      fromPathPosition: POS_HOME_BASE,
      toPathPosition:   entryAbsIndex,
      diceValue,
    }
    if (isCapture) {
      move.capturedPieceId = opponentPiecesAtEntry[0].id
    }
    moves.push(move)
    return moves
  }

  // ── Case 3: Piece is in home column (pos 100–101) ─────────────────────────
  if (piece.pathPosition >= POS_HOME_COL_BASE && piece.pathPosition <= POS_HOME_COL_MAX) {
    const newPos = advanceInHomeCol(piece.pathPosition, diceValue)
    if (newPos === null) return []  // overshoot — invalid

    moves.push({
      pieceId:          piece.id,
      type:             newPos === POS_FINISHED ? 'finish' : 'enter-home-col',
      fromPathPosition: piece.pathPosition,
      toPathPosition:   newPos,
      diceValue,
    })
    return moves
  }

  // ── Case 4: Piece is on outer path (0–15) ────────────────────────────────
  const currentAbsPos = piece.pathPosition

  // Check if this move would enter the home column
  if (wouldEnterHomeCol(currentAbsPos, diceValue, playerColor)) {
    const homeColPos = computeHomeColPosition(currentAbsPos, diceValue, playerColor)
    if (homeColPos === null) return []  // overshoot — invalid

    moves.push({
      pieceId:          piece.id,
      type:             homeColPos === POS_FINISHED ? 'finish' : 'enter-home-col',
      fromPathPosition: currentAbsPos,
      toPathPosition:   homeColPos,
      diceValue,
    })
    return moves
  }

  // Normal advance on outer path
  const newAbsPos    = (currentAbsPos + diceValue) % OUTER_PATH_LENGTH
  const isDestSafe   = SAFE_OUTER_INDICES.has(newAbsPos)
  const isDestBlocked = isBlockade(allPlayers, newAbsPos, playerColor)

  // Cannot land on a blockaded square (same opponent color × 2+), whether safe or not
  if (isDestBlocked) return []

  const piecesAtDest   = piecesAtOuterPos(allPlayers, newAbsPos)
  const opponentsAtDest = piecesAtDest.filter(p => !isOwnPiece(p, playerColor))

  // Cannot capture on a safe square
  const isCapture = opponentsAtDest.length > 0 && !isDestSafe

  const move: Move = {
    pieceId:          piece.id,
    type:             isCapture ? 'capture' : 'advance',
    fromPathPosition: currentAbsPos,
    toPathPosition:   newAbsPos,
    diceValue,
  }
  if (isCapture) {
    move.capturedPieceId = opponentsAtDest[0].id
  }
  moves.push(move)
  return moves
}

// ─── Utility exports ──────────────────────────────────────────────────────────

/**
 * Returns true if this move captures at least one opponent piece.
 */
export function isCaptureMove(move: Move): boolean {
  return move.type === 'capture'
}

/**
 * Returns true if this move sends a piece to the center (winning move for
 * that piece).
 */
export function isFinishMove(move: Move): boolean {
  return move.type === 'finish' || move.toPathPosition === POS_FINISHED
}
