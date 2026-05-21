/**
 * PlayerFactory — creates initial Player objects for a new game.
 *
 * Design: factory functions over constructors so state is plain objects
 * (serializable, cloneable with spread, compatible with Immer/Zustand).
 *
 * 5×5 board note:
 *   All 4 pieces of a player start at the same corner cell. The UI renders
 *   them with visual offsets so they don't overlap.
 */

import type { Player, Piece, PlayerColor, PlayerSetup } from '@/types'
import { POS_HOME_BASE, HOME_BASE_CELLS } from './BoardDefinition'

export function createPiece(playerColor: PlayerColor, pieceIndex: number): Piece {
  return {
    id:           `${playerColor}-${pieceIndex}`,
    playerColor,
    pieceIndex,
    status:       'home',
    pathPosition: POS_HOME_BASE,
    // All 4 pieces share the same corner cell; the UI offsets them visually.
    cell:         HOME_BASE_CELLS[playerColor][pieceIndex],
  }
}

export function createPlayer(setup: PlayerSetup): Player {
  return {
    id:           setup.color,
    name:         setup.name,
    color:        setup.color,
    type:         setup.type,
    aiDifficulty: setup.aiDifficulty,
    pieces:       [0, 1, 2, 3].map(i => createPiece(setup.color, i)),
    finishedCount: 0,
    captureCount:  0,
    extraTurns:    0,
  }
}

export const DEFAULT_PLAYER_NAMES: Record<PlayerColor, string> = {
  red:    'Red',
  blue:   'Blue',
  green:  'Green',
  yellow: 'Yellow',
}

export const PLAYER_COLORS_2P: [PlayerColor, PlayerColor] = ['red', 'green']
export const PLAYER_COLORS_4P: [PlayerColor, PlayerColor, PlayerColor, PlayerColor] =
  ['red', 'blue', 'green', 'yellow']

/** Returns the player colors for the given game mode */
export function getColorsForMode(mode: '2player' | '4player'): PlayerColor[] {
  return mode === '2player' ? [...PLAYER_COLORS_2P] : [...PLAYER_COLORS_4P]
}
