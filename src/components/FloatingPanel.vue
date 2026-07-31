<template>
  <div class="absolute top-5 right-[68px] z-[100] pointer-events-auto">
    <div class="fp-card">

      <!-- ── 標題列 ────────────────────────────────────────── -->
      <div class="fp-header">
        <div class="fp-header-left">
          <svg class="fp-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
          <span class="fp-title">最近十筆買賣</span>
        </div>
        <button class="fp-close-btn" @click="emit('collapse')" title="收合面板">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m18 15-6-6-6 6" />
          </svg>
        </button>
      </div>

      <!-- ── 內容區 ────────────────────────────────────────── -->
      <div class="fp-body">
        <div v-if="!market.hasData" class="fp-empty">
          等待查詢...
        </div>
        
        <div v-else class="fp-list">
          <div class="fp-list-header">
            <span>時間</span>
            <span class="text-right">成交價</span>
            <span class="text-right">單量</span>
          </div>
          
          <TransitionGroup name="list">
            <div 
              v-for="(tick, i) in recentTicks" 
              :key="tick.ts || i"
              class="fp-row"
            >
              <span class="fp-time">{{ formatTime(tick.datetime) }}</span>
              <span class="fp-price" :class="getTickClass(tick)">{{ tick.close }}</span>
              <span class="fp-vol">{{ tick.volume }}</span>
            </div>
          </TransitionGroup>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useMarketStore } from '@/stores/marketStore.js'

const emit = defineEmits(['collapse'])
const market = useMarketStore()

// 取最後 10 筆，並反轉讓最新的在上面
const recentTicks = computed(() => {
  if (!market.ticks || market.ticks.length === 0) return []
  return market.ticks.slice(-10).reverse()
})

function formatTime(dt) {
  if (!dt) return '--:--:--'
  return dt.slice(11, 19)
}

function getTickClass(tick) {
  // tick_type 1 通常代表外盤(買進)呈紅色，2 代表內盤(賣出)呈綠色
  if (tick.tick_type === 1) return 'tick-up'
  if (tick.tick_type === 2) return 'tick-down'
  return ''
}
</script>

<style scoped>
.fp-card {
  width: 260px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 12px;
  padding: 12px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.02);
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-family: 'Inter', 'Noto Sans TC', sans-serif;
  color: #334155;
}

.fp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 8px;
}

.fp-header-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.fp-icon { color: #1a5ea8; }

.fp-title {
  font-size: 13px;
  font-weight: 700;
  color: #1a3a6a;
  letter-spacing: 0.03em;
}

.fp-close-btn {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 3px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  transition: all 0.15s;
}

.fp-close-btn:hover { color: #1a3a6a; background: #f1f5f9; }

.fp-body {
  min-height: 100px;
}

.fp-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100px;
  color: #94a3b8;
  font-size: 13px;
}

.fp-list {
  display: flex;
  flex-direction: column;
  font-size: 12px;
}

.fp-list-header {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  padding: 4px 0 8px;
  color: #64748b;
  font-size: 11px;
  border-bottom: 1px solid #f1f5f9;
  margin-bottom: 4px;
}

.fp-row {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  padding: 4px 0;
  align-items: center;
  border-bottom: 1px dashed #f1f5f9;
}
.fp-row:last-child {
  border-bottom: none;
}

.fp-time {
  color: #64748b;
  font-family: 'JetBrains Mono', monospace;
}

.fp-price {
  text-align: right;
  font-weight: 600;
  font-family: 'JetBrains Mono', monospace;
  color: #334155;
}

.fp-vol {
  text-align: right;
  color: #475569;
}

.tick-up { color: #ef4444; }
.tick-down { color: #22c55e; }

/* Transitions */
.list-move,
.list-enter-active,
.list-leave-active {
  transition: all 0.3s ease;
}
.list-enter-from { opacity: 0; transform: translateX(-10px); }
.list-leave-to { opacity: 0; transform: translateX(10px); }
.list-leave-active { position: absolute; }
</style>
