<template>
  <div class="capsules-view">
    <div class="page-header">
      <div>
        <h1 class="page-title">胶囊库</h1>
        <p class="page-subtitle">管理你的所有时空胶囊</p>
      </div>
      <div class="header-actions">
        <el-input
          v-model="searchQuery"
          placeholder="搜索胶囊..."
          prefix-icon="Search"
          class="search-input"
          clearable
        />
        <el-select v-model="filterStatus" placeholder="筛选状态" clearable class="filter-select">
          <el-option label="所有" value="" />
          <el-option label="草稿" value="draft" />
          <el-option label="封存中" value="sealed" />
          <el-option label="已解锁" value="unlocked" />
          <el-option label="已归档" value="archived" />
        </el-select>
        <el-button type="primary" @click="goToCreate">
          <el-icon><Plus /></el-icon>
          新建胶囊
        </el-button>
      </div>
    </div>
    
    <div class="page-content">
      <el-tabs v-model="activeTab" class="capsule-tabs">
        <el-tab-pane label="全部" name="all">
          <template #label>
            <span class="tab-label">
              全部
              <el-badge :value="allCapsules.length" :hidden="!allCapsules.length" class="tab-badge" />
            </span>
          </template>
          <div class="capsules-grid">
            <CapsuleCard
              v-for="capsule in filteredCapsules"
              :key="capsule.id"
              :capsule="capsule"
              @click="handleClick"
              @edit="handleEdit"
              @seal="handleSeal"
              @view="handleView"
              @archive="handleArchive"
              @delete="handleDelete"
            />
            
            <div v-if="filteredCapsules.length === 0" class="empty-state">
              <el-icon class="empty-icon"><Timer /></el-icon>
              <h3 class="empty-title">暂无胶囊</h3>
              <p class="empty-description">点击"新建胶囊"开始创建你的第一颗时空胶囊</p>
            </div>
          </div>
        </el-tab-pane>
        
        <el-tab-pane label="封存中" name="sealed">
          <template #label>
            <span class="tab-label">
              封存中
              <el-badge :value="sealedCapsules.length" :hidden="!sealedCapsules.length" class="tab-badge" />
            </span>
          </template>
          <div class="capsules-grid">
            <CapsuleCard
              v-for="capsule in filteredSealedCapsules"
              :key="capsule.id"
              :capsule="capsule"
              @click="handleClick"
              @view="handleView"
              @delete="handleDelete"
            />
            
            <div v-if="filteredSealedCapsules.length === 0" class="empty-state">
              <el-icon class="empty-icon"><Lock /></el-icon>
              <h3 class="empty-title">暂无封存中的胶囊</h3>
              <p class="empty-description">创建并封存一颗胶囊，等待未来开启</p>
            </div>
          </div>
        </el-tab-pane>
        
        <el-tab-pane label="草稿" name="draft">
          <template #label>
            <span class="tab-label">
              草稿
              <el-badge :value="draftCapsules.length" :hidden="!draftCapsules.length" class="tab-badge" />
            </span>
          </template>
          <div class="capsules-grid">
            <CapsuleCard
              v-for="capsule in filteredDraftCapsules"
              :key="capsule.id"
              :capsule="capsule"
              @click="handleClick"
              @edit="handleEdit"
              @seal="handleSeal"
              @delete="handleDelete"
            />
            
            <div v-if="filteredDraftCapsules.length === 0" class="empty-state">
              <el-icon class="empty-icon"><Edit /></el-icon>
              <h3 class="empty-title">暂无草稿</h3>
              <p class="empty-description">所有胶囊都已封存归档</p>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    
    <SealingAnimation 
      v-model:visible="showSealingAnimation"
      :capsule-title="sealingCapsule?.title || ''"
      @complete="onSealingComplete"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Plus, 
  Search, 
  Timer, 
  Lock, 
  Edit 
} from '@element-plus/icons-vue'
import { useCapsulesStore } from '@/stores/capsules'
import { useUIStore } from '@/stores/ui'
import type { Capsule, CapsuleStatus } from '@/types'
import CapsuleCard from '@/components/CapsuleCard.vue'
import SealingAnimation from '@/components/SealingAnimation.vue'

