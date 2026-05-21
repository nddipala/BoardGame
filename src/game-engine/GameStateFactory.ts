/**
 * GameStateFactory — constructs initial GameState from a GameSetup.
 */

import type { GameState, GameSetup } from '@/types'
import { createPlayer } from './PlayerFactory'
import { buildInitialTurn } from './TurnManager'

function generateId(): string {
  try {
    return crypto.randomUUID()
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36)
  }
}

/**
 * Creates a fresh GameState from a GameSetup.
 * The first enabled player in the setup goes first.
 */
export function createInitialGameState(setup: GameSetup): GameState {
  const activePlayers = setup.players
    .filter(p => p.enabled)
    .map(createPlayer)

  if (activePlayers.length < 2) {
    throw new Error('At least 2 players required')
  }

  const firstPlayer = activePlayers[0]

  return {
    id:                 generateId(),
    mode:               setup.mode,
    status:             'playing',
    players:            activePlayers,
    currentPlayerIndex: 0,
    currentTurn:        buildInitialTurn(firstPlayer.color),
    winner:             null,
    moveHistory:        [],
    stateSnapshots:     [],
    createdAt:          Date.now(),
    updatedAt:          Date.now(),
  }
}
