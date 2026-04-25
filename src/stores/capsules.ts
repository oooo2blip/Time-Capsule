import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Capsule, CapsuleStatus, MoodTag, Media } from '@/types'

export const useCapsulesStore = defineStore('capsules', () => {
  const capsules = ref<Capsule[]>([])
  const currentCapsule = ref<Capsule | null>(null)
  const currentMedia = ref<Media[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  const capsulesByStatus = computed(() => {
    const groups: Record<CapsuleStatus, Capsule[]> = {
      draft: [],
      sealed: [],
      unlocked: [],
      archived: []
    }
    
    capsules.value.forEach(capsule => {
      groups[capsule.status].push(capsule)
    })
    
    return groups
  })

  const draftCapsules = computed(() => capsulesByStatus.value.draft)
  const sealedCapsules = computed(() => capsulesByStatus.value.sealed)
  const unlockedCapsules = computed(() => capsulesByStatus.value.unlocked)
  const archivedCapsules = computed(() => capsulesByStatus.value.archived)

  async function fetchAllCapsules() {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:getAll')
      capsules.value = result as Capsule[]
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取胶囊列表失败'
    } finally {
      loading.value = false
    }
  }

  async function fetchCapsule(id: string) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:get', id)
      currentCapsule.value = result as Capsule | null
      return currentCapsule.value
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取胶囊详情失败'
      return null
    } finally {
      loading.value = false
    }
  }

  async function fetchMedia(capsuleId: string) {
    try {
      const result = await window.electronAPI.invoke('capsule:getMedia', capsuleId)
      currentMedia.value = result as Media[]
      return currentMedia.value
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取媒体文件失败'
      return []
    }
  }

  async function createCapsule(data: {
    title: string
    content: string
    unlockTime: string
    mood: MoodTag
  }) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:create', data)
      const newCapsule = result as Capsule
      capsules.value.unshift(newCapsule)
      return newCapsule
    } catch (e) {
      error.value = e instanceof Error ? e.message : '创建胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function updateCapsule(capsule: Capsule) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:update', capsule)
      const updatedCapsule = result as Capsule
      const index = capsules.value.findIndex(c => c.id === updatedCapsule.id)
      if (index !== -1) {
        capsules.value[index] = updatedCapsule
      }
      return updatedCapsule
    } catch (e) {
      error.value = e instanceof Error ? e.message : '更新胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function sealCapsule(capsuleId: string) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:seal', capsuleId)
      const sealedCapsule = result as Capsule
      const index = capsules.value.findIndex(c => c.id === sealedCapsule.id)
      if (index !== -1) {
        capsules.value[index] = sealedCapsule
      }
      if (currentCapsule.value?.id === sealedCapsule.id) {
        currentCapsule.value = sealedCapsule
      }
      return sealedCapsule
    } catch (e) {
      error.value = e instanceof Error ? e.message : '封存胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function unlockCapsule(capsuleId: string) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:unlock', capsuleId)
      const unlockedCapsule = result as Capsule
      const index = capsules.value.findIndex(c => c.id === unlockedCapsule.id)
      if (index !== -1) {
        capsules.value[index] = unlockedCapsule
      }
      if (currentCapsule.value?.id === unlockedCapsule.id) {
        currentCapsule.value = unlockedCapsule
      }
      return unlockedCapsule
    } catch (e) {
      error.value = e instanceof Error ? e.message : '解锁胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function archiveCapsule(capsuleId: string) {
    loading.value = true
    error.value = null
    
    try {
      const result = await window.electronAPI.invoke('capsule:archive', capsuleId)
      const archivedCapsule = result as Capsule
      const index = capsules.value.findIndex(c => c.id === archivedCapsule.id)
      if (index !== -1) {
        capsules.value[index] = archivedCapsule
      }
      return archivedCapsule
    } catch (e) {
      error.value = e instanceof Error ? e.message : '归档胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function deleteCapsule(capsuleId: string) {
    loading.value = true
    error.value = null
    
    try {
      await window.electronAPI.invoke('capsule:delete', capsuleId)
      capsules.value = capsules.value.filter(c => c.id !== capsuleId)
      if (currentCapsule.value?.id === capsuleId) {
        currentCapsule.value = null
      }
    } catch (e) {
      error.value = e instanceof Error ? e.message : '删除胶囊失败'
      throw e
    } finally {
      loading.value = false
    }
  }

  function setCurrentCapsule(capsule: Capsule | null) {
    currentCapsule.value = capsule
  }

  function clearCurrentCapsule() {
    currentCapsule.value = null
    currentMedia.value = []
  }

  return {
    capsules,
    currentCapsule,
    currentMedia,
    loading,
    error,
    capsulesByStatus,
    draftCapsules,
    sealedCapsules,
    unlockedCapsules,
    archivedCapsules,
    fetchAllCapsules,
    fetchCapsule,
    fetchMedia,
    createCapsule,
    updateCapsule,
    sealCapsule,
    unlockCapsule,
    archiveCapsule,
    deleteCapsule,
    setCurrentCapsule,
    clearCurrentCapsule
  }
})
