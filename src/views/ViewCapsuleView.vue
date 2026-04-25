<template>
  <div class="view-capsule-view">
    <div class="page-header">
      <div>
        <el-button text @click="goBack" class="back-btn">
          <el-icon><ArrowLeft /></el-icon>
          返回
        </el-button>
        <h1 class="page-title">{{ capsule?.title || '加载中...' }}</h1>
      </div>
      <div class="header-actions">
        <span class="status-badge" :class="capsule?.status">
          {{ statusText }}
        </span>
        <el-button 
          v-if="capsule?.status === 'unlocked'"
          type="warning"
          @click="handleArchive"
        >
          <el-icon><Collection /></el-icon>
          归档
        </el-button>
      </div>
    </div>
    
    <div class="page-content" v-if="capsule">
      <div class="capsule-content">
        <div class="content-header">
          <div class="meta-row">
            <div class="meta-item">
              <el-icon color="var(--text-muted)"><Calendar /></el-icon>
              <span class="meta-label">创建时间:</span>
              <span class="meta-value">{{ formatDate(capsule.createdAt) }}</span>
            </div>
            <div class="meta-item">
              <el-icon color="var(--text-muted)"><Timer /></el-icon>
              <span class="meta-label">开启时间:</span>
              <span class="meta-value">{{ formatDate(capsule.unlockTime) }}</span>
            </div>
          </div>
          
          <div class="mood-display">
            <span class="mood-tag" :class="capsule.mood">
              <el-icon><component :is="moodIcon" /></el-icon>
              {{ moodText }}
            </span>
          </div>
        </div>
        
        <div class="content-body" v-if="!isLocked">
          <div class="content-text">
            <div v-html="formatContent(capsule.content)" class="content-html"></div>
          </div>
          
          <div class="content-media" v-if="mediaList.length > 0">
            <h3 class="section-title">附件</h3>
            <div class="media-grid">
              <div 
                v-for="media in mediaList"
                :key="media.id"
                class="media-item"
              >
                <div class="media-preview">
                  <el-icon :size="48" color="var(--primary-color)">
                    <component :is="getFileIcon(media.name)" />
                  </el-icon>
                </div>
                <div class="media-info">
                  <span class="media-name">{{ media.name }}</span>
                  <span class="media-size">{{ formatFileSize(media.size) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="locked-overlay" v-else>
          <template v-if="canUnbox">
            <div class="unlock-ready">
              <div class="gift-icon-container">
                <el-icon :size="80" color="#10b981"><Open /></el-icon>
                <div class="gift-glow"></div>
              </div>
              
              <h2 class="unlock-title">时间已到！</h2>
              <p class="unlock-desc">你的时空胶囊已准备好开启</p>
              
              <el-button 
                type="primary" 
                size="large"
                class="unlock-btn"
                @click="startUnboxing"
              >
                <el-icon><Open /></el-icon>
                开启礼盒
              </el-button>
            </div>
          </template>
          
          <template v-else>
            <div class="lock-icon-container">
              <el-icon :size="80" color="var(--primary-color)"><Lock /></el-icon>
              <div class="lock-ring"></div>
            </div>
            
            <h2 class="locked-title">时间锁已激活</h2>
            <p class="locked-desc">这颗胶囊被时间锁保护，需要等到开启时间才能查看内容</p>
            
            <div class="countdown-display">
              <div class="countdown-label">距离开启还有</div>
              <div class="countdown-timer">
                <div class="countdown-item">
                  <span class="countdown-value">{{ countdown.days }}</span>
                  <span class="countdown-unit">天</span>
                </div>
                <div class="countdown-item">
                  <span class="countdown-value">{{ String(countdown.hours).padStart(2, '0') }}</span>
                  <span class="countdown-unit">时</span>
                </div>
                <div class="countdown-item">
                  <span class="countdown-value">{{ String(countdown.minutes).padStart(2, '0') }}</span>
                  <span class="countdown-unit">分</span>
                </div>
                <div class="countdown-item">
                  <span class="countdown-value">{{ String(countdown.seconds).padStart(2, '0') }}</span>
                  <span class="countdown-unit">秒</span>
                </div>
              </div>
            </div>
            
            <div class="frosted-hint">
              <el-icon :size="18" color="var(--text-muted)"><InfoFilled /></el-icon>
              <span>内容已使用 AES-256 加密保护</span>
            </div>
          </template>
        </div>
      </div>
    </div>
    
    <div class="page-content loading-content" v-else>
      <el-empty description="加载中..." />
    </div>
    
    <UnboxingAnimation
      v-model:visible="showUnboxingAnimation"
      :capsule-title="capsule?.title || ''"
      @complete="onUnboxingComplete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  Lock,
  Calendar,
  Timer,
  Collection,
  InfoFilled,
  Picture,
  VideoCamera,
  Headset,
  Document,
  Sunny,
  Cloudy,
  Promotion,
  WarningFilled,
  Star,
  MilkTea,
  Open
} from '@element-plus/icons-vue'
import { useCapsulesStore } from '@/stores/capsules'
import type { Capsule, Media, MoodTag, Countdown } from '@/types'
import { calculateCountdown } from '@/utils/countdown'
import { getMediaType, formatFileSize } from '@/utils/media'
import dayjs from 'dayjs'
import UnboxingAnimation from '@/components/UnboxingAnimation.vue'

const router = useRouter()
const route = useRoute()
const capsulesStore = useCapsulesStore()

const capsule = ref<Capsule | null>(null)
const mediaList = ref<Media[]>([])
const countdown = ref<Countdown>({ days: 0, hours: 0, minutes: 0, seconds: 0 })
const showUnboxingAnimation = ref(false)
let countdownInterval: number | null = null

const statusText = computed(() => {
  const map: Record<string, string> = {
    draft: '草稿',
    sealed: '封存中',
    unlocked: '已解锁',
    archived: '已归档'
  }
  return map[capsule.value?.status || ''] || '未知'
})

const moodText = computed(() => {
  if (!capsule.value) return ''
  const map: Record<MoodTag, string> = {
    happy: '开心',
    sad: '伤心',
    excited: '激动',
    anxious: '焦虑',
    grateful: '感恩',
    normal: '平静'
  }
  return map[capsule.value.mood]
})

const moodIcon = computed(() => {
  if (!capsule.value) return ''
  const map: Record<MoodTag, string> = {
    happy: 'Sunny',
    sad: 'Cloudy',
    excited: 'Promotion',
    anxious: 'WarningFilled',
    grateful: 'Star',
    normal: 'MilkTea'
  }
  return map[capsule.value.mood]
})

const canUnbox = computed(() => {
  if (!capsule.value) return false
  return capsule.value.status === 'sealed' && dayjs().isAfter(dayjs(capsule.value.unlockTime))
})

const isLocked = computed(() => {
  if (!capsule.value) return false
  return capsule.value.status === 'sealed'
})

const goBack = () => {
  router.push('/capsules')
}

const formatDate = (dateStr: string) => {
  return dayjs(dateStr).format('YYYY年MM月DD日 HH:mm')
}

const formatContent = (content: string) => {
  return content.replace(/\n/g, '<br>')
}

const getFileIcon = (fileName: string) => {
  const type = getMediaType(fileName)
  const iconMap: Record<string, string> = {
    image: 'Picture',
    video: 'VideoCamera',
    audio: 'Headset',
    document: 'Document'
  }
  return iconMap[type] || 'Document'
}

const loadCapsule = async () => {
  const id = route.params.id as string
  const result = await capsulesStore.fetchCapsule(id)
  
  if (result) {
    capsule.value = result
    const media = await capsulesStore.fetchMedia(id)
    mediaList.value = media
  }
}

const updateCountdown = () => {
  if (capsule.value) {
    countdown.value = calculateCountdown(capsule.value.unlockTime)
  }
}

const handleArchive = async () => {
  if (!capsule.value) return
  
  try {
    await ElMessageBox.confirm(
      `确定要将胶囊「${capsule.value.title}」归档到回忆廊吗？`,
      '归档确认',
      {
        confirmButtonText: '确认归档',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    await capsulesStore.archiveCapsule(capsule.value.id)
    ElMessage.success('归档成功')
    router.push('/capsules')
  } catch {
    // 用户取消
  }
}

const startUnboxing = () => {
  showUnboxingAnimation.value = true
}

const onUnboxingComplete = async () => {
  if (!capsule.value) return
  
  try {
    await capsulesStore.unlockCapsule(capsule.value.id)
    
    const result = await capsulesStore.fetchCapsule(capsule.value.id)
    if (result) {
      capsule.value = result
    }
    
    ElMessage.success({
      message: '胶囊已解锁！',
      duration: 3000
    })
    
    window.electronAPI.showNotification(
      '胶囊已解锁',
      `「${capsule.value.title}」已成功解锁`
    )
  } catch (error) {
    ElMessage.error('解锁失败，请重试')
    console.error(error)
  }
}

onMounted(() => {
  loadCapsule()
  updateCountdown()
  countdownInterval = window.setInterval(updateCountdown, 1000)
})

onUnmounted(() => {
  if (countdownInterval) {
    clearInterval(countdownInterval)
  }
})
</script>

<style scoped>
.view-capsule-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 24px 32px;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-secondary);
  flex-shrink: 0;
}

.back-btn {
  margin-bottom: 8px;
  color: var(--text-muted);
  
  &:hover {
    color: var(--primary-color);
  }
}

.page-title {
  font-size: 28px;
  font-weight: 700;
  background: linear-gradient(90deg, var(--primary-color), #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 32px;
}

.loading-content {
  display: flex;
  align-items: center;
  justify-content: center;
}

.capsule-content {
  max-width: 900px;
  margin: 0 auto;
}

.content-header {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 24px;
  margin-bottom: 24px;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta-label {
  font-size: 14px;
  color: var(--text-muted);
}

.meta-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.mood-display {
  display: flex;
  justify-content: flex-end;
}

.content-body {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 32px;
}

.content-text {
  margin-bottom: 32px;
}

.content-html {
  font-size: 16px;
  line-height: 2;
  color: var(--text-primary);
  white-space: pre-wrap;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 16px;
  color: var(--text-primary);
}

.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.media-item {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 20px;
  text-align: center;
  transition: all var(--transition-fast);
  
  &:hover {
    border-color: var(--primary-color);
    transform: translateY(-2px);
  }
}

.media-preview {
  margin-bottom: 12px;
}

.media-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.media-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-size {
  font-size: 12px;
  color: var(--text-muted);
}

.locked-overlay {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 48px 32px;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.locked-overlay::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(139, 92, 246, 0.05) 100%);
  pointer-events: none;
}

.lock-icon-container {
  position: relative;
  display: inline-block;
  margin-bottom: 24px;
}

.lock-ring {
  position: absolute;
  width: 120px;
  height: 120px;
  top: -20px;
  left: -20px;
  border: 2px solid rgba(99, 102, 241, 0.3);
  border-radius: 50%;
  animation: ring-pulse 2s infinite;
}

@keyframes ring-pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.5;
  }
}

