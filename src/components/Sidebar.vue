<template>
  <div class="sidebar" :class="{ collapsed: sidebarCollapsed }">
    <div class="sidebar-logo">
      <el-icon :size="28" color="var(--primary-color)">
        <Timer />
      </el-icon>
      <span class="sidebar-item-text">时空胶囊</span>
    </div>
    
    <div class="sidebar-menu">
      <div 
        v-for="item in menuItems" 
        :key="item.path"
        class="sidebar-item"
        :class="{ active: isActive(item.path) }"
        @click="navigateTo(item.path)"
      >
        <el-icon class="sidebar-item-icon">
          <component :is="item.icon" />
        </el-icon>
        <span class="sidebar-item-text">{{ item.label }}</span>
        <el-badge 
          v-if="item.badge && notificationBadge > 0"
          :value="notificationBadge"
          :hidden="!item.badge"
          class="sidebar-badge"
        />
      </div>
    </div>
    
    <div class="sidebar-footer">
      <div class="sidebar-item" @click="toggleSidebar">
        <el-icon class="sidebar-item-icon">
          <component :is="sidebarCollapsed ? Expand : Fold" />
        </el-icon>
        <span class="sidebar-item-text">{{ sidebarCollapsed ? '展开' : '收起' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUIStore } from '@/stores/ui'
import { 
  Timer, 
  Plus, 
  Collection, 
  Setting, 
  Bell,
  Expand,
  Fold
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const uiStore = useUIStore()

const sidebarCollapsed = computed(() => uiStore.sidebarCollapsed)
const notificationBadge = computed(() => uiStore.notificationBadge)

const menuItems = [
  { path: '/capsules', label: '胶囊库', icon: Collection, badge: false },
  { path: '/create', label: '创建胶囊', icon: Plus, badge: false },
  { path: '/archive', label: '回忆廊', icon: Timer, badge: false },
  { path: '/settings', label: '设置', icon: Setting, badge: false }
]

const isActive = (path: string) => {
  return route.path.startsWith(path) || (path === '/capsules' && route.path === '/')
}

const navigateTo = (path: string) => {
  router.push(path)
}

const toggleSidebar = () => {
  uiStore.toggleSidebar()
}
</script>

<style scoped>
.sidebar-badge {
  margin-left: auto;
}
</style>
