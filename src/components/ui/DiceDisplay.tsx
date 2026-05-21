/**
 * DiceDisplay — shows the 4 cowrie shells and the computed value.
 *
 * Each shell is rendered as an SVG circle:
 *   Open face (kauri):  light interior, visible opening
 *   Closed face (patta): dark, rounded
 *
 * Roll button triggers the roll animation.
 */

import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { DiceRoll, ShellFace } from '@/types'
import { cn } from '@/utils/cn'

interface ShellProps {
  face:      ShellFace
  animDelay: number
}

function CowrieShell({ face, animDelay }: ShellProps) {
  const isOpen = face === 'open'
  return (
    <motion.svg
      width={36} height={36}
      viewBox="0 0 36 36"
      initial={{ rotate: 0 }}
      animate={{ rotate: [0, 180, 360] }}
      transition={{ duration: 0.5, delay: animDelay, ease: 'easeOut' }}
    >
      {/* Shell body */}
      <ellipse
        cx={18} cy={18}
        rx={14} ry={10}
        fill={isOpen ? '#F5E6C8' : '#C8956C'}
        stroke="#8B6914"
        strokeWidth={1.5}
      />
      {/* Open face opening */}
      {isOpen && (
        <ellipse
          cx={18} cy={18}
          rx={9} ry={5}
          fill="#8B6914"
          opacity={0.7}
        />
      )}
      {/* Ribs */}
      {[12, 15, 18, 21, 24].map(x => (
        <line
          key={x}
          x1={x} y1={10}
          x2={x} y2={26}
          stroke={isOpen ? '#C8956C' : '#A07050'}
          strokeWidth={0.8}
          opacity={0.6}
        />
      ))}
    </motion.svg>
  )
}

interface DiceDisplayProps {
  roll:          DiceRoll | null
  isRolling:     boolean
  canRoll:       boolean
  onRoll:        () => void
  playerName:    string   // reserved for future tooltip display
  playerColor:   string   // reserved for future theming
}

const VALUE_LABELS: Record<number, string> = {
  1: '1',
  2: '2',
  3: '3',
  4: '4 (Chamma)',
  8: '8 (Ashta)',
}

export const DiceDisplay = memo(function DiceDisplay({
  roll,
  isRolling,
  canRoll,
  onRoll,
  playerName: _playerName,
  playerColor: _playerColor,
}: DiceDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      {/* Shells display */}
      <div className="flex gap-2">
        {(roll?.shells ?? Array(4).fill('closed')).map((face, i) => (
          <motion.div
            key={i}
            animate={isRolling ? {
              y: [0, -10, 0, -6, 0],
              rotate: [0, 45, -30, 15, 0],
            } : {}}
            transition={{
              duration: 0.5,
              delay: i * 0.08,
              ease: 'easeOut',
            }}
          >
            <CowrieShell
              face={face as ShellFace}
              animDelay={i * 0.08}
            />
          </motion.div>
        ))}
      </div>

      {/* Value display */}
      <AnimatePresence mode="wait">
        {roll && !isRolling && (
          <motion.div
            key={roll.value}
            initial={{ opacity: 0, scale: 0.5, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={cn(
              'text-4xl font-bold font-display px-4 py-1 rounded-lg',
              roll.grantsExtraTurn
                ? 'text-yellow-600 bg-yellow-100 border-2 border-yellow-400 shadow-lg'
                : 'text-gray-800 bg-white border border-gray-300'
            )}
          >
            {VALUE_LABELS[roll.value] ?? roll.value}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Roll button */}
      <motion.button
        onClick={onRoll}
        disabled={!canRoll || isRolling}
        className={cn(
          'px-8 py-3 rounded-xl font-display font-bold text-white text-lg',
          'transition-all duration-200 shadow-md',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          canRoll && !isRolling
            ? 'bg-amber-600 hover:bg-amber-700 active:scale-95 hover:shadow-lg'
            : 'bg-gray-400 cursor-not-allowed'
        )}
        whileHover={canRoll && !isRolling ? { scale: 1.05 } : {}}
        whileTap={canRoll && !isRolling ? { scale: 0.95 } : {}}
      >
        {isRolling ? (
          <span className="flex items-center gap-2">
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.5, ease: 'linear' }}
              style={{ display: 'inline-block' }}
            >
              ⟳
            </motion.span>
            Rolling…
          </span>
        ) : (
          'Throw Shells'
        )}
      </motion.button>

      {/* Extra turn badge */}
      <AnimatePresence>
        {roll?.grantsExtraTurn && !isRolling && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-sm font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full"
          >
            🎉 Extra Turn!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})
