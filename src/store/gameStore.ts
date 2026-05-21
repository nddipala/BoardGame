/**
 * gameStore — Zustand store that orchestrates the game engine.
 *
 * This is the ONLY place that calls game engine functions.
 * React components NEVER import from /game-engine directly.
 *
 * Architecture:
 *   Components → dispatch actions (rollDice, selectMove, etc.)
 *   Store actions → call pure engine functions
 *   Store → emits new state → components re-render
 *
 * Persistence: game state is saved to localStorage on every update.
 */

import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'

import type {
  GameState,
  GameSetup,
  Move,
  UIState,
  GameSettings,
  MatchRecord,
} from '@/types'
import { createInitialGameState }        from '@/game-engine/GameStateFactory'
import { diceEngine }                    from '@/game-engine/DiceEngine'
import { computeValidMoves }             from '@/game-engine/MoveValidator'
import { applyMove, applyPassTurn, undoLastMove } from '@/game-engine/RuleEngine'
import { resolveExtraTurn, resolveNoAvailableMoves } from '@/game-engine/TurnManager'
import { applyWinIfAny }                 from '@/game-engine/WinEngine'
import { getAIModuleForPlayer, clearAIModules } from '@/ai/AIModule'

// ─── Persistence helpers ──────────────────────────────────────────────────────

const STORAGE_KEY = 'asta-chamma-state'

function loadPersistedState(): Partial<GameStoreState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Partial<GameStoreState>
  } catch {
    return {}
  }
}

function persistState(state: Partial<GameStoreState>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      gameState:    state.gameState,
      matchHistory: state.matchHistory,
      settings:     state.settings,
    }))
  } catch {
    // Ignore storage errors (private browsing, quota exceeded)
  }
}

// ─── Default UI state ─────────────────────────────────────────────────────────

const DEFAULT_UI: UIState = {
  selectedPieceId:  null,
  highlightedCells: [],
  isRolling:        false,
  isAnimating:      false,
  showWinScreen:    false,
  showPauseScreen:  false,
  showSettings:     false,
  notification:     null,
}

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled:     true,
  animationSpeed:   'normal',
  showMoveHints:    true,
  confirmMoves:     false,
  aiThinkingDelay:  600,
}

// ─── Store shape ──────────────────────────────────────────────────────────────

export interface GameStoreState {
  gameState:    GameState | null
  ui:           UIState
  settings:     GameSettings
  matchHistory: MatchRecord[]
  isSetupScreen: boolean

