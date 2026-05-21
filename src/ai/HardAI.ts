/**
 * HardAI — heuristic scoring with 1-ply Monte Carlo simulation lookahead.
 *
 * For each available move it:
 *   1. Scores the move immediately (like MediumAI)
 *   2. Simulates N random opponent replies to estimate a state-value delta
 *   3. Combines both scores
 *
 * Full minimax with cowrie shells would be O(5^depth * moves^depth) — too slow
 * without alpha-beta pruning and a transposition table. The MC approach gives
 * strong play cheaply and scales to the time budget.
 *
 * Lookahead simulations: 20 per candidate move (configurable).
 */

import type { AIStrategy, AIDecision, GameState, Move } from '@/types'
import { scoreMove } from './MoveScorer'
import { applyMove } from '@/game-engine/RuleEngine'
import { computeValidMoves } from '@/game-engine/MoveValidator'
import { createDiceEngine } from '@/game-engine/DiceEngine'
import { advanceToNextPlayer } from '@/game-engine/TurnManager'

const SIMULATIONS_PER_MOVE = 20
const DISCOUNT = 0.7  // future reward discounted vs immediate

const sim = createDiceEngine()

export const HardAI: AIStrategy = {
  chooseMove(gameState: GameState, availableMoves: Move[]): AIDecision {
    if (availableMoves.length === 0) {
      return { move: null, reasoning: 'No moves available', score: 0 }
    }

    let bestMove: Move | null = null
    let bestScore = -Infinity

    for (const move of availableMoves) {
      const immediateScore = scoreMove(move, gameState)
      const futureScore = estimateFutureScore(gameState, move)
      const total = immediateScore + DISCOUNT * futureScore

      if (total > bestScore) {
        bestScore = total
        bestMove = move
      }
    }

    return {
      move:      bestMove,
      reasoning: `MC lookahead score ${bestScore.toFixed(0)}`,
      score:     bestScore,
    }
  },
}

/**
 * After applying `move`, simulate random opponent responses and
 * return the average score difference for us vs opponents.
 */
function estimateFutureScore(state: GameState, move: Move): number {
  let totalDelta = 0

  for (let i = 0; i < SIMULATIONS_PER_MOVE; i++) {
    try {
      const stateAfterMove = applyMove(state, move)
      const stateAfterTurn = advanceToNextPlayer(stateAfterMove)

      // Simulate one random opponent move
      const roll = sim.roll()
      const opponentMoves = computeValidMoves(stateAfterTurn, roll)

      if (opponentMoves.length === 0) {
        totalDelta += 50  // opponent had no moves — good for us
        continue
      }

      const randomOpponentMove = opponentMoves[Math.floor(Math.random() * opponentMoves.length)]

      // Score from OUR perspective (negative if opponent gains)
      const opponentScore = scoreMove(randomOpponentMove, stateAfterTurn)
      totalDelta -= opponentScore * 0.5  // partial credit: opponent isn't always worst case
    } catch {
      // Guard against any edge-case state errors in simulation
    }
  }

  return totalDelta / SIMULATIONS_PER_MOVE
}
