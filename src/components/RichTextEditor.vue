<template>
  <div class="rich-text-editor" :class="{ focused: isFocused }">
    <div class="editor-toolbar" v-if="showToolbar">
      <div class="toolbar-group">
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('bold') }"
          @click="formatText('bold')"
          title="加粗"
        >
          <el-icon><Bold /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('italic') }"
          @click="formatText('italic')"
          title="斜体"
        >
          <el-icon><Italic /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('underline') }"
          @click="formatText('underline')"
          title="下划线"
        >
          <el-icon><Underline /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('strike') }"
          @click="formatText('strike')"
          title="删除线"
        >
          <el-icon><Strikethrough /></el-icon>
        </button>
      </div>
      
      <div class="toolbar-divider"></div>
      
      <div class="toolbar-group">
        <button 
          class="toolbar-btn" 
          @click="formatText('blockquote')"
          title="引用"
        >
          <el-icon><ChatDotSquare /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="formatText('code-block')"
          title="代码块"
        >
          <el-icon><Document /></el-icon>
        </button>
      </div>
      
      <div class="toolbar-divider"></div>
      
      <div class="toolbar-group">
        <select 
          class="toolbar-select"
          @change="formatHeader($event)"
          title="标题"
        >
          <option value="">正文</option>
          <option value="1">标题 1</option>
          <option value="2">标题 2</option>
          <option value="3">标题 3</option>
        </select>
      </div>
      
      <div class="toolbar-divider"></div>
      
      <div class="toolbar-group">
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('list', 'bullet') }"
          @click="formatText('list', 'bullet')"
          title="无序列表"
        >
          <el-icon><UnorderedList /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          :class="{ active: activeFormat('list', 'ordered') }"
          @click="formatText('list', 'ordered')"
          title="有序列表"
        >
          <el-icon><List /></el-icon>
        </button>
      </div>
      
      <div class="toolbar-divider"></div>
      
      <div class="toolbar-group">
        <button 
          class="toolbar-btn" 
          @click="formatText('align', 'left')"
          title="左对齐"
        >
          <el-icon><AlignLeft /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="formatText('align', 'center')"
          title="居中对齐"
        >
          <el-icon><AlignCenter /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="formatText('align', 'right')"
          title="右对齐"
        >
          <el-icon><AlignRight /></el-icon>
        </button>
      </div>
      
      <div class="toolbar-divider"></div>
      
      <div class="toolbar-group">
        <button 
          class="toolbar-btn" 
          @click="insertLink"
          title="插入链接"
        >
          <el-icon><Link /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="insertImage"
          title="插入图片"
        >
          <el-icon><Picture /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="insertDivider"
          title="分割线"
        >
          <el-icon><Minus /></el-icon>
        </button>
      </div>
      
      <div class="toolbar-divider" v-if="allowUndo"></div>
      
      <div class="toolbar-group" v-if="allowUndo">
        <button 
          class="toolbar-btn" 
          @click="formatText('undo')"
          title="撤销"
        >
          <el-icon><RefreshLeft /></el-icon>
        </button>
        <button 
          class="toolbar-btn" 
          @click="formatText('redo')"
          title="重做"
        >
          <el-icon><RefreshRight /></el-icon>
        </button>
      </div>
    </div>
    
    <div 
      ref="editorRef"
      class="editor-content"
      :class="{ 'editor-placeholder': !hasContent }"
      contenteditable="true"
      @input="handleInput"
      @focus="isFocused = true"
      @blur="isFocused = false"
      v-html="modelValue"
    ></div>
    
    <input 
      type="file" 
      ref="fileInput"
      style="display: none"
      accept="image/*"
      @change="handleImageSelect"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick } from 'vue'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  ChatDotSquare,
  Document,
  UnorderedList,
  List,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link,
  Picture,
  Minus,
  RefreshLeft,
  RefreshRight
} from '@element-plus/icons-vue'

