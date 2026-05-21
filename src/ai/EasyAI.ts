/**
 * EasyAI — random move selection.
 * Picks uniformly at random from all valid moves.
 * Models a beginner who makes no strategic decisions.
 */

import type { AIStrategy, AIDecision, GameState, Move } from '@/types'

export const EasyAI: AIStrategy = {
  chooseMove(_gameState: GameState, availableMoves: Move[]): AIDecision {
    if (availableMoves.length === 0) {
      return { move: null, reasoning: 'No moves available', score: 0 }
    }
    const move = availableMoves[Math.floor(Math.random() * availableMoves.length)]
    return {
      move,
      reasoning: `Random selection from ${availableMoves.length} moves`,
      score:     0,
    }
  },
}
