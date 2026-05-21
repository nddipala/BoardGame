import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Notification as NotificationType } from '@/types'
import { cn } from '@/utils/cn'

const TYPE_STYLES = {
  info:        'bg-blue-100 border-blue-400 text-blue-800',
  success:     'bg-green-100 border-green-400 text-green-800',
  warning:     'bg-yellow-100 border-yellow-400 text-yellow-800',
  capture:     'bg-red-100 border-red-400 text-red-800',
  'extra-turn': 'bg-amber-100 border-amber-400 text-amber-800',
}

interface NotificationProps {
  notification: NotificationType | null
  onDismiss:    () => void
}

export function NotificationToast({ notification, onDismiss }: NotificationProps) {
  useEffect(() => {
    if (!notification) return
    const timer = setTimeout(onDismiss, notification.duration)
    return () => clearTimeout(timer)
  }, [notification, onDismiss])

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0,   scale: 1 }}
          exit={  { opacity: 0, y: -10,  scale: 0.95 }}
          className={cn(
            'fixed top-4 left-1/2 -translate-x-1/2 z-50',
            'px-6 py-3 rounded-xl border-2 shadow-lg font-bold text-sm',
            'cursor-pointer select-none',
            TYPE_STYLES[notification.type]
          )}
          onClick={onDismiss}
        >
          {notification.message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
