/**
 * TurnManager — manages turn advancement, extra turns, and skip logic.
 *
 * Turn lifecycle:
 *   rolling → selecting-piece → animating → done → [advance to next player]
 *
 * Extra turn rules:
 *   - Rolling 1, 4, or 8 grants an extra turn.
 *   - Capturing a piece also grants an extra turn.
 *   - Extra turns are consumed in sequence before moving to the next player.
 */

import type { GameState, PlayerColor, Turn, Move, DiceRoll } from '@/types'
import { POWER_VALUES } from './DiceEngine'

// ─── Turn builders ────────────────────────────────────────────────────────────

export function buildInitialTurn(playerColor: PlayerColor): Turn {
  return {
    playerColor,
    phase:          'rolling',
    roll:           null,
    availableMoves: [],
    selectedMove:   null,
  }
}

/**
 * Advance to the next player in rotation.
 * Skips players who have all pieces finished.
 */
export function advanceToNextPlayer(state: GameState): GameState {
  const totalPlayers = state.players.length
  let nextIndex      = (state.currentPlayerIndex + 1) % totalPlayers

  // Skip players who are fully finished (all 4 pieces at center)
  let attempts = 0
  while (
    state.players[nextIndex].finishedCount === 4 &&
    attempts < totalPlayers
  ) {
    nextIndex = (nextIndex + 1) % totalPlayers
    attempts++
  }

  return {
    ...state,
    currentPlayerIndex: nextIndex,
    currentTurn: buildInitialTurn(state.players[nextIndex].color),
  }
}

/**
 * Called after a move is applied.
 * Determines whether the current player gets an extra turn or passes to next.
 *
 * Extra turn if:
 *   - Roll was a power value (1, 4, 8)
 *   - A capture occurred
 */
export function resolveExtraTurn(
  state: GameState,
  appliedMove: Move,
  roll: DiceRoll,
): GameState {
  const grantedByRoll    = POWER_VALUES.has(roll.value)
  const grantedByCapture = appliedMove.type === 'capture'
  const hasExtraTurn     = grantedByRoll || grantedByCapture

  if (hasExtraTurn) {
    // Same player rolls again
    return {
      ...state,
      currentTurn: buildInitialTurn(state.players[state.currentPlayerIndex].color),
    }
  }

  return advanceToNextPlayer(state)
}

/**
 * Called when a player has no valid moves after rolling.
 * Never grants an extra turn for a pass.
 */
export function resolveForcedPass(state: GameState): GameState {
  return advanceToNextPlayer(state)
}

/**
 * Called when a player's roll grants an extra turn but they have
 * no available moves (e.g., all pieces are blocked or finished).
 * Still advances to the next player.
 */
export function resolveNoAvailableMoves(state: GameState): GameState {
  return advanceToNextPlayer(state)
}