const props = defineProps<{
  modelValue: string
  placeholder?: string
  showToolbar?: boolean
  allowUndo?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const editorRef = ref<HTMLDivElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const isFocused = ref(false)
const activeFormats = ref<Record<string, string>>({})

const hasContent = computed(() => {
  return props.modelValue && props.modelValue.trim() !== '' && props.modelValue !== '<br>'
})

watch(() => props.modelValue, (newVal) => {
  if (editorRef.value && editorRef.value.innerHTML !== newVal) {
    editorRef.value.innerHTML = newVal || ''
  }
})

const handleInput = () => {
  if (editorRef.value) {
    emit('update:modelValue', editorRef.value.innerHTML)
  }
}

const formatText = (format: string, value?: string) => {
  editorRef.value?.focus()
  
  switch (format) {
    case 'bold':
      document.execCommand('bold', false)
      break
    case 'italic':
      document.execCommand('italic', false)
      break
    case 'underline':
      document.execCommand('underline', false)
      break
    case 'strike':
      document.execCommand('strikeThrough', false)
      break
    case 'blockquote':
      document.execCommand('formatBlock', false, 'blockquote')
      break
    case 'code-block':
      document.execCommand('formatBlock', false, 'pre')
      break
    case 'list':
      if (value === 'bullet') {
        document.execCommand('insertUnorderedList', false)
      } else {
        document.execCommand('insertOrderedList', false)
      }
      break
    case 'align':
      document.execCommand('justify' + value?.charAt(0).toUpperCase() + value?.slice(1), false)
      break
    case 'undo':
      document.execCommand('undo', false)
      break
    case 'redo':
      document.execCommand('redo', false)
      break
  }
  
  handleInput()
}

const formatHeader = (event: Event) => {
  const select = event.target as HTMLSelectElement
  const value = select.value
  
  editorRef.value?.focus()
  
  if (value) {
    document.execCommand('formatBlock', false, 'h' + value)
  } else {
    document.execCommand('formatBlock', false, 'p')
  }
  
  handleInput()
  select.value = ''
}

const insertLink = async () => {
  const url = prompt('请输入链接地址:', 'https://')
  if (url) {
    editorRef.value?.focus()
    document.execCommand('createLink', false, url)
    handleInput()
  }
}

const insertImage = () => {
  fileInput.value?.click()
}

const handleImageSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  
  if (file) {
    const reader = new FileReader()
    reader.onload = (e) => {
      const imgSrc = e.target?.result as string
      editorRef.value?.focus()
      document.execCommand('insertImage', false, imgSrc)
      handleInput()
    }
    reader.readAsDataURL(file)
  }
  
  target.value = ''
}

const insertDivider = () => {
  editorRef.value?.focus()
  document.execCommand('insertHorizontalRule', false)
  handleInput()
}

const activeFormat = (format: string, value?: string): boolean => {
  return activeFormats.value[format] === (value || true)
}
</script>

<style scoped>
.rich-text-editor {
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: var(--bg-tertiary);
  overflow: hidden;
  transition: all var(--transition-fast);
  
  &.focused {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
  }
}

.editor-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-color);
  gap: 4px;
}

.toolbar-group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.toolbar-divider {
  width: 1px;
  height: 24px;
  background: var(--border-color);
  margin: 0 8px;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
  
  &:hover {
    background: var(--bg-tertiary);
    color: var(--text-primary);
  }
  
  &.active {
    background: var(--primary-color);
    color: white;
  }
}

.toolbar-select {
  padding: 6px 12px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
  transition: all var(--transition-fast);
  
  &:hover,
  &:focus {
    border-color: var(--primary-color);
    outline: none;
  }
}

.editor-content {
  min-height: 300px;
  padding: 16px;
  outline: none;
  font-size: 15px;
  line-height: 1.8;
  color: var(--text-primary);
  
  &.editor-placeholder:empty:before {
    content: attr(data-placeholder);
    color: var(--text-muted);
    pointer-events: none;
  }
  
  :deep(h1) {
    font-size: 28px;
    font-weight: 700;
    margin: 20px 0 12px 0;
    color: var(--text-primary);
  }
  
  :deep(h2) {
    font-size: 24px;
    font-weight: 700;
    margin: 16px 0 10px 0;
    color: var(--text-primary);
  }
  
  :deep(h3) {
    font-size: 20px;
    font-weight: 600;
    margin: 14px 0 8px 0;
    color: var(--text-primary);
  }
  
  :deep(p) {
    margin: 8px 0;
  }
  
  :deep(ul), :deep(ol) {
    margin: 8px 0;
    padding-left: 24px;
  }
  
  :deep(li) {
    margin: 4px 0;
  }
  
  :deep(blockquote) {
    margin: 12px 0;
    padding: 12px 16px;
    background: var(--bg-secondary);
    border-left: 4px solid var(--primary-color);
    color: var(--text-secondary);
    font-style: italic;
  }
  
  :deep(pre) {
    margin: 12px 0;
    padding: 12px 16px;
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
    font-family: 'SF Mono', monospace;
    font-size: 13px;
    overflow-x: auto;
  }
  
  :deep(a) {
    color: var(--primary-color);
    text-decoration: underline;
  }
  
  :deep(img) {
    max-width: 100%;
    border-radius: var(--radius-sm);
    margin: 8px 0;
  }
  
  :deep(hr) {
    border: none;
    height: 1px;
    background: var(--border-color);
    margin: 16px 0;
  }
  
  :deep(b), :deep(strong) {
    font-weight: 700;
  }
  
  :deep(i), :deep(em) {
    font-style: italic;
  }
  
  :deep(u) {
    text-decoration: underline;
  }
  
  :deep(s), :deep(strike) {
    text-decoration: line-through;
  }
}
</style>
