import { describe, it, expect } from 'vitest'
import { applyMove, applyPassTurn, undoLastMove } from '@/game-engine/RuleEngine'
import { createInitialGameState }  from '@/game-engine/GameStateFactory'
import { createDiceEngine }        from '@/game-engine/DiceEngine'
import { PLAYER_ENTRY_INDEX, POS_HOME_BASE, POS_FINISHED, POS_HOME_COL_BASE } from '@/game-engine/BoardDefinition'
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

describe('RuleEngine — applyMove', () => {
  it('enters piece from home base to board', () => {
    const state = createInitialGameState(SETUP)
    state.currentTurn.roll = engine.rollFixed(['open', 'closed', 'closed', 'closed'])

    const move: Move = {
      pieceId:          'red-0',
      type:             'enter',
      fromPathPosition: POS_HOME_BASE,
      toPathPosition:   PLAYER_ENTRY_INDEX['red'],
      diceValue:        1,
    }

    const next = applyMove(state, move)
    const piece = next.players[0].pieces[0]
    expect(piece.status).toBe('active')
    expect(piece.pathPosition).toBe(PLAYER_ENTRY_INDEX['red'])
  })

  it('captures opponent and sends them to home base', () => {
    const state = createInitialGameState(SETUP)
    // Place opponent at position 5
    state.players[1].pieces[0].pathPosition = 5
    state.players[1].pieces[0].status = 'active'
    // Red piece 2 steps behind
    state.players[0].pieces[0].pathPosition = 3
    state.players[0].pieces[0].status = 'active'
    state.currentTurn.roll = engine.rollFixed(['open', 'open', 'closed', 'closed'])

    const move: Move = {
      pieceId:          'red-0',
      type:             'capture',
      fromPathPosition: 3,
      toPathPosition:   5,
      capturedPieceId:  'green-0',
      diceValue:        2,
    }

    const next = applyMove(state, move)
    const capturedPiece = next.players[1].pieces[0]
    expect(capturedPiece.status).toBe('home')
    expect(capturedPiece.pathPosition).toBe(POS_HOME_BASE)
    // Red's capture count increases
    expect(next.players[0].captureCount).toBe(1)
  })

  it('marks piece as finished when reaching center', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].pieces[0].pathPosition = POS_HOME_COL_BASE + 4
    state.players[0].pieces[0].status = 'active'
    state.currentTurn.roll = engine.rollFixed(['open', 'closed', 'closed', 'closed'])

    const move: Move = {
      pieceId:          'red-0',
      type:             'finish',
      fromPathPosition: POS_HOME_COL_BASE + 4,
      toPathPosition:   POS_FINISHED,
      diceValue:        1,
    }

    const next = applyMove(state, move)
    const piece = next.players[0].pieces[0]
    expect(piece.status).toBe('finished')
    expect(next.players[0].finishedCount).toBe(1)
  })

  it('records move in history', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].pieces[0].pathPosition = 5
    state.players[0].pieces[0].status = 'active'
    state.currentTurn.roll = engine.rollFixed(['open', 'open', 'closed', 'closed'])

    const move: Move = {
      pieceId: 'red-0', type: 'advance',
      fromPathPosition: 5, toPathPosition: 7, diceValue: 2,
    }

    const next = applyMove(state, move)
    expect(next.moveHistory).toHaveLength(1)
    expect(next.moveHistory[0].move).toEqual(move)
  })
})

describe('RuleEngine — undo', () => {
  it('restores previous state after undo', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].pieces[0].pathPosition = 5
    state.players[0].pieces[0].status = 'active'
    state.currentTurn.roll = engine.rollFixed(['open', 'open', 'closed', 'closed'])

    const move: Move = {
      pieceId: 'red-0', type: 'advance',
      fromPathPosition: 5, toPathPosition: 7, diceValue: 2,
    }

    const after = applyMove(state, move)
    const restored = undoLastMove(after)

    expect(restored).not.toBeNull()
    expect(restored!.players[0].pieces[0].pathPosition).toBe(5)
  })

  it('returns null if nothing to undo', () => {
    const state = createInitialGameState(SETUP)
    expect(undoLastMove(state)).toBeNull()
  })
})

describe('RuleEngine — pass turn', () => {
  it('records a history entry with null move on pass', () => {
    const state = createInitialGameState(SETUP)
    state.currentTurn.roll = engine.rollFixed(['open', 'open', 'closed', 'closed'])
    const next = applyPassTurn(state)
    expect(next.moveHistory).toHaveLength(1)
    expect(next.moveHistory[0].move).toBeNull()
  })
})
