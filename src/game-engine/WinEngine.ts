/**
 * WinEngine — checks win conditions after each move.
 *
 * Win condition: A player wins when all 4 of their pieces have reached
 * the center square (status === 'finished').
 *
 * The game ends immediately when a winner is found.
 */

import type { GameState, PlayerColor } from '@/types'

/**
 * Returns the winning player's color, or null if the game is still in progress.
 */
export function checkWinCondition(state: GameState): PlayerColor | null {
  for (const player of state.players) {
    if (player.finishedCount === 4) {
      return player.color
    }
  }
  return null
}

/**
 * Apply win condition to state — sets status to 'finished' and records the winner.
 * Returns the original state unchanged if no winner yet.
 */
export function applyWinIfAny(state: GameState): GameState {
  const winner = checkWinCondition(state)
  if (!winner) return state

  return {
    ...state,
    status: 'finished',
    winner,
  }
}

/**
 * Returns placement rankings (1st, 2nd, 3rd, 4th) based on
 * number of finished pieces.  Players with the same finishedCount
 * retain their original order.
 */
export function getRankings(
  state: GameState,
): Array<{ color: PlayerColor; rank: number }> {
  return [...state.players]
    .sort((a, b) => b.finishedCount - a.finishedCount)
    .map((player, i) => ({ color: player.color, rank: i + 1 }))
}
