import { describe, it, expect } from 'vitest'
import { createAIModule } from '@/ai/AIModule'
import { createInitialGameState } from '@/game-engine/GameStateFactory'
import { computeValidMoves } from '@/game-engine/MoveValidator'
import { createDiceEngine } from '@/game-engine/DiceEngine'
import { PLAYER_ENTRY_INDEX, POS_HOME_COL_BASE, POS_FINISHED } from '@/game-engine/BoardDefinition'
import type { GameSetup, Move } from '@/types'

const SETUP: GameSetup = {
  mode: '2player',
  players: [
    { color: 'red',   name: 'Red',   type: 'ai', aiDifficulty: 'medium', enabled: true },
    { color: 'green', name: 'Green', type: 'ai', aiDifficulty: 'medium', enabled: true },
    { color: 'blue',  name: 'Blue',  type: 'ai', aiDifficulty: 'easy', enabled: false },
    { color: 'yellow',name: 'Yellow',type: 'ai', aiDifficulty: 'easy', enabled: false },
  ],
}

const engine = createDiceEngine()

describe('AIModule', () => {
  describe('EasyAI', () => {
    it('returns a move from the available list', () => {
      const ai    = createAIModule('easy')
      const state = createInitialGameState(SETUP)
      state.players[0].pieces[0].pathPosition = PLAYER_ENTRY_INDEX['red']
      state.players[0].pieces[0].status = 'active'

      const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed'])
      const moves = computeValidMoves(state, roll)

      const decision = ai.decide(state, moves)
      expect(decision.move).not.toBeNull()
      expect(moves.some(m => m.pieceId === decision.move!.pieceId)).toBe(true)
    })

    it('returns null when no moves', () => {
      const ai    = createAIModule('easy')
      const state = createInitialGameState(SETUP)
      const decision = ai.decide(state, [])
      expect(decision.move).toBeNull()
    })
  })

  describe('MediumAI', () => {
    it('prefers a finish move over an advance move', () => {
      const ai    = createAIModule('medium')
      const state = createInitialGameState(SETUP)

      // Put piece almost home
      state.players[0].pieces[0].pathPosition = POS_HOME_COL_BASE + 4
      state.players[0].pieces[0].status = 'active'

      const finishMove: Move = {
        pieceId: 'red-0', type: 'finish',
        fromPathPosition: POS_HOME_COL_BASE + 4,
        toPathPosition: POS_FINISHED, diceValue: 1,
      }
      const advanceMove: Move = {
        pieceId: 'red-1', type: 'advance',
        fromPathPosition: 10, toPathPosition: 11, diceValue: 1,
      }
      state.players[0].pieces[1].pathPosition = 10
      state.players[0].pieces[1].status = 'active'

      const decision = ai.decide(state, [finishMove, advanceMove])
      expect(decision.move?.type).toBe('finish')
    })

    it('prefers a capture over a simple advance', () => {
      const ai    = createAIModule('medium')
      const state = createInitialGameState(SETUP)

      state.players[0].pieces[0].pathPosition = 5
      state.players[0].pieces[0].status = 'active'
      state.players[0].pieces[1].pathPosition = 10
      state.players[0].pieces[1].status = 'active'

      const captureMove: Move = {
        pieceId: 'red-0', type: 'capture',
        fromPathPosition: 5, toPathPosition: 7,
        capturedPieceId: 'green-0', diceValue: 2,
      }
      const advanceMove: Move = {
        pieceId: 'red-1', type: 'advance',
        fromPathPosition: 10, toPathPosition: 12, diceValue: 2,
      }

      const decision = ai.decide(state, [captureMove, advanceMove])
      expect(decision.move?.type).toBe('capture')
    })
  })

  describe('HardAI', () => {
    it('returns a valid move', () => {
      const ai    = createAIModule('hard')
      const state = createInitialGameState(SETUP)
      state.players[0].pieces[0].pathPosition = PLAYER_ENTRY_INDEX['red']
      state.players[0].pieces[0].status = 'active'

      const moves: Move[] = [{
        pieceId: 'red-0', type: 'advance',
        fromPathPosition: PLAYER_ENTRY_INDEX['red'],
        toPathPosition: (PLAYER_ENTRY_INDEX['red'] + 3) % 52,
        diceValue: 3,
      }]

      const decision = ai.decide(state, moves)
      expect(decision.move).not.toBeNull()
    })
  })
})
