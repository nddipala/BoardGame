/**
 * GameScreen — the main game view for Asta Chamma (5×5 board).
 *
 * Layout:
 *   - Top bar:    "Asta Chamma" header + pause / undo controls
 *   - Left panel: player panels for players 1 & 2 (stacked vertically)
 *   - Center:     500×500 board, prominently shown on a dark-wood table
 *   - Right panel: players 3 & 4 (4P mode) + dice + turn info + move log
 *   - Overlays:   win screen, pause screen, notification toasts
 *
 * Mobile (<768 px): board on top, panels below, single column.
 */

import { useCallback, useMemo } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useGameStore }      from '@/store/gameStore'
import { BoardSVG, CELL_SIZE } from '@/components/board/BoardSVG'
import { AllPieces }           from '@/components/pieces/GamePiece'
import { DiceDisplay }         from '@/components/ui/DiceDisplay'
import { PlayerPanel }         from '@/components/ui/PlayerPanel'
import { NotificationToast }   from '@/components/ui/Notification'
import { WinScreen }           from '@/components/screens/WinScreen'
import { PauseScreen }         from '@/components/screens/PauseScreen'
import { getRankings }         from '@/game-engine/WinEngine'
import { SoundService }        from '@/services/SoundService'
import { PLAYER_COLORS }       from '@/utils/colors'

// Silence the unused-import warning — CELL_SIZE is re-exported for consumers
void CELL_SIZE

// ─── GameScreen ───────────────────────────────────────────────────────────────

