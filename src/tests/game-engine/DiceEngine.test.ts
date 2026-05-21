import { describe, it, expect } from 'vitest'
import { createDiceEngine, POWER_VALUES, THEORETICAL_PROBABILITIES } from '@/game-engine/DiceEngine'

describe('DiceEngine', () => {
  describe('roll()', () => {
    it('returns a roll with exactly 4 shells', () => {
      const engine = createDiceEngine(42)
      const roll = engine.roll()
      expect(roll.shells).toHaveLength(4)
    })

    it('returns valid dice values (1,2,3,4,8 only)', () => {
      const engine = createDiceEngine(42)
      for (let i = 0; i < 100; i++) {
        const { value } = engine.roll()
        expect([1, 2, 3, 4, 8]).toContain(value)
      }
    })

    it('grants extra turn for 1, 4, 8', () => {
      const engine = createDiceEngine()
      // Force specific shell configs
      expect(engine.rollFixed(['open', 'closed', 'closed', 'closed']).grantsExtraTurn).toBe(true)  // 1
      expect(engine.rollFixed(['open', 'open', 'open', 'open']).grantsExtraTurn).toBe(true)        // 4
      expect(engine.rollFixed(['closed', 'closed', 'closed', 'closed']).grantsExtraTurn).toBe(true) // 8 (Ashta)
    })

    it('does NOT grant extra turn for 2 or 3', () => {
      const engine = createDiceEngine()
      expect(engine.rollFixed(['open', 'open', 'closed', 'closed']).grantsExtraTurn).toBe(false)   // 2
      expect(engine.rollFixed(['open', 'open', 'open', 'closed']).grantsExtraTurn).toBe(false)     // 3
    })

    it('grants entry on power values', () => {
      const engine = createDiceEngine()
      expect(engine.rollFixed(['open', 'closed', 'closed', 'closed']).grantsEntry).toBe(true)
      expect(engine.rollFixed(['open', 'open', 'closed', 'closed']).grantsEntry).toBe(false)
    })

    it('value = 8 when 0 shells open (Ashta)', () => {
      const engine = createDiceEngine()
      const roll = engine.rollFixed(['closed', 'closed', 'closed', 'closed'])
      expect(roll.value).toBe(8)
    })

    it('value = 4 when all 4 shells open (Chamma)', () => {
      const engine = createDiceEngine()
      const roll = engine.rollFixed(['open', 'open', 'open', 'open'])
      expect(roll.value).toBe(4)
    })
  })

  describe('simulate()', () => {
    it('returns probabilities summing to ~1', () => {
      const engine = createDiceEngine(999)
      const probs = engine.simulate(10000)
      const sum = Object.values(probs).reduce((a, b) => a + b, 0)
      expect(sum).toBeCloseTo(1, 1)
    })

    it('converges to theoretical probabilities with large N', () => {
      const engine = createDiceEngine(12345)
      const probs = engine.simulate(50000)
      // Allow 3% absolute error
      expect(Math.abs(probs[1] - THEORETICAL_PROBABILITIES[1])).toBeLessThan(0.03)
      expect(Math.abs(probs[2] - THEORETICAL_PROBABILITIES[2])).toBeLessThan(0.03)
      expect(Math.abs(probs[4] - THEORETICAL_PROBABILITIES[4])).toBeLessThan(0.03)
      expect(Math.abs(probs[8] - THEORETICAL_PROBABILITIES[8])).toBeLessThan(0.03)
    })
  })

  describe('POWER_VALUES', () => {
    it('contains exactly 1, 4, 8', () => {
      expect(POWER_VALUES.has(1)).toBe(true)
      expect(POWER_VALUES.has(4)).toBe(true)
      expect(POWER_VALUES.has(8)).toBe(true)
      expect(POWER_VALUES.has(2)).toBe(false)
      expect(POWER_VALUES.has(3)).toBe(false)
    })
  })
})