  // ── Actions ────────────────────────────────────────────────────────────────
  startGame:     (setup: GameSetup) => void
  rollDice:      () => void
  selectMove:    (move: Move) => void
  undoMove:      () => void
  pauseGame:     () => void
  resumeGame:    () => void
  restartGame:   () => void
  goToSetup:     () => void
  updateSettings:(partial: Partial<GameSettings>) => void
  selectPiece:   (pieceId: string | null) => void
  dismissNotification: () => void
  triggerAITurn: () => void
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useGameStore = create<GameStoreState>()(
  subscribeWithSelector((set, get) => {
    const persisted = loadPersistedState()

    return {
      gameState:     persisted.gameState    ?? null,
      ui:            DEFAULT_UI,
      settings:      persisted.settings     ?? DEFAULT_SETTINGS,
      matchHistory:  persisted.matchHistory ?? [],
      isSetupScreen: !persisted.gameState,

      // ── startGame ───────────────────────────────────────────────────────────
      startGame(setup) {
        clearAIModules()
        const gameState = createInitialGameState(setup)

        set({
          gameState,
          ui: DEFAULT_UI,
          isSetupScreen: false,
        })

        persistState(get())

        // Immediately trigger AI if first player is AI
        const firstPlayer = gameState.players[0]
        if (firstPlayer.type === 'ai') {
          setTimeout(() => get().triggerAITurn(), get().settings.aiThinkingDelay)
        }
      },

      // ── rollDice ────────────────────────────────────────────────────────────
      rollDice() {
        const { gameState, ui, settings } = get()
        if (!gameState || gameState.status !== 'playing') return
        if (gameState.currentTurn.phase !== 'rolling') return
        if (ui.isRolling || ui.isAnimating) return

        set(s => ({ ui: { ...s.ui, isRolling: true } }))

        // Simulate roll animation delay
        const rollDelay = settings.animationSpeed === 'fast' ? 300
                        : settings.animationSpeed === 'slow' ? 900 : 600

        setTimeout(() => {
          const roll = diceEngine.roll()
          const validMoves = computeValidMoves(gameState, roll)

          let next: GameState = {
            ...gameState,
            currentTurn: {
              ...gameState.currentTurn,
              phase:          validMoves.length > 0 ? 'selecting-piece' : 'done',
              roll,
              availableMoves: validMoves,
            },
          }

          set(s => ({
            gameState: next,
            ui: {
              ...s.ui,
              isRolling: false,
              notification: buildRollNotification(roll, validMoves.length),
            },
          }))

          persistState(get())

          // If no moves — auto-advance
          if (validMoves.length === 0) {
            setTimeout(() => {
              const current = get().gameState!
              const passed = applyPassTurn(current)
              const advanced = resolveNoAvailableMoves(passed)
              set({ gameState: advanced })
              persistState(get())
              const st = get()
              if (st.gameState) {
                const cp = st.gameState.players[st.gameState.currentPlayerIndex]
                if (cp.type === 'ai' && st.gameState.status === 'playing') {
                  setTimeout(() => get().triggerAITurn(), st.settings.aiThinkingDelay)
                }
              }
            }, 1200)
          }
        }, rollDelay)
      },

      // ── selectMove ──────────────────────────────────────────────────────────
      selectMove(move) {
        const { gameState, settings } = get()
        if (!gameState || gameState.status !== 'playing') return
        if (gameState.currentTurn.phase !== 'selecting-piece') return

        const roll = gameState.currentTurn.roll!

        set(s => ({
          ui: { ...s.ui, isAnimating: true, selectedPieceId: null, highlightedCells: [] },
        }))

        const animDelay = settings.animationSpeed === 'fast' ? 200
                        : settings.animationSpeed === 'slow' ? 800 : 450

        setTimeout(() => {
          const afterMove  = applyMove(gameState, move)
          const afterWin   = applyWinIfAny(afterMove)
          const afterTurn  = afterWin.status === 'finished'
            ? afterWin
            : resolveExtraTurn(afterWin, move, roll)

          set(s => ({
            gameState: afterTurn,
            ui: {
              ...s.ui,
              isAnimating: false,
              showWinScreen: afterTurn.status === 'finished',
              notification: buildMoveNotification(move),
            },
          }))

          if (afterTurn.status === 'finished') {
            recordMatchResult(afterTurn, get)
          }

          persistState(get())

          if (afterTurn.status === 'playing') {
            triggerAIIfNeeded()
          }
        }, animDelay)

        function triggerAIIfNeeded() {
          const st = get()
          if (!st.gameState) return
          const cp = st.gameState.players[st.gameState.currentPlayerIndex]
          if (cp.type === 'ai' && st.gameState.status === 'playing') {
            setTimeout(() => get().triggerAITurn(), st.settings.aiThinkingDelay)
          }
        }
      },

      // ── triggerAITurn ───────────────────────────────────────────────────────
      triggerAITurn() {
        const { gameState, settings } = get()
        if (!gameState || gameState.status !== 'playing') return
        const currentPlayer = gameState.players[gameState.currentPlayerIndex]
        if (currentPlayer.type !== 'ai') return
        if (gameState.currentTurn.phase !== 'rolling') return

        // AI rolls
        const roll = diceEngine.roll()
        const validMoves = computeValidMoves(gameState, roll)

        if (validMoves.length === 0) {
          // No moves — pass
          const passed   = applyPassTurn({ ...gameState, currentTurn: { ...gameState.currentTurn, roll, phase: 'done', availableMoves: [] } })
          const advanced = resolveNoAvailableMoves(passed)
          set({ gameState: advanced })
          persistState(get())
          scheduleAIIfNeeded()
          return
        }

        // AI chooses move
        const aiModule = getAIModuleForPlayer(
          currentPlayer.id,
          currentPlayer.aiDifficulty ?? 'medium'
        )
        const stateWithRoll: GameState = {
          ...gameState,
          currentTurn: { ...gameState.currentTurn, roll, phase: 'selecting-piece', availableMoves: validMoves },
        }
        const decision = aiModule.decide(stateWithRoll, validMoves)

        if (!decision.move) {
          const advanced = resolveNoAvailableMoves(stateWithRoll)
          set({ gameState: advanced })
          persistState(get())
          scheduleAIIfNeeded()
          return
        }

        set({
          gameState: stateWithRoll,
          ui: { ...get().ui, isAnimating: true },
        })

        const animDelay = settings.animationSpeed === 'fast' ? 200
                        : settings.animationSpeed === 'slow' ? 800 : 450

        setTimeout(() => {
          const afterMove = applyMove(stateWithRoll, decision.move!)
          const afterWin  = applyWinIfAny(afterMove)
          const afterTurn = afterWin.status === 'finished'
            ? afterWin
            : resolveExtraTurn(afterWin, decision.move!, roll)

          set(s => ({
            gameState: afterTurn,
            ui: {
              ...s.ui,
              isAnimating: false,
              showWinScreen: afterTurn.status === 'finished',
              notification: buildMoveNotification(decision.move!),
            },
          }))

          if (afterTurn.status === 'finished') {
            recordMatchResult(afterTurn, get)
          }

          persistState(get())
          scheduleAIIfNeeded()
        }, animDelay)

        function scheduleAIIfNeeded() {
          const st = get()
          if (!st.gameState) return
          const cp = st.gameState.players[st.gameState.currentPlayerIndex]
          if (cp.type === 'ai' && st.gameState.status === 'playing') {
            setTimeout(() => get().triggerAITurn(), st.settings.aiThinkingDelay)
          }
        }
      },

      // ── undoMove ────────────────────────────────────────────────────────────
      undoMove() {
        const { gameState } = get()
        if (!gameState) return
        const prev = undoLastMove(gameState)
        if (!prev) return
        set({ gameState: prev, ui: { ...get().ui, selectedPieceId: null, highlightedCells: [] } })
        persistState(get())
      },

      // ── pause / resume ──────────────────────────────────────────────────────
      pauseGame() {
        const { gameState } = get()
        if (!gameState || gameState.status !== 'playing') return
        set(s => ({
          gameState: { ...gameState, status: 'paused' },
          ui: { ...s.ui, showPauseScreen: true },
        }))
        persistState(get())
      },

      resumeGame() {
        const { gameState } = get()
        if (!gameState || gameState.status !== 'paused') return
        set(s => ({
          gameState: { ...gameState, status: 'playing' },
          ui: { ...s.ui, showPauseScreen: false },
        }))
        // Re-trigger AI if needed
        const cp = gameState.players[gameState.currentPlayerIndex]
        if (cp.type === 'ai') {
          setTimeout(() => get().triggerAITurn(), get().settings.aiThinkingDelay)
        }
      },

      // ── restartGame ─────────────────────────────────────────────────────────
      restartGame() {
        const { gameState } = get()
        if (!gameState) return
        // Re-create game with same player setup but fresh state
        const setup: GameSetup = {
          mode: gameState.mode,
          players: gameState.players.map(p => ({
            color:        p.color,
            name:         p.name,
            type:         p.type,
            aiDifficulty: p.aiDifficulty,
            enabled:      true,
          })),
        }
        get().startGame(setup)
      },

      // ── goToSetup ────────────────────────────────────────────────────────────
      goToSetup() {
        set({ isSetupScreen: true, gameState: null, ui: DEFAULT_UI })
        localStorage.removeItem(STORAGE_KEY)
      },

      // ── updateSettings ───────────────────────────────────────────────────────
      updateSettings(partial) {
        set(s => ({ settings: { ...s.settings, ...partial } }))
        persistState(get())
      },

      // ── selectPiece (UI) ─────────────────────────────────────────────────────
      selectPiece(pieceId) {
        const { gameState, settings } = get()
        if (!gameState) return

        if (!pieceId) {
          set(s => ({ ui: { ...s.ui, selectedPieceId: null, highlightedCells: [] } }))
          return
        }

        const moves = gameState.currentTurn.availableMoves.filter(m => m.pieceId === pieceId)
        const highlightedCells = settings.showMoveHints
          ? moves.map(m => m.toPathPosition.toString())
          : []

        set(s => ({ ui: { ...s.ui, selectedPieceId: pieceId, highlightedCells } }))
      },

      // ── dismissNotification ──────────────────────────────────────────────────
      dismissNotification() {
        set(s => ({ ui: { ...s.ui, notification: null } }))
      },
    }
  })
)

// ─── Private helpers ──────────────────────────────────────────────────────────

function buildRollNotification(roll: import('@/types').DiceRoll, moveCount: number) {
  if (roll.grantsExtraTurn) {
    return {
      message:  `${roll.value === 8 ? 'Ashta' : 'Chamma'}! Extra turn!`,
      type:     'extra-turn' as const,
      duration: 2000,
    }
  }
  if (moveCount === 0) {
    return {
      message:  `Rolled ${roll.value} — no moves available`,
      type:     'info' as const,
      duration: 1500,
    }
  }
  return null
}

function buildMoveNotification(move: Move) {
  if (move.type === 'capture') {
    return { message: 'Captured!', type: 'capture' as const, duration: 1800 }
  }
  if (move.type === 'finish') {
    return { message: 'Piece home!', type: 'success' as const, duration: 2000 }
  }
  return null
}

function recordMatchResult(
  state: GameState,
  get: () => GameStoreState
) {
  if (!state.winner) return
  const record: MatchRecord = {
    id:           Math.random().toString(36).slice(2),
    players:      state.players.map(p => ({ color: p.color, name: p.name, type: p.type })),
    winner:       state.winner,
    duration:     Date.now() - state.createdAt,
    moveCount:    state.moveHistory.length,
    captureCount: state.players.reduce((sum, p) => sum + p.captureCount, 0),
    completedAt:  Date.now(),
  }
  const current = get()
  const history = [record, ...current.matchHistory].slice(0, 50)
  useGameStore.setState({ matchHistory: history })
}
