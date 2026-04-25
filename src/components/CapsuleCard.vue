<template>
  <div class="capsule-card card animate-slideUp" @click="handleClick">
    <div class="capsule-header">
      <span class="status-badge" :class="capsule.status">
        {{ statusText }}
      </span>
      <span class="mood-tag" :class="capsule.mood">
        <el-icon><component :is="moodIcon" /></el-icon>
        {{ moodText }}
      </span>
    </div>
    
    <div class="capsule-content">
      <h3 class="capsule-title">{{ capsule.title }}</h3>
      <p class="capsule-preview" v-if="!isLocked">
        {{ previewText }}
      </p>
      <div v-else class="locked-overlay">
        <el-icon :size="48" color="var(--text-muted)">
          <Lock />
        </el-icon>
        <p class="locked-text">内容已锁定</p>
      </div>
    </div>
    
    <div class="capsule-footer">
      <div class="capsule-meta">
        <el-icon size="14" color="var(--text-muted)"><Calendar /></el-icon>
        <span class="meta-text">{{ formatDate(capsule.createdAt) }}</span>
      </div>
      
      <div class="capsule-countdown" v-if="capsule.status === 'sealed'">
        <el-icon :size="14" :color="isUrgent ? 'var(--danger-color)' : 'var(--text-muted)'">
          <Timer />
        </el-icon>
        <span 
          class="countdown" 
          :class="{ urgent: isUrgent }"
        >
          {{ countdownText }}
        </span>
      </div>
      
      <div class="capsule-media" v-if="capsule.mediaIds.length > 0">
        <el-icon size="14" color="var(--text-muted)"><Picture /></el-icon>
        <span class="meta-text">{{ capsule.mediaIds.length }}</span>
      </div>
    </div>
    
    <div class="capsule-actions" @click.stop>
      <el-button 
        v-if="capsule.status === 'draft'"
        type="primary"
        size="small"
        @click="$emit('edit', capsule)"
      >
        编辑
      </el-button>
      <el-button 
        v-if="capsule.status === 'draft'"
        type="success"
        size="small"
        @click="$emit('seal', capsule)"
      >
        封存
      </el-button>
      <el-button 
        v-if="capsule.status === 'unlocked' || capsule.status === 'archived'"
        type="primary"
        size="small"
        @click="$emit('view', capsule)"
      >
        查看
      </el-button>
      <el-button 
        v-if="capsule.status === 'unlocked'"
        type="warning"
        size="small"
        @click="$emit('archive', capsule)"
      >
        归档
      </el-button>
      <el-button 
        type="danger"
        size="small"
        @click="handleDelete"
      >
        删除
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Lock, Calendar, Timer, Picture } from '@element-plus/icons-vue'
import type { Capsule, MoodTag, Countdown } from '@/types'
import { calculateCountdown, formatCountdown, isLocked } from '@/utils/countdown'
import dayjs from 'dayjs'

const props = defineProps<{
  capsule: Capsule
}>()

const emit = defineEmits<{
  (e: 'click', capsule: Capsule): void
  (e: 'edit', capsule: Capsule): void
  (e: 'seal', capsule: Capsule): void
  (e: 'view', capsule: Capsule): void
  (e: 'archive', capsule: Capsule): void
  (e: 'delete', capsule: Capsule): void
}>()

const countdown = ref<Countdown>({ days: 0, hours: 0, minutes: 0, seconds: 0 })
let countdownInterval: number | null = null

const statusText = computed(() => {
  const map: Record<string, string> = {
    draft: '草稿',
    sealed: '封存中',
    unlocked: '已解锁',
    archived: '已归档'
  }
  return map[props.capsule.status] || '未知'
})

const moodText = computed(() => {
  const map: Record<MoodTag, string> = {
    happy: '开心',
    sad: '伤心',
    excited: '激动',
    anxious: '焦虑',
    grateful: '感恩',
    normal: '平静'
  }
  return map[props.capsule.mood]
})

const moodIcon = computed(() => {
  const map: Record<MoodTag, string> = {
    happy: 'Sunny',
    sad: 'Cloudy',
    excited: 'Promotion',
    anxious: 'WarningFilled',
    grateful: 'Star',
    normal: 'MilkTea'
  }
  return map[props.capsule.mood]
})

const previewText = computed(() => {
  const text = props.capsule.content.replace(/<[^>]*>/g, '')
  return text.length > 100 ? text.substring(0, 100) + '...' : text
})

const countdownText = computed(() => {
  return formatCountdown(countdown.value)
})

const isLocked = computed(() => {
  return isLocked(props.capsule.unlockTime) && props.capsule.status === 'sealed'
})

const isUrgent = computed(() => {
  return countdown.value.days <= 1 && countdown.value.days >= 0
})

const handleClick = () => {
  emit('click', props.capsule)
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除胶囊「${props.capsule.title}」吗？此操作不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    emit('delete', props.capsule)
  } catch {
    // 用户取消
  }
}

const formatDate = (dateStr: string) => {
  return dayjs(dateStr).format('YYYY-MM-DD HH:mm')
}

const updateCountdown = () => {
  if (props.capsule.status === 'sealed') {
    countdown.value = calculateCountdown(props.capsule.unlockTime)
  }
}

onMounted(() => {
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
.capsule-card {
  display: flex;
  flex-direction: column;
  min-height: 280px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.capsule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  gap: 8px;
  flex-wrap: wrap;
}

.capsule-content {
  flex: 1;
  margin-bottom: 16px;
  position: relative;
}

.capsule-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 12px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.capsule-preview {
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.locked-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
}

.locked-text {
  margin-top: 12px;
  font-size: 14px;
  color: var(--text-muted);
}

.capsule-footer {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  flex-wrap: wrap;
}

.capsule-meta,
.capsule-countdown,
.capsule-media {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.meta-text {
  color: var(--text-muted);
}

.capsule-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--border-color);
  flex-wrap: wrap;
}
</style>
