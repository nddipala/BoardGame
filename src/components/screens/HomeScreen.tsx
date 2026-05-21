import { motion } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'

export function HomeScreen() {
  const goToSetup = useGameStore(s => s.goToSetup)

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #1a0a00 0%, #3d1a00 40%, #7a3c00 100%)' }}
    >
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center mb-12"
      >
        <h1
          className="text-7xl font-display font-bold text-yellow-400 mb-2"
          style={{ textShadow: '0 0 30px #FFD70088, 0 4px 8px #00000088' }}
        >
          Asta Chamma
        </h1>
        <p className="text-yellow-200 text-xl font-body tracking-widest opacity-80">
          THE ANCIENT GAME OF FATE
        </p>
        {/* Decorative shells */}
        <div className="flex justify-center gap-4 mt-6">
          {['🐚', '🐚', '🐚', '🐚'].map((shell, i) => (
            <motion.span
              key={i}
              className="text-2xl"
              animate={{ rotate: [0, 15, -10, 0], y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, delay: i * 0.3 }}
            >
              {shell}
            </motion.span>
          ))}
        </div>
      </motion.div>

      {/* Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="flex flex-col gap-4 w-64"
      >
        <motion.button
          onClick={goToSetup}
          className="w-full py-4 rounded-2xl bg-yellow-500 text-amber-900 font-display font-bold text-xl
                     shadow-lg hover:bg-yellow-400 transition-all duration-200"
          whileHover={{ scale: 1.05, boxShadow: '0 0 25px #FFD70066' }}
          whileTap={{ scale: 0.97 }}
        >
          ▶ New Game
        </motion.button>

        <motion.button
          className="w-full py-3 rounded-2xl border-2 border-yellow-500 text-yellow-300 font-display font-bold text-lg
                     hover:bg-yellow-500/10 transition-all duration-200"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={goToSetup}
        >
          📜 How to Play
        </motion.button>
      </motion.div>

      {/* Version */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-6 text-yellow-900 text-xs opacity-50"
      >
        v1.0.0 — Traditional South Indian Board Game
      </motion.p>
    </div>
  )
}
