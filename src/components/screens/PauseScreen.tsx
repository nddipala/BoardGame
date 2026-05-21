import { motion } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'

export function PauseScreen() {
  const { resumeGame, restartGame, goToSetup, undoMove, gameState } = useGameStore()
  const canUndo = (gameState?.stateSnapshots.length ?? 0) > 0

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.75)' }}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        className="bg-amber-50 rounded-3xl p-8 max-w-xs w-full mx-4 text-center shadow-2xl"
      >
        <h2 className="text-3xl font-display font-bold text-amber-900 mb-2">Paused</h2>
        <p className="text-gray-500 text-sm mb-6">Game is saved automatically</p>

        <div className="flex flex-col gap-3">
          <motion.button
            onClick={resumeGame}
            className="w-full py-3 bg-amber-700 text-white rounded-xl font-bold text-lg
                       hover:bg-amber-600 transition-colors"
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          >
            ▶ Resume
          </motion.button>

          <motion.button
            onClick={undoMove}
            disabled={!canUndo}
            className="w-full py-3 border-2 border-amber-400 text-amber-700 rounded-xl font-bold
                       hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            whileHover={canUndo ? { scale: 1.03 } : {}}
          >
            ↩ Undo Last Move
          </motion.button>

          <motion.button
            onClick={restartGame}
            className="w-full py-3 border-2 border-gray-300 text-gray-600 rounded-xl font-bold
                       hover:bg-gray-50 transition-colors"
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          >
            ↺ Restart Game
          </motion.button>

          <motion.button
            onClick={goToSetup}
            className="w-full py-3 text-gray-400 text-sm hover:text-gray-600 transition-colors"
          >
            ← Main Menu
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}
