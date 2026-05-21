import { describe, it, expect } from 'vitest'
import { checkWinCondition, applyWinIfAny, getRankings } from '@/game-engine/WinEngine'
import { createInitialGameState } from '@/game-engine/GameStateFactory'
import type { GameSetup } from '@/types'

const SETUP: GameSetup = {
  mode: '2player',
  players: [
    { color: 'red',   name: 'Red',   type: 'human', enabled: true },
    { color: 'green', name: 'Green', type: 'human', enabled: true },
    { color: 'blue',  name: 'Blue',  type: 'ai', aiDifficulty: 'easy', enabled: false },
    { color: 'yellow',name: 'Yellow',type: 'ai', aiDifficulty: 'easy', enabled: false },
  ],
}

describe('WinEngine', () => {
  it('returns null when no player has won', () => {
    const state = createInitialGameState(SETUP)
    expect(checkWinCondition(state)).toBeNull()
  })

  it('detects winner when all 4 pieces finished', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].finishedCount = 4
    state.players[0].pieces.forEach(p => { p.status = 'finished' })
    expect(checkWinCondition(state)).toBe('red')
  })

  it('applyWinIfAny sets status and winner', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].finishedCount = 4
    const next = applyWinIfAny(state)
    expect(next.status).toBe('finished')
    expect(next.winner).toBe('red')
  })

  it('does not modify state if no winner', () => {
    const state = createInitialGameState(SETUP)
    const next = applyWinIfAny(state)
    expect(next.status).toBe('playing')
    expect(next.winner).toBeNull()
  })

  it('getRankings orders by finishedCount descending', () => {
    const state = createInitialGameState(SETUP)
    state.players[0].finishedCount = 3
    state.players[1].finishedCount = 1
    const rankings = getRankings(state)
    expect(rankings[0].color).toBe('red')
    expect(rankings[1].color).toBe('green')
  })
})
