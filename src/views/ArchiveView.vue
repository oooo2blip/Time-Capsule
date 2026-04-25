<template>
  <div class="archive-view">
    <div class="page-header">
      <div>
        <h1 class="page-title">回忆廊</h1>
        <p class="page-subtitle">这里珍藏着你已经打开的时空胶囊</p>
      </div>
    </div>
    
    <div class="page-content">
      <div class="archive-stats">
        <div class="stat-card">
          <div class="stat-icon">
            <el-icon :size="32" color="var(--primary-color)"><Collection /></el-icon>
          </div>
          <div class="stat-content">
            <span class="stat-value">{{ archivedCapsules.length }}</span>
            <span class="stat-label">已归档胶囊</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon">
            <el-icon :size="32" color="var(--success-color)"><Unlocked /></el-icon>
          </div>
          <div class="stat-content">
            <span class="stat-value">{{ unlockedCapsules.length }}</span>
            <span class="stat-label">已解锁胶囊</span>
          </div>
        </div>
        
        <div class="stat-card">
          <div class="stat-icon">
            <el-icon :size="32" color="var(--warning-color)"><Clock /></el-icon>
          </div>
          <div class="stat-content">
            <span class="stat-value">{{ sealedCapsules.length }}</span>
            <span class="stat-label">等待中的胶囊</span>
          </div>
        </div>
      </div>
      
      <div class="archive-section">
        <h3 class="section-title">已归档的回忆</h3>
        
        <div class="capsules-grid" v-if="archivedCapsules.length > 0">
          <CapsuleCard
            v-for="capsule in archivedCapsules"
            :key="capsule.id"
            :capsule="capsule"
            @click="handleView"
            @view="handleView"
            @delete="handleDelete"
          />
        </div>
        
        <div v-else class="empty-state">
          <el-icon class="empty-icon"><Collection /></el-icon>
          <h3 class="empty-title">回忆廊还是空的</h3>
          <p class="empty-description">等待你的胶囊解锁后，它们将被归档到这里</p>
        </div>
      </div>
      
      <div class="archive-section">
        <h3 class="section-title">已解锁（待归档）</h3>
        
        <div class="capsules-grid" v-if="unlockedCapsules.length > 0">
          <CapsuleCard
            v-for="capsule in unlockedCapsules"
            :key="capsule.id"
            :capsule="capsule"
            @click="handleView"
            @view="handleView"
            @archive="handleArchive"
            @delete="handleDelete"
          />
        </div>
        
        <div v-else class="empty-state">
          <el-icon class="empty-icon"><Unlocked /></el-icon>
          <h3 class="empty-title">暂无已解锁的胶囊</h3>
          <p class="empty-description">耐心等待，时间会给你惊喜</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Collection, Unlocked, Clock } from '@element-plus/icons-vue'
import { useCapsulesStore } from '@/stores/capsules'
import type { Capsule } from '@/types'
import CapsuleCard from '@/components/CapsuleCard.vue'

const router = useRouter()
const capsulesStore = useCapsulesStore()

const archivedCapsules = computed(() => capsulesStore.archivedCapsules)
const unlockedCapsules = computed(() => capsulesStore.unlockedCapsules)
const sealedCapsules = computed(() => capsulesStore.sealedCapsules)

const handleView = (capsule: Capsule) => {
  router.push(`/view/${capsule.id}`)
}

const handleArchive = async (capsule: Capsule) => {
  try {
    await ElMessageBox.confirm(
      `确定要将胶囊「${capsule.title}」归档到回忆廊吗？`,
      '归档确认',
      {
        confirmButtonText: '确认归档',
        cancelButtonText: '取消',
        type: 'info'
      }
    )
    
    await capsulesStore.archiveCapsule(capsule.id)
    ElMessage.success('归档成功')
  } catch {
    // 用户取消
  }
}

const handleDelete = async (capsule: Capsule) => {
  try {
    await capsulesStore.deleteCapsule(capsule.id)
    ElMessage.success('删除成功')
  } catch (error) {
    ElMessage.error('删除失败，请重试')
    console.error(error)
  }
}

onMounted(() => {
  capsulesStore.fetchAllCapsules()
})
</script>

<style scoped>
.archive-view {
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

.archive-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-bottom: 32px;
}

.stat-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all var(--transition-fast);
  
  &:hover {
    border-color: var(--primary-color);
    transform: translateY(-2px);
  }
}

.stat-icon {
  width: 64px;
  height: 64px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-label {
  font-size: 14px;
  color: var(--text-muted);
}

.archive-section {
  margin-bottom: 32px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 20px;
  color: var(--text-primary);
  padding-left: 12px;
  border-left: 3px solid var(--primary-color);
}

.capsules-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
}

.empty-state {
  text-align: center;
  padding: 48px 24px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
}

.empty-icon {
  font-size: 64px;
  color: var(--text-muted);
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.empty-description {
  font-size: 14px;
  color: var(--text-muted);
}
</style>
