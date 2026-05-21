/**
 * PlayerPanel — shows a single player's status in the sidebar.
 * Displays: name, color, piece progress, score, active indicator.
 */

import { memo } from 'react'
import { motion } from 'framer-motion'
import type { Player } from '@/types'
import { PLAYER_COLORS } from '@/utils/colors'
import { cn } from '@/utils/cn'

interface PlayerPanelProps {
  player:    Player
  isActive:  boolean
  rank?:     number
}

function PieceProgress({ player }: { player: Player }) {
  return (
    <div className="flex gap-1 mt-1">
      {player.pieces.map(piece => (
        <div
          key={piece.id}
          className={cn(
            'w-4 h-4 rounded-full border',
            piece.status === 'finished'
              ? 'opacity-100'
              : piece.status === 'active'
              ? 'opacity-70'
              : 'opacity-25 border-dashed'
          )}
          style={{
            backgroundColor: piece.status !== 'home'
              ? PLAYER_COLORS[player.color].fill
              : 'transparent',
            borderColor: PLAYER_COLORS[player.color].fill,
          }}
          title={`Piece ${piece.pieceIndex + 1}: ${piece.status}`}
        />
      ))}
    </div>
  )
}

export const PlayerPanel = memo(function PlayerPanel({ player, isActive, rank }: PlayerPanelProps) {
  const colors = PLAYER_COLORS[player.color]

  return (
    <motion.div
      layout
      className={cn(
        'relative rounded-xl p-3 border-2 transition-all duration-300',
        isActive
          ? 'shadow-lg scale-[1.02]'
          : 'opacity-80'
      )}
      style={{
        borderColor:     isActive ? colors.fill : '#e5e7eb',
        backgroundColor: isActive ? colors.light + '88' : 'white',
      }}
      animate={isActive ? { y: [0, -2, 0] } : {}}
      transition={{ repeat: isActive ? Infinity : 0, duration: 2 }}
    >
      {/* Active indicator */}
      {isActive && (
        <motion.div
          className="absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center text-xs"
          style={{ backgroundColor: colors.fill }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 1 }}
        >
          ▶
        </motion.div>
      )}

      {/* Rank badge */}
      {rank !== undefined && (
        <div className="absolute top-2 right-3 text-xs text-gray-400 font-bold">
          #{rank}
        </div>
      )}

      {/* Color dot + name */}
      <div className="flex items-center gap-2 mb-1">
        <div
          className="w-4 h-4 rounded-full shadow-sm flex-shrink-0"
          style={{ backgroundColor: colors.fill }}
        />
        <span className="font-bold text-sm text-gray-800 truncate">
          {player.name}
        </span>
        {player.type === 'ai' && (
          <span className="text-xs bg-gray-200 text-gray-600 px-1 rounded ml-auto">
            AI {player.aiDifficulty?.[0].toUpperCase()}
          </span>
        )}
      </div>

      {/* Piece progress dots */}
      <PieceProgress player={player} />

      {/* Stats */}
      <div className="flex gap-3 mt-2 text-xs text-gray-500">
        <span title="Pieces home">
          🏠 {player.finishedCount}/4
        </span>
        <span title="Captures">
          ⚔️ {player.captureCount}
        </span>
      </div>
    </motion.div>
  )
})
