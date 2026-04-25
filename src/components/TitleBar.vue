<template>
  <div class="title-bar">
    <div class="title-bar-title">
      <el-icon :size="18" color="var(--primary-color)">
        <Timer />
      </el-icon>
      <span>时空胶囊</span>
    </div>
    <div class="title-bar-controls">
      <div class="title-bar-btn" @click="minimize">
        <el-icon><Minus /></el-icon>
      </div>
      <div class="title-bar-btn" @click="maximize">
        <el-icon><FullScreen /></el-icon>
      </div>
      <div class="title-bar-btn close" @click="close">
        <el-icon><Close /></el-icon>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Timer, Minus, FullScreen, Close } from '@element-plus/icons-vue'

const minimize = () => {
  window.electronAPI.minimizeWindow()
}

const maximize = () => {
  window.electronAPI.maximizeWindow()
}

const close = () => {
  window.electronAPI.closeWindow()
}
</script>
