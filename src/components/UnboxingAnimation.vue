<template>
  <Teleport to="body">
    <Transition name="fade">
      <div 
        v-if="visible" 
        class="unboxing-overlay"
        :class="{ 'phase-1': phase === 1, 'phase-2': phase === 2, 'phase-3': phase === 3 }"
      >
        <div class="unboxing-container">
          <div class="gift-box-wrapper">
            <div class="gift-box" :class="{ opening: phase >= 2, opened: phase === 3 }">
              <div class="box-body">
                <div class="box-left-half">
                  <div class="box-inner-left"></div>
                  <div class="box-pattern-left"></div>
                </div>
                <div class="box-right-half">
                  <div class="box-inner-right"></div>
                  <div class="box-pattern-right"></div>
                </div>
              </div>
              
              <div class="box-ribbon">
                <div class="ribbon-horizontal"></div>
                <div class="ribbon-vertical"></div>
                <div class="ribbon-bow">
                  <div class="bow-left"></div>
                  <div class="bow-right"></div>
                  <div class="bow-center"></div>
                  <div class="bow-tail-left"></div>
                  <div class="bow-tail-right"></div>
                </div>
              </div>
            </div>
            
            <div class="glow-effect" :class="{ active: phase === 1 }"></div>
          </div>
          
          <div class="unboxing-message" :class="{ visible: phase === 1 }">
            <div class="message-badge">
              <el-icon :size="20"><Timer /></el-icon>
              <span>时间已到</span>
            </div>
            <h2 class="message-title">{{ capsuleTitle }}</h2>
            <p class="message-desc">你的时空胶囊即将解锁...</p>
          </div>
          
          <div class="unboxing-actions" :class="{ visible: phase === 1 }">
            <el-button type="primary" size="large" @click="startUnboxing">
              <el-icon><Open /></el-icon>
              开启礼盒
            </el-button>
          </div>
          
          <div class="reveal-content" :class="{ visible: phase === 3 }">
            <div class="reveal-icon">
              <el-icon :size="64" color="#10b981"><Sunny /></el-icon>
            </div>
            <h2 class="reveal-title">胶囊已解锁！</h2>
            <p class="reveal-desc">来自过去的问候，现在为你揭晓</p>
          </div>
        </div>
        
        <div class="particles" v-if="phase >= 2">
          <div 
            v-for="i in 20" 
            :key="i"
            class="particle"
            :style="{
              '--delay': `${Math.random() * 1}s`,
              '--x': `${(Math.random() - 0.5) * 400}px`,
              '--y': `${(Math.random() - 0.5) * 400}px`,
              '--color': particleColors[i % particleColors.length]
            }"
          ></div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { Timer, Open, Sunny } from '@element-plus/icons-vue'

const props = defineProps<{
  visible: boolean
  capsuleTitle: string
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'complete'): void
}>()

const phase = ref(0)

const particleColors = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', 
  '#10b981', '#3b82f6', '#f43f5e', '#14b8a6'
]

watch(() => props.visible, (newVal) => {
  if (newVal) {
    phase.value = 1
  } else {
    phase.value = 0
  }
})

const startUnboxing = () => {
  phase.value = 2
  
  setTimeout(() => {
    phase.value = 3
  }, 1200)
  
  setTimeout(() => {
    emit('update:visible', false)
    emit('complete')
  }, 3000)
}
</script>

<style scoped>
.unboxing-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  overflow: hidden;
}

.unboxing-container {
  text-align: center;
  position: relative;
  z-index: 10;
}

.gift-box-wrapper {
  position: relative;
  margin-bottom: 32px;
}

.glow-effect {
  position: absolute;
  width: 300px;
  height: 300px;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(99, 102, 241, 0.3) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.5s ease;
  
  &.active {
    opacity: 1;
    animation: pulse-glow 2s infinite;
  }
}

@keyframes pulse-glow {
  0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.6; }
  50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
}

.gift-box {
  position: relative;
  width: 200px;
  height: 160px;
  margin: 0 auto;
  perspective: 1000px;
}

.box-body {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}

.box-left-half,
.box-right-half {
  width: 50%;
  height: 100%;
  position: relative;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #7c3aed 100%);
  transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  transform-style: preserve-3d;
  overflow: hidden;
}

.box-left-half {
  border-radius: 16px 0 0 16px;
  border-right: 1px solid rgba(255, 255, 255, 0.2);
}

.box-right-half {
  border-radius: 0 16px 16px 0;
  border-left: 1px solid rgba(255, 255, 255, 0.2);
}

