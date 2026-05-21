import { describe, it, expect } from 'vitest'
import { computeValidMoves } from '@/game-engine/MoveValidator'
import { createInitialGameState } from '@/game-engine/GameStateFactory'
import { createDiceEngine } from '@/game-engine/DiceEngine'
import type { GameSetup, GameState } from '@/types'
import { PLAYER_ENTRY_INDEX } from '@/game-engine/BoardDefinition'

const TWO_PLAYER_SETUP: GameSetup = {
  mode: '2player',
  players: [
    { color: 'red',   name: 'Red',   type: 'human', enabled: true },
    { color: 'green', name: 'Green', type: 'human', enabled: true },
    { color: 'blue',  name: 'Blue',  type: 'ai', aiDifficulty: 'easy', enabled: false },
    { color: 'yellow',name: 'Yellow',type: 'ai', aiDifficulty: 'easy', enabled: false },
  ],
}

function freshState(): GameState {
  return createInitialGameState(TWO_PLAYER_SETUP)
}

const engine = createDiceEngine()

describe('MoveValidator — entry moves', () => {
  it('allows entering on roll of 1', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['open', 'closed', 'closed', 'closed']) // value=1
    const moves = computeValidMoves(state, roll)
    const enterMoves = moves.filter(m => m.type === 'enter')
    expect(enterMoves.length).toBeGreaterThan(0)
  })

  it('allows entering on roll of 4 (Chamma)', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['open', 'open', 'open', 'open']) // value=4
    const moves = computeValidMoves(state, roll)
    const enterMoves = moves.filter(m => m.type === 'enter')
    expect(enterMoves.length).toBeGreaterThan(0)
  })

  it('allows entering on roll of 8 (Ashta)', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['closed', 'closed', 'closed', 'closed']) // value=8
    const moves = computeValidMoves(state, roll)
    const enterMoves = moves.filter(m => m.type === 'enter')
    expect(enterMoves.length).toBeGreaterThan(0)
  })

  it('does NOT allow entering on roll of 2', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed']) // value=2
    const moves = computeValidMoves(state, roll)
    // All pieces are in home base, no active pieces → no moves
    expect(moves.filter(m => m.type === 'enter')).toHaveLength(0)
    expect(moves).toHaveLength(0)
  })

  it('does NOT allow entering on roll of 3', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['open', 'open', 'open', 'closed']) // value=3
    const moves = computeValidMoves(state, roll)
    expect(moves).toHaveLength(0)
  })
})

describe('MoveValidator — advance moves', () => {
  it('generates advance moves for active pieces', () => {
    const state = freshState()
    // Manually put red piece 0 on the board
    state.players[0].pieces[0].pathPosition = PLAYER_ENTRY_INDEX['red']
    state.players[0].pieces[0].status = 'active'

    const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed']) // value=2
    const moves = computeValidMoves(state, roll)
    const advanceMoves = moves.filter(m => m.type === 'advance')
    expect(advanceMoves.length).toBeGreaterThan(0)
    // Piece should move 2 steps from entry
    expect(advanceMoves[0].toPathPosition).toBe((PLAYER_ENTRY_INDEX['red'] + 2) % 52)
  })
})

describe('MoveValidator — capture moves', () => {
  it('generates capture move when landing on opponent piece on unsafe square', () => {
    const state = freshState()
    // Red piece at position 5 (not safe)
    state.players[0].pieces[0].pathPosition = 5
    state.players[0].pieces[0].status = 'active'
    // Green piece 2 steps behind (at position 3)
    state.players[1].pieces[0].pathPosition = 3
    state.players[1].pieces[0].status = 'active'

    // Adjust current player to green (index 1)
    state.currentPlayerIndex = 1
    state.currentTurn.playerColor = 'green'

    const roll  = engine.rollFixed(['open', 'open', 'closed', 'closed']) // value=2
    const moves = computeValidMoves(state, roll)
    const captureMoves = moves.filter(m => m.type === 'capture')
    expect(captureMoves.length).toBeGreaterThan(0)
    expect(captureMoves[0].capturedPieceId).toBe('red-0')
  })

  it('does NOT capture on safe squares', () => {
    const state = freshState()
    // Red piece at safe position 0
    state.players[0].pieces[0].pathPosition = 0  // safe index
    state.players[0].pieces[0].status = 'active'
    // Green at position 51 (1 step behind pos 0)
    state.players[1].pieces[0].pathPosition = 51
    state.players[1].pieces[0].status = 'active'

    state.currentPlayerIndex = 1
    state.currentTurn.playerColor = 'green'

    const roll  = engine.rollFixed(['open', 'closed', 'closed', 'closed']) // value=1
    const moves = computeValidMoves(state, roll)
    const captureMoves = moves.filter(m => m.type === 'capture')
    expect(captureMoves).toHaveLength(0)
  })
})

describe('MoveValidator — no moves available', () => {
  it('returns empty array when only home pieces and non-power roll', () => {
    const state = freshState()
    const roll  = engine.rollFixed(['open', 'open', 'open', 'closed']) // value=3
    const moves = computeValidMoves(state, roll)
    expect(moves).toHaveLength(0)
  })
})
