<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="sealing-overlay" @click.self="handleClose">
        <div class="sealing-container animate-slideUp">
          <div class="sealing-content">
            <div class="capsule-animation">
              <div class="capsule-icon" :class="{ sealing: isSealing }">
                <el-icon :size="80">
                  <Timer />
                </el-icon>
              </div>
              <div class="seal-ring" :class="{ sealing: isSealing }">
                <div class="ring-outer"></div>
                <div class="ring-inner"></div>
              </div>
            </div>
            
            <h2 class="sealing-title">
              {{ isSealing ? '正在封存...' : '封存完成！' }}
            </h2>
            <p class="sealing-subtitle">
              {{ isSealing 
                ? `「${capsuleTitle}」正在被安全地封存到未来`
                : '你的时空胶囊已准备好，等待未来的你开启'
              }}
            </p>
            
            <el-progress 
              v-if="isSealing"
              :percentage="progress"
              :show-text="false"
              :stroke-width="6"
              class="sealing-progress"
            />
            
            <div class="sealing-info" v-if="!isSealing">
              <div class="info-item">
                <el-icon :size="24" color="var(--success-color)"><Check /></el-icon>
                <span>内容已加密</span>
              </div>
              <div class="info-item">
                <el-icon :size="24" color="var(--success-color)"><Check /></el-icon>
                <span>时间锁已激活</span>
              </div>
              <div class="info-item">
                <el-icon :size="24" color="var(--success-color)"><Check /></el-icon>
                <span>数据已安全存储</span>
              </div>
            </div>
            
            <div class="sealing-actions">
              <el-button 
                v-if="!isSealing"
                type="primary"
                size="large"
                @click="handleComplete"
              >
                完成
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { Timer, Check } from '@element-plus/icons-vue'
import { useUIStore } from '@/stores/ui'

const props = defineProps<{
  visible: boolean
  capsuleTitle: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'complete'): void
}>()

const uiStore = useUIStore()
const progress = ref(0)
const isSealing = ref(true)
let progressInterval: number | null = null

const startProgress = () => {
  progress.value = 0
  isSealing.value = true
  
  progressInterval = window.setInterval(() => {
    progress.value += 2
    if (progress.value >= 100) {
      progress.value = 100
      isSealing.value = false
      if (progressInterval) {
        clearInterval(progressInterval)
        progressInterval = null
      }
    }
  }, 50)
}

const stopProgress = () => {
  if (progressInterval) {
    clearInterval(progressInterval)
    progressInterval = null
  }
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    startProgress()
  } else {
    stopProgress()
  }
})

const handleClose = () => {
  if (!isSealing.value) {
    emit('update:visible', false)
  }
}

const handleComplete = () => {
  emit('update:visible', false)
  emit('complete')
}
</script>

<style scoped>
.sealing-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.sealing-container {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 48px 64px;
  max-width: 500px;
  text-align: center;
  box-shadow: var(--shadow-lg);
}

.capsule-animation {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
  height: 120px;
}

.capsule-icon {
  position: relative;
  z-index: 2;
  color: var(--primary-color);
  transition: all 0.5s ease;
  
  &.sealing {
    animation: pulse-glow 1.5s infinite;
  }
}

.seal-ring {
  position: absolute;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  opacity: 0;
  transition: all 0.5s ease;
  
  &.sealing {
    opacity: 1;
  }
  
  .ring-outer {
    position: absolute;
    width: 100%;
    height: 100%;
    border: 2px solid var(--primary-color);
    border-radius: 50%;
    animation: ring-pulse 2s infinite;
  }
  
  .ring-inner {
    position: absolute;
    width: 80%;
    height: 80%;
    top: 10%;
    left: 10%;
    border: 2px solid rgba(99, 102, 241, 0.5);
    border-radius: 50%;
    animation: ring-pulse 2s infinite 0.5s;
  }
}

@keyframes pulse-glow {
  0%, 100% {
    filter: drop-shadow(0 0 10px var(--primary-color));
  }
  50% {
    filter: drop-shadow(0 0 30px var(--primary-color));
  }
}

@keyframes ring-pulse {
  0% {
    transform: scale(0.8);
    opacity: 0.8;
  }
  50% {
    transform: scale(1);
    opacity: 0.4;
  }
  100% {
    transform: scale(0.8);
    opacity: 0.8;
  }
}

.sealing-title {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--text-primary);
}

.sealing-subtitle {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 32px;
  line-height: 1.6;
}

.sealing-progress {
  margin-bottom: 32px;
  
  :deep(.el-progress-bar__inner) {
    background: linear-gradient(90deg, var(--primary-color), #8b5cf6);
  }
}

.sealing-info {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 32px;
}

.info-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
}

.sealing-actions {
  display: flex;
  justify-content: center;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
