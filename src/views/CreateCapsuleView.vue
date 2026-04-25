<template>
  <div class="create-capsule-view">
    <div class="page-header">
      <div>
        <h1 class="page-title">创建时空胶囊</h1>
        <p class="page-subtitle">给未来的自己写一封信</p>
      </div>
      <div class="header-actions">
        <el-button @click="goBack">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">
          保存草稿
        </el-button>
      </div>
    </div>
    
    <div class="page-content">
      <div class="editor-container">
        <div class="form-section">
          <h3 class="section-title">基本信息</h3>
          
          <div class="form-group">
            <label class="form-label">胶囊标题</label>
            <el-input
              v-model="form.title"
              placeholder="给你的胶囊起个名字..."
              class="form-input"
              size="large"
            />
          </div>
          
          <div class="form-row">
            <div class="form-group flex-1">
              <label class="form-label">开启时间</label>
              <el-date-picker
                v-model="form.unlockTime"
                type="datetime"
                placeholder="选择未来的某个时间"
                class="form-input"
                size="large"
                :disabled-date="disabledDate"
                value-format="YYYY-MM-DD HH:mm:ss"
              />
            </div>
            
            <div class="form-group flex-1">
              <label class="form-label">心情标签</label>
              <div class="mood-selector">
                <div 
                  v-for="mood in moodOptions"
                  :key="mood.value"
                  class="mood-option"
                  :class="{ selected: form.mood === mood.value }"
                  @click="form.mood = mood.value"
                >
                  <el-icon :size="24">{{ mood.icon }}</el-icon>
                  <span>{{ mood.label }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="form-section">
          <h3 class="section-title">胶囊内容</h3>
          
          <div class="form-group">
            <label class="form-label">写一封信给未来的自己</label>
            <RichTextEditor
              v-model="form.content"
              placeholder="在这里写下你想对未来说的话..."
              :show-toolbar="true"
              :allow-undo="true"
            />
          </div>
        </div>
        
        <div class="form-section">
          <h3 class="section-title">附件上传</h3>
          <p class="section-desc">添加图片、录音、视频或文档作为胶囊的一部分</p>
          
          <div class="upload-area" @click="triggerUpload">
            <input 
              type="file" 
              ref="fileInput"
              style="display: none"
              multiple
              @change="handleFileSelect"
            />
            <el-icon :size="48" color="var(--text-muted)"><Upload /></el-icon>
            <p class="upload-text">点击或拖拽文件到此处上传</p>
            <p class="upload-hint">支持图片、视频、音频和文档文件</p>
          </div>
          
          <div class="file-list" v-if="uploadedFiles.length > 0">
            <div 
              v-for="(file, index) in uploadedFiles"
              :key="index"
              class="file-item"
            >
              <el-icon :size="24" color="var(--primary-color)">
                <component :is="getFileIcon(file.name)" />
              </el-icon>
              <div class="file-info">
                <span class="file-name">{{ file.name }}</span>
                <span class="file-size">{{ formatFileSize(file.size) }}</span>
              </div>
              <el-icon 
                class="remove-btn"
                color="var(--text-muted)"
                @click.stop="removeFile(index)"
              >
                <Close />
              </el-icon>
            </div>
          </div>
        </div>
        
        <div class="form-section">
          <h3 class="section-title">封存预览</h3>
          <div class="preview-card card">
            <div class="preview-header">
              <el-icon :size="24" color="var(--primary-color)"><Timer /></el-icon>
              <span class="preview-title">封存后状态</span>
            </div>
            <div class="preview-content">
              <div class="preview-item">
                <span class="preview-label">状态:</span>
                <span class="status-badge sealed">封存中</span>
              </div>
              <div class="preview-item">
                <span class="preview-label">内容保护:</span>
                <span class="preview-value">AES-256 加密</span>
              </div>
              <div class="preview-item">
                <span class="preview-label">预计开启:</span>
                <span class="preview-value">{{ formatUnlockTime }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="action-panel">
        <el-button size="large" @click="goBack">取消</el-button>
        <el-button type="primary" size="large" @click="handleSave" :loading="saving">
          保存草稿
        </el-button>
        <el-button 
          type="success" 
          size="large"
          @click="handleSeal" 
          :loading="sealing"
          :disabled="!canSeal"
        >
          <el-icon><Lock /></el-icon>
          封存胶囊
        </el-button>
      </div>
    </div>
    
    <SealingAnimation 
      v-model:visible="showSealingAnimation"
      :capsule-title="form.title"
      @complete="onSealingComplete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Timer,
  Lock,
  Upload,
  Close,
  Picture,
  VideoCamera,
  Headset,
  Document,
  Sunny,
  Cloudy,
  Promotion,
  WarningFilled,
  Star,
  MilkTea
} from '@element-plus/icons-vue'
import { useCapsulesStore } from '@/stores/capsules'
import type { MoodTag } from '@/types'
import { getMediaType, formatFileSize } from '@/utils/media'
import dayjs from 'dayjs'
import SealingAnimation from '@/components/SealingAnimation.vue'
import RichTextEditor from '@/components/RichTextEditor.vue'

const router = useRouter()
const capsulesStore = useCapsulesStore()

const fileInput = ref<HTMLInputElement | null>(null)
const saving = ref(false)
const sealing = ref(false)
const showSealingAnimation = ref(false)
const uploadedFiles = ref<File[]>([])

const form = ref({
  title: '',
  content: '',
  unlockTime: dayjs().add(1, 'day').format('YYYY-MM-DD HH:mm:ss'),
  mood: 'normal' as MoodTag
})

const moodOptions = [
  { value: 'happy' as MoodTag, label: '开心', icon: 'Sunny' },
  { value: 'sad' as MoodTag, label: '伤心', icon: 'Cloudy' },
  { value: 'excited' as MoodTag, label: '激动', icon: 'Promotion' },
  { value: 'anxious' as MoodTag, label: '焦虑', icon: 'WarningFilled' },
  { value: 'grateful' as MoodTag, label: '感恩', icon: 'Star' },
  { value: 'normal' as MoodTag, label: '平静', icon: 'MilkTea' }
]

const canSeal = computed(() => {
  return form.value.title.trim() !== '' && 
         form.value.content.trim() !== '' &&
         dayjs(form.value.unlockTime).isAfter(dayjs())
})

const formatUnlockTime = computed(() => {
  return dayjs(form.value.unlockTime).format('YYYY年MM月DD日 HH:mm')
})

const disabledDate = (time: Date) => {
  return time.getTime() < Date.now() - 86400000
}

const goBack = () => {
  router.push('/capsules')
}

const triggerUpload = () => {
  fileInput.value?.click()
}

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files
  if (files) {
    uploadedFiles.value.push(...Array.from(files))
  }
}

