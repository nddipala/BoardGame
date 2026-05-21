/**
 * App — top-level router.
 * Three screens: Home → Setup → Game
 */

import { AnimatePresence, motion } from 'framer-motion'
import { useGameStore } from '@/store/gameStore'
import { HomeScreen }  from '@/components/screens/HomeScreen'
import { SetupScreen } from '@/components/screens/SetupScreen'
import { GameScreen }  from '@/components/screens/GameScreen'

export function App() {
  const isSetupScreen = useGameStore(s => s.isSetupScreen)
  const gameState     = useGameStore(s => s.gameState)

  // Routing logic:
  // 1. No game and not setup → Home
  // 2. Setup screen (user wants to configure) → Setup
  // 3. Active game → Game
  const screen =
    gameState && !isSetupScreen ? 'game'
    : isSetupScreen            ? 'setup'
    : 'home'

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={screen}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      >
        {screen === 'home'  && <HomeScreen />}
        {screen === 'setup' && <SetupScreen />}
        {screen === 'game'  && <GameScreen />}
      </motion.div>
    </AnimatePresence>
  )
}
