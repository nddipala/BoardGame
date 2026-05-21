/**
 * DiceEngine — simulates traditional Asta Chamma cowrie shell throws.
 *
 * Four shells, each landing either "open" (kauri face up = 1 point)
 * or "closed" (patta face down = 0 points).
 *
 * Score table:
 *   0 open → 8  (Ashta)  — extra turn + can enter
 *   1 open → 1           — extra turn + can enter
 *   2 open → 2
 *   3 open → 3
 *   4 open → 4  (Chamma) — extra turn + can enter
 *
 * Design notes:
 * - Pure functions only; no side effects.
 * - Seeded RNG support via `createDiceEngine(seed?)` for deterministic testing.
 * - The shell array is exposed so animations can render individual shells.
 */

import type { DiceRoll, DiceValue, ShellFace } from '@/types'

// ─── RNG ─────────────────────────────────────────────────────────────────────

/** Simple seeded LCG for deterministic testing */
function createLCG(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 0xFFFFFFFF
  }
}

type RNG = () => number

// ─── Core logic ──────────────────────────────────────────────────────────────

/**
 * Maps open-face count to Asta Chamma dice value.
 */
const OPEN_COUNT_TO_VALUE: Record<number, DiceValue> = {
  0: 8,
  1: 1,
  2: 2,
  3: 3,
  4: 4,
}

/**
 * Which values grant an extra turn AND allow piece entry.
 */
export const POWER_VALUES = new Set<DiceValue>([1, 4, 8])

/**
 * Rolls four cowrie shells using the provided RNG.
 */
function rollShells(rng: RNG): [ShellFace, ShellFace, ShellFace, ShellFace] {
  return [
    rng() < 0.5 ? 'open' : 'closed',
    rng() < 0.5 ? 'open' : 'closed',
    rng() < 0.5 ? 'open' : 'closed',
    rng() < 0.5 ? 'open' : 'closed',
  ]
}

function shellsToValue(shells: [ShellFace, ShellFace, ShellFace, ShellFace]): DiceValue {
  const openCount = shells.filter(s => s === 'open').length
  return OPEN_COUNT_TO_VALUE[openCount]
}

function buildRoll(shells: [ShellFace, ShellFace, ShellFace, ShellFace]): DiceRoll {
  const value = shellsToValue(shells)
  return {
    shells,
    value,
    grantsExtraTurn: POWER_VALUES.has(value),
    grantsEntry:     POWER_VALUES.has(value),
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface DiceEngine {
  /** Perform one cowrie shell roll */
  roll(): DiceRoll
  /** Roll with specific shell states (for testing or replays) */
  rollFixed(shells: [ShellFace, ShellFace, ShellFace, ShellFace]): DiceRoll
  /** Simulate N rolls and return probability distribution */
  simulate(n: number): Record<DiceValue, number>
}

/**
 * Factory: creates a dice engine with an optional seed.
 * Pass a seed for deterministic tests; omit for true randomness.
 */
export function createDiceEngine(seed?: number): DiceEngine {
  const rng: RNG = seed !== undefined ? createLCG(seed) : Math.random

  return {
    roll() {
      return buildRoll(rollShells(rng))
    },

    rollFixed(shells) {
      return buildRoll(shells)
    },

    simulate(n) {
      const counts: Record<DiceValue, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 8: 0 }
      for (let i = 0; i < n; i++) {
        const { value } = buildRoll(rollShells(rng))
        counts[value]++
      }
      const result = { ...counts }
      for (const k of Object.keys(result) as unknown as DiceValue[]) {
        result[k] = result[k] / n
      }
      return result
    },
  }
}

/** Default singleton engine using Math.random */
export const diceEngine = createDiceEngine()

/**
 * Probability of each value with fair shells:
 *   P(0 open) = C(4,0)*(0.5)^4 = 1/16  → value 8
 *   P(1 open) = C(4,1)*(0.5)^4 = 4/16  → value 1
 *   P(2 open) = C(4,2)*(0.5)^4 = 6/16  → value 2
 *   P(3 open) = C(4,3)*(0.5)^4 = 4/16  → value 3
 *   P(4 open) = C(4,4)*(0.5)^4 = 1/16  → value 4
 */
export const THEORETICAL_PROBABILITIES: Record<DiceValue, number> = {
  1: 4 / 16,
  2: 6 / 16,
  3: 4 / 16,
  4: 1 / 16,
  8: 1 / 16,
}
