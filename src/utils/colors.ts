import type { PlayerColor } from '@/types'

export const PLAYER_COLORS: Record<PlayerColor, {
  bg:      string
  border:  string
  text:    string
  fill:    string
  light:   string
  tailwind: string
}> = {
  red: {
    bg:       'bg-red-500',
    border:   'border-red-600',
    text:     'text-red-500',
    fill:     '#E53E3E',
    light:    '#FEB2B2',
    tailwind: 'red',
  },
  blue: {
    bg:       'bg-blue-500',
    border:   'border-blue-600',
    text:     'text-blue-500',
    fill:     '#3182CE',
    light:    '#BEE3F8',
    tailwind: 'blue',
  },
  green: {
    bg:       'bg-green-500',
    border:   'border-green-600',
    text:     'text-green-500',
    fill:     '#38A169',
    light:    '#C6F6D5',
    tailwind: 'green',
  },
  yellow: {
    bg:       'bg-yellow-400',
    border:   'border-yellow-500',
    text:     'text-yellow-500',
    fill:     '#D69E2E',
    light:    '#FEFCBF',
    tailwind: 'yellow',
  },
}

export function getPlayerColor(color: PlayerColor) {
  return PLAYER_COLORS[color]
}