const router = useRouter()
const capsulesStore = useCapsulesStore()
const uiStore = useUIStore()

const searchQuery = ref('')
const filterStatus = ref('')
const activeTab = ref('all')
const showSealingAnimation = ref(false)
const sealingCapsule = ref<Capsule | null>(null)

const allCapsules = computed(() => capsulesStore.capsules)
const sealedCapsules = computed(() => capsulesStore.sealedCapsules)
const draftCapsules = computed(() => capsulesStore.draftCapsules)
const loading = computed(() => capsulesStore.loading)

const filteredCapsules = computed(() => {
  let result = allCapsules.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(c => 
      c.title.toLowerCase().includes(query) ||
      c.content.toLowerCase().includes(query)
    )
  }
  
  if (filterStatus.value) {
    result = result.filter(c => c.status === filterStatus.value)
  }
  
  return result
})

const filteredSealedCapsules = computed(() => {
  let result = sealedCapsules.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(c => 
      c.title.toLowerCase().includes(query)
    )
  }
  
  return result
})

const filteredDraftCapsules = computed(() => {
  let result = draftCapsules.value
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(c => 
      c.title.toLowerCase().includes(query) ||
      c.content.toLowerCase().includes(query)
    )
  }
  
  return result
})

const goToCreate = () => {
  router.push('/create')
}

const handleClick = (capsule: Capsule) => {
  if (capsule.status === 'draft') {
    router.push(`/edit/${capsule.id}`)
  } else if (capsule.status === 'unlocked' || capsule.status === 'archived') {
    router.push(`/view/${capsule.id}`)
  }
}

const handleEdit = (capsule: Capsule) => {
  router.push(`/edit/${capsule.id}`)
}

const handleView = (capsule: Capsule) => {
  router.push(`/view/${capsule.id}`)
}

const handleSeal = async (capsule: Capsule) => {
  try {
    await ElMessageBox.confirm(
      `确定要封存胶囊「${capsule.title}」吗？封存后将无法修改内容，直到到达设定的开启时间。`,
      '封存确认',
      {
        confirmButtonText: '确认封存',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    sealingCapsule.value = capsule
    showSealingAnimation.value = true
    uiStore.startSealingAnimation()
  } catch {
    // 用户取消
  }
}

const onSealingComplete = async () => {
  if (!sealingCapsule.value) return
  
  try {
    await capsulesStore.sealCapsule(sealingCapsule.value.id)
    ElMessage.success({
      message: '胶囊封存成功！',
      duration: 3000
    })
    
    window.electronAPI.showNotification(
      '胶囊封存成功',
      `「${sealingCapsule.value.title}」已成功封存，将在未来开启`
    )
  } catch (error) {
    ElMessage.error('封存失败，请重试')
    console.error(error)
  } finally {
    showSealingAnimation.value = false
    sealingCapsule.value = null
    uiStore.finishSealingAnimation()
  }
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
.capsules-view {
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
}

.page-subtitle {
  font-size: 14px;
  color: var(--text-muted);
  margin-top: 4px;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  width: 200px;
}

.filter-select {
  width: 120px;
}

.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.capsule-tabs {
  height: 100%;
}

.tab-label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tab-badge {
  margin-left: 4px;
}

.capsules-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 24px;
  padding-top: 16px;
}

:deep(.el-tabs__header) {
  margin-bottom: 0;
}

:deep(.el-tabs__item) {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-secondary);
  
  &.is-active {
    color: var(--primary-color);
  }
}

:deep(.el-tabs__active-bar) {
  background: var(--primary-color);
}
</style>
