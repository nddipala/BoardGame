// ─── Player Identity ──────────────────────────────────────────────────────────

export type PlayerColor = 'red' | 'blue' | 'green' | 'yellow'
export type PlayerType  = 'human' | 'ai'
export type AIDifficulty = 'easy' | 'medium' | 'hard'
export type GameMode   = '2player' | '4player'

// ─── Board Coordinates ────────────────────────────────────────────────────────

/** Logical (row, col) on the 15×15 grid backing the SVG board */
export interface Cell {
  row: number
  col: number
}

/** Every square type on the board */
export type SquareType =
  | 'path'       // normal traversable square
  | 'safe'       // cannot be captured here
  | 'home-entry' // the square just before a player's home column
  | 'home-col'   // the colored home column squares
  | 'home-base'  // the starting pen (holding area before entry)
  | 'center'     // the winning center square

export interface BoardSquare {
  id: string
  cell: Cell
  type: SquareType
  isSafe: boolean
  /** Which player color owns this square (home-col, home-base, center) */
  ownerColor?: PlayerColor
  /** Position index in the global path (0-55), -1 if not on global path */
  pathIndex: number
}

// ─── Piece ────────────────────────────────────────────────────────────────────

export type PieceStatus = 'home' | 'active' | 'finished'

export interface Piece {
  id: string            // e.g. "red-0", "blue-2"
  playerColor: PlayerColor
  pieceIndex: number    // 0-3
  status: PieceStatus
  /** Global path position (0-55). -1 = in home base. 56 = finished (center) */
  pathPosition: number
  /** Visual position for animation smoothing */
  cell: Cell
}

// ─── Dice ─────────────────────────────────────────────────────────────────────

/** The four possible shell outcomes */
export type ShellFace = 'open' | 'closed'

export interface DiceRoll {
  shells: [ShellFace, ShellFace, ShellFace, ShellFace]
  /** Computed value: 1,2,3,4,8 */
  value: DiceValue
  grantsExtraTurn: boolean
  grantsEntry: boolean
}

export type DiceValue = 1 | 2 | 3 | 4 | 8

// ─── Player ───────────────────────────────────────────────────────────────────

export interface Player {
  id: string
  name: string
  color: PlayerColor
  type: PlayerType
  aiDifficulty?: AIDifficulty
  pieces: Piece[]
  /** Number of pieces that have reached center */
  finishedCount: number
  /** Total captures made this game */
  captureCount: number
  /** Extra turns pending */
  extraTurns: number
}

// ─── Turn ─────────────────────────────────────────────────────────────────────

export type TurnPhase =
  | 'waiting'         // not this player's turn
  | 'rolling'         // player must roll dice
  | 'selecting-piece' // player must choose which piece to move
  | 'animating'       // piece is moving (no input)
  | 'done'            // turn complete

export interface Turn {
  playerColor: PlayerColor
  phase: TurnPhase
  roll: DiceRoll | null
  /** Available moves given current roll — populated after rolling */
  availableMoves: Move[]
  /** Move that was selected */
  selectedMove: Move | null
}

// ─── Move ─────────────────────────────────────────────────────────────────────

export type MoveType =
  | 'enter'     // move piece from home-base onto the board
  | 'advance'   // move piece forward
  | 'enter-home-col' // move into home column
  | 'finish'    // move piece to center
  | 'capture'   // land on opponent and send them home

export interface Move {
  pieceId: string
  type: MoveType
  fromPathPosition: number  // -1 if entering
  toPathPosition: number    // 56 if finishing
  capturedPieceId?: string  // if type === 'capture'
  diceValue: DiceValue
}

// ─── Game State ───────────────────────────────────────────────────────────────

export type GameStatus = 'setup' | 'playing' | 'paused' | 'finished'

export interface GameState {
  id: string
  mode: GameMode
  status: GameStatus
  players: Player[]
  currentTurn: Turn
  /** Index into players[] of the current player */
  currentPlayerIndex: number
  /** Winner color, set when status === 'finished' */
  winner: PlayerColor | null
  /** Full history of moves for undo */
  moveHistory: HistoryEntry[]
  /** Snapshots for undo support — last 10 states */
  stateSnapshots: Omit<GameState, 'stateSnapshots'>[]
  createdAt: number
  updatedAt: number
}

// ─── History ──────────────────────────────────────────────────────────────────

export interface HistoryEntry {
  turnNumber: number
  playerColor: PlayerColor
  roll: DiceRoll
  move: Move | null   // null if no valid move was available
  timestamp: number
}

// ─── Match (across multiple games) ───────────────────────────────────────────

export interface MatchRecord {
  id: string
  players: { color: PlayerColor; name: string; type: PlayerType }[]
  winner: PlayerColor
  duration: number  // ms
  moveCount: number
  captureCount: number
  completedAt: number
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface GameSettings {
  soundEnabled: boolean
  animationSpeed: 'slow' | 'normal' | 'fast'
  showMoveHints: boolean
  confirmMoves: boolean
  aiThinkingDelay: number  // ms
}

// ─── UI State ─────────────────────────────────────────────────────────────────

export interface UIState {
  selectedPieceId: string | null
  highlightedCells: string[]   // square IDs to highlight
  isRolling: boolean
  isAnimating: boolean
  showWinScreen: boolean
  showPauseScreen: boolean
  showSettings: boolean
  notification: Notification | null
}

export interface Notification {
  message: string
  type: 'info' | 'success' | 'warning' | 'capture' | 'extra-turn'
  duration: number
}

// ─── Setup ────────────────────────────────────────────────────────────────────

export interface PlayerSetup {
  color: PlayerColor
  name: string
  type: PlayerType
  aiDifficulty?: AIDifficulty
  enabled: boolean
}

export interface GameSetup {
  mode: GameMode
  players: PlayerSetup[]
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export interface AIDecision {
  move: Move | null
  reasoning: string  // for debugging / display
  score: number
}

export interface AIStrategy {
  chooseMove(gameState: GameState, availableMoves: Move[]): AIDecision
}
