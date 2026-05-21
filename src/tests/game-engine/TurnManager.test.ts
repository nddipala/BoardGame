import { describe, it, expect } from 'vitest'
import { advanceToNextPlayer, resolveExtraTurn, buildInitialTurn } from '@/game-engine/TurnManager'
import { createInitialGameState } from '@/game-engine/GameStateFactory'
import { createDiceEngine } from '@/game-engine/DiceEngine'
import type { GameSetup, Move } from '@/types'

const SETUP: GameSetup = {
  mode: '2player',
  players: [
    { color: 'red',   name: 'Red',   type: 'human', enabled: true },
    { color: 'green', name: 'Green', type: 'human', enabled: true },
    { color: 'blue',  name: 'Blue',  type: 'ai', aiDifficulty: 'easy', enabled: false },
    { color: 'yellow',name: 'Yellow',type: 'ai', aiDifficulty: 'easy', enabled: false },
  ],
}

const engine = createDiceEngine()

describe('TurnManager', () => {
  it('advances to next player after normal move', () => {
    const state = createInitialGameState(SETUP)
    expect(state.currentPlayerIndex).toBe(0)

    const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed']) // 2 — no extra turn
    const move: Move = {
      pieceId: 'red-0', type: 'advance',
      fromPathPosition: 5, toPathPosition: 7, diceValue: 2,
    }

    const next = resolveExtraTurn(state, move, roll)
    expect(next.currentPlayerIndex).toBe(1)
    expect(next.currentTurn.playerColor).toBe('green')
  })

  it('grants extra turn on power roll (1)', () => {
    const state = createInitialGameState(SETUP)
    const roll  = engine.rollFixed(['open', 'closed', 'closed', 'closed']) // 1 — extra turn
    const move: Move = {
      pieceId: 'red-0', type: 'enter',
      fromPathPosition: -1, toPathPosition: 0, diceValue: 1,
    }
    const next = resolveExtraTurn(state, move, roll)
    // Same player should roll again
    expect(next.currentPlayerIndex).toBe(0)
    expect(next.currentTurn.phase).toBe('rolling')
  })

  it('grants extra turn on capture', () => {
    const state = createInitialGameState(SETUP)
    const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed']) // 2 — no extra turn normally
    const move: Move = {
      pieceId: 'red-0', type: 'capture',
      fromPathPosition: 3, toPathPosition: 5,
      capturedPieceId: 'green-0', diceValue: 2,
    }
    const next = resolveExtraTurn(state, move, roll)
    // Capture grants extra turn regardless of roll
    expect(next.currentPlayerIndex).toBe(0)
  })

  it('skips fully-finished players when advancing', () => {
    const state = createInitialGameState(SETUP)
    // Make green fully finished (shouldn't happen in early game, but test logic)
    state.players[1].finishedCount = 4
    const next = advanceToNextPlayer(state)
    // Should skip green (idx 1) and wrap back to red (idx 0)
    // In 2-player mode where both are needed, it wraps to 0 again
    // since green is finished
    expect(next.currentPlayerIndex).toBe(0)
  })

  it('buildInitialTurn sets phase to rolling', () => {
    const turn = buildInitialTurn('red')
    expect(turn.phase).toBe('rolling')
    expect(turn.roll).toBeNull()
    expect(turn.availableMoves).toHaveLength(0)
  })
})
