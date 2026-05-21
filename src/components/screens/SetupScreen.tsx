/**
 * SetupScreen — game configuration UI.
 * Allows players to choose mode (2P/4P), player types (Human/AI), AI difficulty, and names.
 */

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import type { GameMode, PlayerSetup, AIDifficulty } from '@/types'
import { useGameStore } from '@/store/gameStore'
import { PLAYER_COLORS } from '@/utils/colors'
import { cn } from '@/utils/cn'

const DEFAULT_SETUPS: Record<GameMode, PlayerSetup[]> = {
  '2player': [
    { color: 'red',    name: 'Player 1', type: 'human', enabled: true },
    { color: 'green',  name: 'Player 2', type: 'human', enabled: true },
    { color: 'blue',   name: 'Blue',     type: 'ai', aiDifficulty: 'medium', enabled: false },
    { color: 'yellow', name: 'Yellow',   type: 'ai', aiDifficulty: 'medium', enabled: false },
  ],
  '4player': [
    { color: 'red',    name: 'Player 1', type: 'human', enabled: true },
    { color: 'blue',   name: 'Player 2', type: 'human', enabled: true },
    { color: 'green',  name: 'Player 3', type: 'human', enabled: true },
    { color: 'yellow', name: 'Player 4', type: 'human', enabled: true },
  ],
}

interface PlayerRowProps {
  setup:    PlayerSetup
  disabled: boolean
  onChange: (s: PlayerSetup) => void
}

function PlayerRow({ setup, disabled, onChange }: PlayerRowProps) {
  const colors = PLAYER_COLORS[setup.color]

  return (
    <motion.div
      layout
      className={cn(
        'rounded-xl border-2 p-4 transition-all',
        setup.enabled ? 'opacity-100' : 'opacity-40',
        disabled ? 'pointer-events-none' : ''
      )}
      style={{ borderColor: setup.enabled ? colors.fill : '#e5e7eb' }}
    >
      {/* Color label + enable toggle */}
      <div className="flex items-center gap-3 mb-3">
        <div className="w-5 h-5 rounded-full" style={{ backgroundColor: colors.fill }} />
        <span className="font-bold capitalize" style={{ color: colors.fill }}>
          {setup.color}
        </span>
        {!disabled && (
          <label className="ml-auto flex items-center gap-2 cursor-pointer">
            <span className="text-xs text-gray-500">Enable</span>
            <input
              type="checkbox"
              checked={setup.enabled}
              onChange={e => onChange({ ...setup, enabled: e.target.checked })}
              className="w-4 h-4 rounded"
            />
          </label>
        )}
      </div>

      {setup.enabled && (
        <div className="flex flex-col gap-2">
          {/* Name */}
          <input
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
            style={{ '--tw-ring-color': colors.fill } as React.CSSProperties}
            value={setup.name}
            maxLength={16}
            placeholder="Player name"
            onChange={e => onChange({ ...setup, name: e.target.value })}
          />

          {/* Human / AI toggle */}
          <div className="flex gap-2">
            {(['human', 'ai'] as const).map(type => (
              <button
                key={type}
                onClick={() => onChange({ ...setup, type, aiDifficulty: type === 'ai' ? (setup.aiDifficulty ?? 'medium') : undefined })}
                className={cn(
                  'flex-1 py-1.5 rounded-lg text-sm font-bold transition-all',
                  setup.type === type
                    ? 'text-white shadow-md'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                )}
                style={setup.type === type ? { backgroundColor: colors.fill } : {}}
              >
                {type === 'human' ? '👤 Human' : '🤖 AI'}
              </button>
            ))}
          </div>

          {/* AI Difficulty */}
          {setup.type === 'ai' && (
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
              value={setup.aiDifficulty ?? 'medium'}
              onChange={e => onChange({ ...setup, aiDifficulty: e.target.value as AIDifficulty })}
            >
              <option value="easy">Easy — Random</option>
              <option value="medium">Medium — Strategic</option>
              <option value="hard">Hard — Advanced</option>
            </select>
          )}
        </div>
      )}
    </motion.div>
  )
}

export function SetupScreen() {
  const startGame = useGameStore(s => s.startGame)
  const [mode, setMode]       = useState<GameMode>('2player')
  const [players, setPlayers] = useState<PlayerSetup[]>(DEFAULT_SETUPS['2player'])

  function handleModeChange(newMode: GameMode) {
    setMode(newMode)
    setPlayers(DEFAULT_SETUPS[newMode])
  }

  function handlePlayerChange(index: number, setup: PlayerSetup) {
    setPlayers(prev => prev.map((p, i) => (i === index ? setup : p)))
  }

  function handleStart() {
    const enabledPlayers = players.filter(p => p.enabled)
    if (enabledPlayers.length < 2) {
      alert('At least 2 players must be enabled.')
      return
    }
    startGame({ mode, players })
  }

  const enabledCount = players.filter(p => p.enabled).length

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, #1a0a00 0%, #3d1a00 40%, #7a3c00 100%)' }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-amber-50 rounded-3xl p-6 w-full max-w-lg shadow-2xl"
      >
        <h2 className="text-3xl font-display font-bold text-amber-900 text-center mb-6">
          Game Setup
        </h2>

        {/* Mode selector */}
        <div className="flex gap-3 mb-6">
          {(['2player', '4player'] as const).map(m => (
            <button
              key={m}
              onClick={() => handleModeChange(m)}
              className={cn(
                'flex-1 py-3 rounded-xl font-bold text-sm transition-all',
                mode === m
                  ? 'bg-amber-700 text-white shadow-md'
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              )}
            >
              {m === '2player' ? '2 Players' : '4 Players'}
            </button>
          ))}
        </div>

        {/* Player setups */}
        <div className="flex flex-col gap-3 mb-6">
          {players.map((setup, i) => (
            <PlayerRow
              key={setup.color}
              setup={setup}
              disabled={mode === '2player' && i >= 2}
              onChange={s => handlePlayerChange(i, s)}
            />
          ))}
        </div>

        {/* Start button */}
        <motion.button
          onClick={handleStart}
          disabled={enabledCount < 2}
          className={cn(
            'w-full py-4 rounded-2xl font-display font-bold text-xl text-white',
            'transition-all duration-200 shadow-lg',
            enabledCount >= 2
              ? 'bg-amber-700 hover:bg-amber-600'
              : 'bg-gray-400 cursor-not-allowed'
          )}
          whileHover={enabledCount >= 2 ? { scale: 1.02 } : {}}
          whileTap={enabledCount >= 2 ? { scale: 0.98 } : {}}
        >
          Start Game →
        </motion.button>
      </motion.div>
    </div>
  )
}