.box-inner-left,
.box-inner-right {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  bottom: 8px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
}

.box-pattern-left,
.box-pattern-right {
  position: absolute;
  bottom: 20px;
  width: 100%;
  height: 40px;
  background: repeating-linear-gradient(
    45deg,
    transparent,
    transparent 10px,
    rgba(255, 255, 255, 0.1) 10px,
    rgba(255, 255, 255, 0.1) 20px
  );
}

.box-ribbon {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
  transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.ribbon-horizontal {
  position: absolute;
  top: 50%;
  left: -10px;
  right: -10px;
  height: 24px;
  background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%);
  transform: translateY(-50%);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.ribbon-vertical {
  position: absolute;
  left: 50%;
  top: -10px;
  bottom: -10px;
  width: 24px;
  background: linear-gradient(90deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%);
  transform: translateX(-50%);
  box-shadow: 4px 0 12px rgba(0, 0, 0, 0.2);
}

.ribbon-bow {
  position: absolute;
  top: -40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.bow-left,
.bow-right {
  position: absolute;
  width: 50px;
  height: 40px;
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  top: 0;
}

.bow-left {
  right: 50%;
  transform: rotate(-15deg);
  transform-origin: right center;
}

.bow-right {
  left: 50%;
  transform: rotate(15deg);
  transform-origin: left center;
}

.bow-center {
  position: absolute;
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  border-radius: 50%;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
}

.bow-tail-left,
.bow-tail-right {
  position: absolute;
  width: 16px;
  height: 40px;
  background: linear-gradient(180deg, #f59e0b 0%, #d97706 100%);
  top: 32px;
  border-radius: 0 0 8px 8px;
}

.bow-tail-left {
  left: calc(50% - 20px);
  transform: rotate(-20deg);
  transform-origin: top center;
}

.bow-tail-right {
  right: calc(50% - 20px);
  transform: rotate(20deg);
  transform-origin: top center;
}

.gift-box.opening .box-left-half {
  transform: translateX(-120px) rotateY(-15deg);
  opacity: 0.8;
}

.gift-box.opening .box-right-half {
  transform: translateX(120px) rotateY(15deg);
  opacity: 0.8;
}

.gift-box.opening .box-ribbon {
  transform: scale(0.8);
  opacity: 0;
}

.gift-box.opened .box-left-half,
.gift-box.opened .box-right-half {
  opacity: 0;
  transform: translateX(-200px) rotateY(-30deg);
}

.gift-box.opened .box-right-half {
  transform: translateX(200px) rotateY(30deg);
}

.gift-box.opened .box-ribbon {
  opacity: 0;
  transform: scale(0.5) translateY(-50px);
}

.unboxing-message {
  margin-bottom: 32px;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.6s ease;
  
  &.visible {
    opacity: 1;
    transform: translateY(0);
  }
}

.message-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 100px;
  color: #6ee7b7;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 16px;
}

.message-title {
  font-size: 28px;
  font-weight: 700;
  color: white;
  margin-bottom: 8px;
}

.message-desc {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
}

.unboxing-actions {
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.6s ease 0.3s;
  
  &.visible {
    opacity: 1;
    transform: translateY(0);
  }
  
  :deep(.el-button) {
    background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
    border: none;
    padding: 16px 40px;
    font-size: 16px;
    font-weight: 600;
    border-radius: 12px;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(99, 102, 241, 0.4);
    }
  }
}

.reveal-content {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.8);
  opacity: 0;
  transition: all 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  
  &.visible {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

.reveal-icon {
  margin-bottom: 24px;
  animation: bounce-in 0.6s ease 0.3s both;
}

@keyframes bounce-in {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); opacity: 1; }
}

.reveal-title {
  font-size: 32px;
  font-weight: 700;
  color: white;
  margin-bottom: 12px;
  background: linear-gradient(90deg, #10b981, #34d399);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.reveal-desc {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.7);
}

.particles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

.particle {
  position: absolute;
  width: 10px;
  height: 10px;
  background: var(--color);
  border-radius: 50%;
  top: 50%;
  left: 50%;
  transform: translate(0, 0);
  animation: particle-fly 2s ease-out forwards;
  animation-delay: var(--delay);
}

@keyframes particle-fly {
  0% {
    transform: translate(0, 0) scale(1);
    opacity: 1;
  }
  100% {
    transform: translate(var(--x), var(--y)) scale(0);
    opacity: 0;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.phase-3 {
  background: rgba(0, 0, 0, 0.7);
  transition: background 1s ease;
}
</style>
