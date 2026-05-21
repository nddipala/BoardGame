/**
 * AIModule — selects the right strategy and executes AI turns.
 *
 * Usage:
 *   const ai = createAIModule('hard')
 *   const decision = ai.decide(gameState, availableMoves)
 */

import type { AIDifficulty, AIDecision, AIStrategy, GameState, Move } from '@/types'
import { EasyAI }   from './EasyAI'
import { MediumAI } from './MediumAI'
import { HardAI }   from './HardAI'

const STRATEGIES: Record<AIDifficulty, AIStrategy> = {
  easy:   EasyAI,
  medium: MediumAI,
  hard:   HardAI,
}

export interface AIModule {
  difficulty: AIDifficulty
  decide(state: GameState, availableMoves: Move[]): AIDecision
  setDifficulty(d: AIDifficulty): void
}

export function createAIModule(difficulty: AIDifficulty = 'medium'): AIModule {
  let strategy = STRATEGIES[difficulty]

  return {
    difficulty,
    decide(state: GameState, moves: Move[]): AIDecision {
      return strategy.chooseMove(state, moves)
    },
    setDifficulty(d: AIDifficulty) {
      this.difficulty = d
      strategy = STRATEGIES[d]
    },
  }
}

/** Singleton map so each AI player has their own module */
const aiModules = new Map<string, AIModule>()

export function getAIModuleForPlayer(playerId: string, difficulty: AIDifficulty): AIModule {
  if (!aiModules.has(playerId)) {
    aiModules.set(playerId, createAIModule(difficulty))
  }
  return aiModules.get(playerId)!
}

export function clearAIModules() {
  aiModules.clear()
}