const removeFile = (index: number) => {
  uploadedFiles.value.splice(index, 1)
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

const handleSave = async () => {
  if (!form.value.title.trim()) {
    ElMessage.warning('请输入胶囊标题')
    return
  }
  
  saving.value = true
  try {
    await capsulesStore.createCapsule({
      title: form.value.title,
      content: form.value.content,
      unlockTime: form.value.unlockTime,
      mood: form.value.mood
    })
    ElMessage.success('草稿保存成功')
    router.push('/capsules')
  } catch (error) {
    ElMessage.error('保存失败，请重试')
    console.error(error)
  } finally {
    saving.value = false
  }
}

const handleSeal = async () => {
  if (!canSeal.value) {
    ElMessage.warning('请填写完整信息并选择未来的开启时间')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确定要封存胶囊「${form.value.title}」吗？封存后将无法修改内容，直到 ${formatUnlockTime.value}。`,
      '封存确认',
      {
        confirmButtonText: '确认封存',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    sealing.value = true
    const capsule = await capsulesStore.createCapsule({
      title: form.value.title,
      content: form.value.content,
      unlockTime: form.value.unlockTime,
      mood: form.value.mood
    })
    
    showSealingAnimation.value = true
    
    setTimeout(async () => {
      try {
        await capsulesStore.sealCapsule(capsule.id)
      } catch (error) {
        ElMessage.error('封存失败，请重试')
        console.error(error)
      }
    }, 3000)
    
  } catch {
    // 用户取消
  } finally {
    sealing.value = false
  }
}

const onSealingComplete = () => {
  ElMessage.success({
    message: '胶囊封存成功！',
    duration: 3000
  })
  
  window.electronAPI.showNotification(
    '胶囊封存成功',
    `「${form.value.title}」已成功封存`
  )
  
  router.push('/capsules')
}
</script>

<style scoped>
.create-capsule-view {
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

.page-subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin-top: 4px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
  padding-bottom: 100px;
}

.editor-container {
  max-width: 900px;
  margin: 0 auto;
}

.form-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 24px;
  margin-bottom: 24px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 20px;
  color: var(--text-primary);
}

.section-desc {
  font-size: 14px;
  color: var(--text-muted);
  margin-top: -16px;
  margin-bottom: 20px;
}

.form-row {
  display: flex;
  gap: 24px;
}

.flex-1 {
  flex: 1;
}

.mood-selector {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.mood-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px 8px;
  border: 2px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  color: var(--text-secondary);
  
  &:hover {
    border-color: var(--primary-color);
    color: var(--text-primary);
  }
  
  &.selected {
    border-color: var(--primary-color);
    background: rgba(99, 102, 241, 0.1);
    color: var(--primary-color);
  }
}

.upload-area {
  border: 2px dashed var(--border-color);
  border-radius: var(--radius-md);
  padding: 48px 24px;
  text-align: center;
  cursor: pointer;
  transition: all var(--transition-fast);
  
  &:hover {
    border-color: var(--primary-color);
    background: rgba(99, 102, 241, 0.05);
  }
}

.upload-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-top: 12px;
}

.upload-hint {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}

.file-list {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-color);
}

.file-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-name {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.file-size {
  font-size: 12px;
  color: var(--text-muted);
}

.remove-btn {
  cursor: pointer;
  padding: 4px;
  
  &:hover {
    color: var(--danger-color);
  }
}

.preview-card {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
}

.preview-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-color);
}

.preview-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.preview-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.preview-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.preview-label {
  font-size: 14px;
  color: var(--text-secondary);
  min-width: 80px;
}

.preview-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.action-panel {
  position: fixed;
  bottom: 0;
  left: 200px;
  right: 0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 32px;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-color);
  z-index: 100;
}
</style>
