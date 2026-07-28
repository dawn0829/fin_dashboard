<template>
  <div class="split-container" :class="[direction, { 'is-dragging': isDragging }]" ref="container">
    <div class="split-pane split-pane-1" :style="pane1Style">
      <slot name="first"></slot>
    </div>
    
    <!-- 中間 HTML 分割線與拖曳區 -->
    <div 
      class="split-divider" 
      @mousedown.prevent="startDrag" 
      @touchstart.passive="startDrag"
    >
      <div class="split-divider-inner"></div>
    </div>
    
    <div class="split-pane split-pane-2" :style="pane2Style">
      <slot name="second"></slot>
    </div>
    
    <!-- 拖曳時覆蓋全螢幕，防止 iframe 或地圖 (OpenLayers) 吃掉鼠標事件 -->
    <div v-if="isDragging" class="drag-overlay" :class="direction"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  size: { 
    type: Number, 
    default: 50 
  },
  minSize: { 
    type: Number, 
    default: 0 
  },
  maxSize: { 
    type: Number, 
    default: 100 
  },
  direction: { 
    type: String, 
    default: 'horizontal',
    validator: (val) => ['horizontal', 'vertical'].includes(val)
  }
})

const emit = defineEmits(['update:size', 'resize', 'resize-end'])

const container = ref(null)
const isDragging = ref(false)
let rafId = null

const pane1Style = computed(() => {
  return {
    flexBasis: `${props.size}%`,
    width: props.direction === 'horizontal' ? `${props.size}%` : '100%',
    height: props.direction === 'vertical' ? `${props.size}%` : '100%'
  }
})

const pane2Style = computed(() => {
  const invSize = 100 - props.size
  return {
    flexBasis: `${invSize}%`,
    width: props.direction === 'horizontal' ? `${invSize}%` : '100%',
    height: props.direction === 'vertical' ? `${invSize}%` : '100%'
  }
})

const startDrag = (e) => {
  isDragging.value = true
  document.body.style.cursor = props.direction === 'horizontal' ? 'col-resize' : 'row-resize'
  document.body.style.userSelect = 'none' // 防止選取文字
}

const handleDrag = (e) => {
  if (!isDragging.value || !container.value) return

  // 優化滑動：使用 requestAnimationFrame 節流，確保動畫/重繪順暢
  if (rafId) cancelAnimationFrame(rafId)
  
  rafId = requestAnimationFrame(() => {
    const rect = container.value.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    
    let newSize = 0
    if (props.direction === 'horizontal') {
      newSize = ((clientX - rect.left) / rect.width) * 100
    } else {
      newSize = ((clientY - rect.top) / rect.height) * 100
    }
    
    // 嚴格限制 min/max 範圍
    newSize = Math.max(props.minSize, Math.min(props.maxSize, newSize))
    
    emit('update:size', newSize)
    emit('resize', newSize)
  })
}

const stopDrag = () => {
  if (isDragging.value) {
    isDragging.value = false
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    if (rafId) cancelAnimationFrame(rafId)
    emit('resize-end')
  }
}

onMounted(() => {
  document.addEventListener('mousemove', handleDrag, { passive: false })
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', handleDrag, { passive: false })
  document.addEventListener('touchend', stopDrag)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', handleDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', handleDrag)
  document.removeEventListener('touchend', stopDrag)
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<style scoped>
.split-container {
  display: flex;
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
}

.split-container.vertical {
  flex-direction: column;
}

.split-pane {
  position: relative;
  overflow: hidden; 
}

/* 切換尺寸時開啟平滑，但拖曳時關閉以優化效能 */
.split-container:not(.is-dragging) .split-pane {
  transition: flex-basis 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* 分割線容器 */
.split-divider {
  flex: 0 0 7px;
  position: relative;
  cursor: col-resize;
  background-color: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.split-container.vertical .split-divider {
  cursor: row-resize;
  width: 100%;
  height: 7px;
}

/* 視覺上的分隔線 (置中) */
.split-divider-inner {
  width: 1px;
  height: 100%;
  background-color: #e5e7eb;
  transition: background-color 0.2s ease, width 0.2s ease;
}

.split-container.vertical .split-divider-inner {
  height: 1px;
  width: 100%;
  transition: background-color 0.2s ease, height 0.2s ease;
}

/* 滑動與懸停優化反饋 */
.split-divider:hover,
.split-divider:active {
  background-color: rgba(0, 0, 0, 0.02);
}

.split-divider:hover .split-divider-inner,
.split-divider:active .split-divider-inner {
  background-color: #215f9a; /* 呼應主題色 */
  width: 2px;
}

.split-container.vertical .split-divider:hover .split-divider-inner,
.split-container.vertical .split-divider:active .split-divider-inner {
  height: 2px;
  width: 100%;
}

/* 拖曳全域遮罩，防止地圖干擾事件 */
.drag-overlay {
  position: absolute;
  inset: 0;
  z-index: 9999;
  cursor: col-resize;
}
.drag-overlay.vertical {
  cursor: row-resize;
}
</style>
