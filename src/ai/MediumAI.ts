/**
 * MediumAI — rule-based strategy using heuristic move scoring.
 * Always picks the highest-scored move. No lookahead.
 * Introduces 10% random noise to avoid being perfectly predictable.
 */

import type { AIStrategy, AIDecision, GameState, Move } from '@/types'
import { scoreMove } from './MoveScorer'

const NOISE_FACTOR = 0.1

export const MediumAI: AIStrategy = {
  chooseMove(gameState: GameState, availableMoves: Move[]): AIDecision {
    if (availableMoves.length === 0) {
      return { move: null, reasoning: 'No moves available', score: 0 }
    }

    const scored = availableMoves.map(move => ({
      move,
      score: scoreMove(move, gameState) * (1 + (Math.random() - 0.5) * NOISE_FACTOR * 2),
    }))

    scored.sort((a, b) => b.score - a.score)
    const best = scored[0]

    return {
      move:      best.move,
      reasoning: `Heuristic score ${best.score.toFixed(0)} (type: ${best.move.type})`,
      score:     best.score,
    }
  },
}
