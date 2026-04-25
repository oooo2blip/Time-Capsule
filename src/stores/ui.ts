import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUIStore = defineStore('ui', () => {
  const sidebarCollapsed = ref(false)
  const currentRoute = ref('/')
  const showAnimation = ref(true)
  const notificationBadge = ref(0)

  const isSealing = ref(false)
  const isUnlocking = ref(false)
  const sealingProgress = ref(0)
  const unlockingProgress = ref(0)

  const sidebarWidth = computed(() => sidebarCollapsed.value ? 64 : 200)

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setCurrentRoute(route: string) {
    currentRoute.value = route
  }

  function startSealingAnimation() {
    isSealing.value = true
    sealingProgress.value = 0
    
    const interval = setInterval(() => {
      sealingProgress.value += 5
      if (sealingProgress.value >= 100) {
        clearInterval(interval)
      }
    }, 50)
  }

  function finishSealingAnimation() {
    isSealing.value = false
    sealingProgress.value = 100
  }

  function startUnlockingAnimation() {
    isUnlocking.value = true
    unlockingProgress.value = 0
    
    const interval = setInterval(() => {
      unlockingProgress.value += 5
      if (unlockingProgress.value >= 100) {
        clearInterval(interval)
      }
    }, 50)
  }

  function finishUnlockingAnimation() {
    isUnlocking.value = false
    unlockingProgress.value = 100
  }

  function updateNotificationBadge(count: number) {
    notificationBadge.value = count
  }

  return {
    sidebarCollapsed,
    currentRoute,
    showAnimation,
    notificationBadge,
    isSealing,
    isUnlocking,
    sealingProgress,
    unlockingProgress,
    sidebarWidth,
    toggleSidebar,
    setCurrentRoute,
    startSealingAnimation,
    finishSealingAnimation,
    startUnlockingAnimation,
    finishUnlockingAnimation,
    updateNotificationBadge
  }
})
