import dayjs from 'dayjs'
import { Countdown } from '@/types'

export function calculateCountdown(targetTime: string): Countdown {
  const now = dayjs()
  const target = dayjs(targetTime)
  
  if (target.isBefore(now)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0
    }
  }

  const diff = target.diff(now)
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)

  return {
    days,
    hours,
    minutes,
    seconds
  }
}

export function formatCountdown(countdown: Countdown): string {
  const parts: string[] = []
  
  if (countdown.days > 0) {
    parts.push(`${countdown.days}天`)
  }
  if (countdown.hours > 0 || parts.length > 0) {
    parts.push(`${String(countdown.hours).padStart(2, '0')}时`)
  }
  if (countdown.minutes > 0 || parts.length > 0) {
    parts.push(`${String(countdown.minutes).padStart(2, '0')}分`)
  }
  parts.push(`${String(countdown.seconds).padStart(2, '0')}秒`)

  return parts.join(' ')
}

export function isLocked(unlockTime: string): boolean {
  return dayjs().isBefore(dayjs(unlockTime))
}

export function getTimeUntilUnlock(unlockTime: string): string {
  const countdown = calculateCountdown(unlockTime)
  return formatCountdown(countdown)
}

export default {
  calculateCountdown,
  formatCountdown,
  isLocked,
  getTimeUntilUnlock
}
