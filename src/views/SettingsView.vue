<template>
  <div class="settings-view">
    <div class="page-header">
      <div>
        <h1 class="page-title">设置</h1>
        <p class="page-subtitle">管理你的时空胶囊应用</p>
      </div>
    </div>
    
    <div class="page-content">
      <div class="settings-section">
        <h3 class="section-title">数据备份</h3>
        <p class="section-desc">导出或导入你的胶囊数据，确保你的回忆不会丢失</p>
        
        <div class="backup-actions">
          <el-button type="primary" size="large" @click="handleExportBackup" :loading="exporting">
            <el-icon><Download /></el-icon>
            导出备份
          </el-button>
          <el-button size="large" @click="handleImportBackup" :loading="importing">
            <el-icon><Upload /></el-icon>
            导入备份
          </el-button>
        </div>
        
        <div class="backup-list" v-if="backups.length > 0">
          <h4 class="list-title">备份历史</h4>
          <div class="backup-items">
            <div 
              v-for="backup in backups"
              :key="backup.id"
              class="backup-item"
            >
              <div class="backup-icon">
                <el-icon :size="24" color="var(--primary-color)"><FolderOpened /></el-icon>
              </div>
              <div class="backup-info">
                <span class="backup-name">{{ backup.name }}</span>
                <div class="backup-meta">
                  <span class="meta-item">
                    <el-icon><Calendar /></el-icon>
                    {{ formatDate(backup.createdAt) }}
                  </span>
                  <span class="meta-item">
                    <el-icon><Collection /></el-icon>
                    {{ backup.capsuleCount }} 个胶囊
                  </span>
                  <span class="meta-item">
                    <el-icon><Document /></el-icon>
                    {{ formatFileSize(backup.size) }}
                  </span>
                </div>
              </div>
              <div class="backup-actions">
                <el-button size="small" @click="handleRestore(backup)">
                  恢复
                </el-button>
                <el-button size="small" type="danger" @click="handleDeleteBackup(backup)">
                  删除
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="settings-section">
        <h3 class="section-title">应用设置</h3>
        
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">系统通知</span>
            <span class="setting-desc">胶囊解锁时发送系统通知</span>
          </div>
          <el-switch v-model="settings.notifications" />
        </div>
        
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">动画效果</span>
            <span class="setting-desc">启用封存和解封动画</span>
          </div>
          <el-switch v-model="settings.animations" />
        </div>
        
        <div class="setting-item">
          <div class="setting-info">
            <span class="setting-label">自动检查解锁</span>
            <span class="setting-desc">每分钟检查是否有胶囊到期</span>
          </div>
          <el-switch v-model="settings.autoCheck" />
        </div>
      </div>
      
      <div class="settings-section">
        <h3 class="section-title">关于</h3>
        
        <div class="about-info">
          <div class="about-logo">
            <el-icon :size="64" color="var(--primary-color)"><Timer /></el-icon>
          </div>
          <h4 class="about-name">时空胶囊</h4>
          <p class="about-version">版本 1.0.0</p>
          <p class="about-desc">
            给未来的自己写一封信。<br>
            时间会让回忆变得更珍贵。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Download,
  Upload,
  FolderOpened,
  Calendar,
  Collection,
  Document,
  Timer
} from '@element-plus/icons-vue'
import type { BackupInfo } from '@/types'
import { formatFileSize } from '@/utils/media'
import dayjs from 'dayjs'

const exporting = ref(false)
const importing = ref(false)
const backups = ref<BackupInfo[]>([])

const settings = ref({
  notifications: true,
  animations: true,
  autoCheck: true
})

const loadSettings = () => {
  const saved = localStorage.getItem('time-capsule-settings')
  if (saved) {
    try {
      settings.value = { ...settings.value, ...JSON.parse(saved) }
    } catch {
      // ignore
    }
  }
}

const saveSettings = () => {
  localStorage.setItem('time-capsule-settings', JSON.stringify(settings.value))
}

watch(settings, () => {
  saveSettings()
}, { deep: true })

const formatDate = (dateStr: string) => {
  return dayjs(dateStr).format('YYYY年MM月DD日 HH:mm')
}

const loadBackups = async () => {
  try {
    const result = await window.electronAPI.invoke('backup:getAll')
    backups.value = result as BackupInfo[]
  } catch (error) {
    console.error('Failed to load backups:', error)
  }
}

const handleExportBackup = async () => {
  exporting.value = true
  try {
    const savePath = await window.electronAPI.invoke('backup:showExportDialog')
    if (!savePath) {
      exporting.value = false
      return
    }
    
    const result = await window.electronAPI.invoke('backup:create', savePath)
    ElMessage.success('备份导出成功！')
    await loadBackups()
  } catch (error) {
    ElMessage.error('导出失败，请重试')
    console.error(error)
  } finally {
    exporting.value = false
  }
}

const handleImportBackup = async () => {
  importing.value = true
  try {
    const filePath = await window.electronAPI.invoke('backup:showImportDialog')
    if (!filePath) {
      importing.value = false
      return
    }
    
    await ElMessageBox.confirm(
      '导入备份将合并现有数据，是否继续？',
      '导入确认',
      {
        confirmButtonText: '确认导入',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    await window.electronAPI.invoke('backup:restore', filePath)
    ElMessage.success('备份导入成功！')
  } catch {
    // 用户取消或错误
  } finally {
    importing.value = false
  }
}

const handleRestore = async (backup: BackupInfo) => {
  try {
    await ElMessageBox.confirm(
      `确定要从备份「${backup.name}」恢复数据吗？这将合并现有数据。`,
      '恢复确认',
      {
        confirmButtonText: '确认恢复',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await window.electronAPI.invoke('backup:restore', backup.path)
    ElMessage.success('数据恢复成功！')
  } catch {
    // 用户取消
  }
}

const handleDeleteBackup = async (backup: BackupInfo) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除备份「${backup.name}」吗？此操作不可恢复。`,
      '删除确认',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await window.electronAPI.invoke('backup:delete', backup.id)
    ElMessage.success('备份已删除')
    await loadBackups()
  } catch {
    // 用户取消
  }
}

onMounted(() => {
  loadSettings()
  loadBackups()
})
</script>

<style scoped>
.settings-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.page-header {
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

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.settings-section {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 24px;
  margin-bottom: 24px;
  max-width: 800px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 8px;
  color: var(--text-primary);
}

.section-desc {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 24px;
}

.backup-actions {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

.backup-list {
  border-top: 1px solid var(--border-color);
  padding-top: 24px;
}

.list-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.backup-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.backup-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  
  &:hover {
    border-color: var(--primary-color);
  }
}

.backup-icon {
  width: 48px;
  height: 48px;
  background: var(--bg-secondary);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.backup-info {
  flex: 1;
  min-width: 0;
}

.backup-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.backup-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-muted);
}

.backup-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.setting-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
  border-bottom: 1px solid var(--border-color);
  
  &:last-child {
    border-bottom: none;
  }
}

.setting-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.setting-label {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.setting-desc {
  font-size: 13px;
  color: var(--text-muted);
}

.about-info {
  text-align: center;
  padding: 24px;
}

.about-logo {
  margin-bottom: 16px;
}

.about-name {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.about-version {
  font-size: 14px;
  color: var(--text-muted);
  margin-bottom: 16px;
}

.about-desc {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}
</style>