export function GameScreen() {
  const gameState           = useGameStore(s => s.gameState)!
  const ui                  = useGameStore(s => s.ui)
  const settings            = useGameStore(s => s.settings)
  const rollDice            = useGameStore(s => s.rollDice)
  const selectMove          = useGameStore(s => s.selectMove)
  const selectPiece         = useGameStore(s => s.selectPiece)
  const pauseGame           = useGameStore(s => s.pauseGame)
  const undoMove            = useGameStore(s => s.undoMove)
  const dismissNotification = useGameStore(s => s.dismissNotification)

  const currentPlayer = gameState.players[gameState.currentPlayerIndex]
  const isHumanTurn   = currentPlayer.type === 'human' && gameState.status === 'playing'
  const canRoll       = isHumanTurn
                        && gameState.currentTurn.phase === 'rolling'
                        && !ui.isRolling

  // All pieces for rendering
  const allPieces = useMemo(
    () => gameState.players.flatMap(p => p.pieces),
    [gameState.players]
  )

  // Which pieces may be moved this turn
  const movablePieceIds = useMemo<Set<string>>(() => {
    if (!isHumanTurn || gameState.currentTurn.phase !== 'selecting-piece') {
      return new Set()
    }
    return new Set(gameState.currentTurn.availableMoves.map(m => m.pieceId))
  }, [isHumanTurn, gameState.currentTurn])

  const rankings    = useMemo(() => getRankings(gameState), [gameState])
  const activeColors = useMemo(() => gameState.players.map(p => p.color), [gameState.players])

  const canUndo = (gameState.stateSnapshots.length ?? 0) > 0

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleRoll = useCallback(() => {
    SoundService.play('dice', settings.soundEnabled)
    rollDice()
  }, [rollDice, settings.soundEnabled])

  const handlePieceClick = useCallback((pieceId: string) => {
    // If piece already selected — auto-execute if there's exactly one move
    if (ui.selectedPieceId === pieceId) {
      const moves = gameState.currentTurn.availableMoves.filter(m => m.pieceId === pieceId)
      if (moves.length === 1) {
        SoundService.play(
          moves[0].type === 'capture' ? 'capture' : 'move',
          settings.soundEnabled
        )
        selectMove(moves[0])
        return
      }
    }
    selectPiece(pieceId)
  }, [
    ui.selectedPieceId,
    gameState.currentTurn.availableMoves,
    selectPiece,
    selectMove,
    settings.soundEnabled,
  ])

  // Color swatch for current player accent
  const cpColors = PLAYER_COLORS[currentPlayer.color]

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: 'linear-gradient(160deg, #1A0A00 0%, #3B1F00 50%, #1A0A00 100%)',
      }}
    >
      {/* ── Top bar ──────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-5 py-2 border-b border-yellow-900/40"
              style={{ background: 'rgba(0,0,0,0.35)' }}>
        {/* Title — Telugu-inspired feel with serif + gold */}
        <div className="flex flex-col leading-none">
          <span
            className="font-bold tracking-widest text-xs uppercase"
            style={{ color: '#C8860A', letterSpacing: '0.2em' }}
          >
            ♟ Telugu Board Game
          </span>
          <h1
            className="font-bold text-2xl"
            style={{
              fontFamily: '"Palatino Linotype", Palatino, "Book Antiqua", serif',
              color: '#FFD700',
              textShadow: '0 1px 6px #8B4500, 0 0 20px #FFD70055',
            }}
          >
            Asta&nbsp;Chamma
          </h1>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={undoMove}
            disabled={!canUndo}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: canUndo ? 'rgba(180,100,0,0.45)' : 'rgba(80,40,0,0.25)',
              color: canUndo ? '#FFE0A0' : '#7A5020',
              border: '1px solid rgba(200,140,0,0.3)',
              cursor: canUndo ? 'pointer' : 'not-allowed',
            }}
            title="Undo last move"
          >
            ↩ Undo
          </button>
          <button
            onClick={pauseGame}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background: 'rgba(180,100,0,0.45)',
              color: '#FFE0A0',
              border: '1px solid rgba(200,140,0,0.3)',
            }}
            title="Pause game"
          >
            ⏸ Pause
          </button>
        </div>
      </header>

      {/* ── Main layout ──────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col lg:flex-row gap-4 p-4 overflow-auto items-start justify-center">

        {/* Left sidebar — players 1 & 2 */}
        <aside className="flex lg:flex-col gap-2 lg:gap-3 lg:w-44 flex-shrink-0 order-2 lg:order-1 w-full">
          {gameState.players.slice(0, 2).map(player => {
            const rank = rankings.find(r => r.color === player.color)?.rank
            return (
              <PlayerPanel
                key={player.color}
                player={player}
                isActive={player.color === currentPlayer.color}
                rank={rank}
              />
            )
          })}
        </aside>

        {/* Center — board */}
        <section className="flex-shrink-0 flex items-center justify-center order-1 lg:order-2">
          {/* Table felt surface */}
          <div
            className="rounded-2xl p-4 shadow-2xl"
            style={{
              background:
                'radial-gradient(ellipse at center, #2C1500 0%, #1A0900 80%)',
              boxShadow:
                '0 8px 40px rgba(0,0,0,0.8), inset 0 0 60px rgba(0,0,0,0.4)',
              border: '3px solid #5C3000',
            }}
          >
            <BoardSVG activeColors={activeColors}>
              <AllPieces
                pieces={allPieces}
                selectedPieceId={ui.selectedPieceId}
                movablePieceIds={movablePieceIds}
                onPieceClick={handlePieceClick}
              />
            </BoardSVG>
          </div>
        </section>

        {/* Right sidebar — players 3 & 4 + dice + log */}
        <aside className="flex lg:flex-col gap-2 lg:gap-3 lg:w-52 flex-shrink-0 order-3 w-full">

          {/* Players 3 & 4 (visible in 4P mode) */}
          {gameState.players.slice(2).map(player => {
            const rank = rankings.find(r => r.color === player.color)?.rank
            return (
              <PlayerPanel
                key={player.color}
                player={player}
                isActive={player.color === currentPlayer.color}
                rank={rank}
              />
            )
          })}

          {/* ── Dice + turn panel ──────────────────────────────────────────── */}
          <div
            className="rounded-2xl p-4 shadow-xl"
            style={{
              background: 'linear-gradient(145deg, #FFFBF0, #FFF3CC)',
              border: `2px solid ${cpColors.fill}`,
              boxShadow: `0 4px 20px ${cpColors.fill}44`,
            }}
          >
            {/* Current player indicator */}
            <div className="text-center mb-3">
              <p className="text-xs uppercase tracking-widest text-gray-400 font-semibold">
                Current Turn
              </p>
              <div className="flex items-center justify-center gap-2 mt-1">
                <div
                  className="w-4 h-4 rounded-full shadow"
                  style={{ backgroundColor: cpColors.fill }}
                />
                <p
                  className="font-bold text-xl"
                  style={{
                    fontFamily: '"Palatino Linotype", Palatino, serif',
                    color: '#3A1A00',
                  }}
                >
                  {currentPlayer.name}
                </p>
              </div>
              {currentPlayer.type === 'ai' && (
                <p className="text-xs text-gray-400 mt-0.5 italic">AI is thinking…</p>
              )}
            </div>

            {/* Dice display */}
            <DiceDisplay
              roll={gameState.currentTurn.roll}
              isRolling={ui.isRolling}
              canRoll={canRoll}
              onRoll={handleRoll}
              playerName={currentPlayer.name}
              playerColor={currentPlayer.color}
            />

            {/* Phase hint */}
            <p className="text-center text-xs text-gray-400 mt-3 italic">
              {gameState.currentTurn.phase === 'rolling'          && 'Throw the cowrie shells'}
              {gameState.currentTurn.phase === 'selecting-piece'  && 'Select a piece to move'}
              {gameState.currentTurn.phase === 'animating'        && 'Moving piece…'}
              {gameState.currentTurn.phase === 'done'             && 'Turn complete'}
            </p>
          </div>

          {/* ── Mini move log ──────────────────────────────────────────────── */}
          {gameState.moveHistory.length > 0 && (
            <div
              className="rounded-xl p-3 text-xs max-h-32 overflow-y-auto"
              style={{
                background: 'rgba(0,0,0,0.30)',
                border: '1px solid rgba(200,140,0,0.2)',
                color: '#D4A040',
              }}
            >
              <p
                className="font-bold uppercase mb-1"
                style={{ fontSize: 10, color: '#FFD700', letterSpacing: '0.12em' }}
              >
                Recent Moves
              </p>
              {[...gameState.moveHistory].reverse().slice(0, 6).map((entry, i) => (
                <div
                  key={i}
                  className="py-0.5 border-b last:border-0"
                  style={{ borderColor: 'rgba(200,140,0,0.15)' }}
                >
                  <span
                    className="capitalize font-semibold"
                    style={{ color: PLAYER_COLORS[entry.playerColor].light }}
                  >
                    {entry.playerColor}
                  </span>
                  {' '}rolled <strong>{entry.roll.value}</strong>
                  {entry.move ? ` → ${entry.move.type}` : ' (pass)'}
                </div>
              ))}
            </div>
          )}
        </aside>
      </main>

      {/* ── Overlays ────────────────────────────────────────────────────────── */}
      <NotificationToast
        notification={ui.notification}
        onDismiss={dismissNotification}
      />

      <AnimatePresence>
        {ui.showPauseScreen && <PauseScreen />}
      </AnimatePresence>

      <AnimatePresence>
        {ui.showWinScreen && <WinScreen gameState={gameState} />}
      </AnimatePresence>
    </div>
  )
}