.locked-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.locked-desc {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 32px;
}

.countdown-display {
  margin-bottom: 32px;
}

.countdown-label {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 16px;
}

.countdown-timer {
  display: flex;
  justify-content: center;
  gap: 24px;
}

.countdown-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  padding: 16px 20px;
  min-width: 80px;
}

.countdown-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--primary-color);
  font-family: 'SF Mono', monospace;
}

.countdown-unit {
  font-size: 12px;
  color: var(--text-muted);
}

.frosted-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 24px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-muted);
}

.unlock-ready {
  text-align: center;
}

.gift-icon-container {
  position: relative;
  display: inline-block;
  margin-bottom: 24px;
}

.gift-glow {
  position: absolute;
  width: 140px;
  height: 140px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%);
  animation: gift-pulse 2s infinite;
  border-radius: 50%;
}

@keyframes gift-pulse {
  0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
  50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
}

.unlock-title {
  font-size: 28px;
  font-weight: 700;
  color: #10b981;
  margin-bottom: 8px;
}

.unlock-desc {
  font-size: 16px;
  color: var(--text-secondary);
  margin-bottom: 32px;
}

.unlock-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  border: none;
  padding: 16px 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(16, 185, 129, 0.3);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(16, 185, 129, 0.4);
  }
}
</style>
