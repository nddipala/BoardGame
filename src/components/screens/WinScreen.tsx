import { motion } from 'framer-motion'
import type { GameState } from '@/types'
import { PLAYER_COLORS } from '@/utils/colors'
import { useGameStore } from '@/store/gameStore'
import { getRankings } from '@/game-engine/WinEngine'

interface WinScreenProps {
  gameState: GameState
}

export function WinScreen({ gameState }: WinScreenProps) {
  const restartGame = useGameStore(s => s.restartGame)
  const goToSetup   = useGameStore(s => s.goToSetup)
  const winner      = gameState.players.find(p => p.color === gameState.winner)!
  const rankings    = getRankings(gameState)
  const winColors   = PLAYER_COLORS[winner.color]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.85)' }}
    >
      {/* Confetti particles */}
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-3 h-3 rounded-full"
          style={{
            backgroundColor: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'][i % 5],
            left:  `${Math.random() * 100}%`,
            top:   '-20px',
          }}
          animate={{
            y: ['0vh', '110vh'],
            x: [0, (Math.random() - 0.5) * 200],
            rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)],
          }}
          transition={{
            duration: 2.5 + Math.random() * 2,
            delay:    Math.random() * 1,
            repeat:   Infinity,
          }}
        />
      ))}

      <motion.div
        initial={{ scale: 0.5, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="bg-amber-50 rounded-3xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl"
        style={{ border: `4px solid ${winColors.fill}` }}
      >
        {/* Trophy */}
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="text-6xl mb-3"
        >
          🏆
        </motion.div>

        <h2 className="text-4xl font-display font-bold text-amber-900 mb-1">
          {winner.name} Wins!
        </h2>
        <p className="text-lg mb-4" style={{ color: winColors.fill }}>
          {winner.color.charAt(0).toUpperCase() + winner.color.slice(1)} Player
        </p>

        {/* Stats */}
        <div className="bg-amber-100 rounded-xl p-3 mb-4 text-sm text-left">
          <div className="flex justify-between py-1">
            <span className="text-gray-600">Total Moves</span>
            <span className="font-bold">{gameState.moveHistory.length}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-600">Captures</span>
            <span className="font-bold">{winner.captureCount}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-gray-600">Duration</span>
            <span className="font-bold">
              {Math.floor((Date.now() - gameState.createdAt) / 60000)}m
            </span>
          </div>
        </div>

        {/* Rankings */}
        <div className="mb-6">
          {rankings.map(({ color, rank }) => {
            const player = gameState.players.find(p => p.color === color)!
            const pColors = PLAYER_COLORS[color]
            return (
              <div key={color} className="flex items-center gap-2 py-1 text-sm">
                <span className="w-6 text-center font-bold text-gray-500">#{rank}</span>
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: pColors.fill }} />
                <span className="font-medium flex-1 text-left">{player.name}</span>
                <span className="text-gray-400">{player.finishedCount}/4 ★</span>
              </div>
            )
          })}
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <motion.button
            onClick={restartGame}
            className="flex-1 py-3 bg-amber-700 text-white rounded-xl font-bold hover:bg-amber-600 transition-colors"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            ↺ Rematch
          </motion.button>
          <motion.button
            onClick={goToSetup}
            className="flex-1 py-3 border-2 border-amber-700 text-amber-700 rounded-xl font-bold hover:bg-amber-50 transition-colors"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            ← Setup
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}
