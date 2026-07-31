<template>
  <div class="search-bar-container">
    <!-- 快速標籤 -->
    <div class="sb-tags">
      <button v-for="s in quickStocks" :key="s" class="sb-tag" @click="quickQuery(s)">
        {{ s }}
      </button>
    </div>

    <!-- 搜尋框區塊 -->
    <div class="sb-search">
      <div class="sb-input-wrap">
        <svg class="sb-search-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
        </svg>
        <input
          id="sb-stock-input"
          v-model="inputCode"
          class="sb-input"
          type="text"
          placeholder="股票代號"
          @keydown.enter="handleQuery"
          maxlength="10"
          autocomplete="off"
          spellcheck="false"
        />
        
        <!-- 兩個按鈕放在 input 裡面 -->
        <div class="sb-actions">
          <button v-if="inputCode" class="sb-clear" @click="inputCode = ''" title="清除">✕</button>
          <button
            class="sb-btn"
            :class="{ 'sb-btn--loading': market.isLoading }"
            :disabled="market.isLoading || !inputCode.trim()"
            @click="handleQuery"
          >
            <span v-if="market.isLoading" class="sb-spinner" />
            <span v-else>查詢</span>
          </button>
        </div>

        <!-- Dropdown for autocomplete -->
        <div v-if="showDropdown && searchResults.length" class="sb-dropdown">
          <div 
            v-for="item in searchResults" 
            :key="item.stock_code"
            class="sb-dropdown-item"
            @click="selectResult(item)"
          >
            <span class="sb-dropdown-code">{{ item.stock_code }}</span>
            <span class="sb-dropdown-name">{{ item.stock_name }}</span>
            <span class="sb-dropdown-market">{{ item.market }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/marketStore.js'

const market = useMarketStore()
const inputCode = ref(market.stockCode || '')
const quickStocks = ['2330', '2317', '0050', '2454']

const searchResults = ref([])
const showDropdown = ref(false)
let searchTimeout = null

watch(inputCode, (newVal) => {
  if (!newVal.trim()) {
    searchResults.value = []
    showDropdown.value = false
    return
  }
  
  if (newVal === market.stockCode) {
    return
  }

  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(async () => {
    try {
      const res = await fetch(`/api/market-data/stocks/search?q=${encodeURIComponent(newVal.trim())}`)
      if (res.ok) {
        searchResults.value = await res.json()
        showDropdown.value = true
      }
    } catch (e) {
      console.error(e)
    }
  }, 300)
})

watch(() => market.stockCode, (newVal) => {
  if (newVal) {
    inputCode.value = newVal
    showDropdown.value = false
  }
})

function handleQuery() {
  const code = inputCode.value.trim()
  if (!code || market.isLoading) return
  showDropdown.value = false
  market.query(code)
}

function quickQuery(code) {
  inputCode.value = code
  showDropdown.value = false
  market.query(code)
}

function selectResult(item) {
  inputCode.value = item.stock_code
  showDropdown.value = false
  market.query(item.stock_code)
}

function handleClickOutside(e) {
  if (!e.target.closest('.sb-input-wrap')) {
    showDropdown.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.search-bar-container {
  display: flex;
  flex-direction: row; /* 水平排列 */
  justify-content: flex-start; /* 靠最左側 */
  align-items: center;
  gap: 12px;
  background: transparent; /* 移除外框背景，讓它融入 header 上方 */
  width: 100%;
}

.sb-search {
  display: flex;
  align-items: center;
  width: 280px; /* 給予適當寬度 */
}

.sb-input-wrap {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
}

.sb-search-icon {
  position: absolute;
  left: 12px;
  color: #94a3b8;
  pointer-events: none;
}

.sb-input {
  width: 100%;
  padding: 8px 90px 8px 36px; /* 右側留空間給兩個按鈕 */
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 20px; /* 圓角膠囊造型 */
  color: #1e293b;
  font-size: 14px;
  outline: none;
  font-family: 'JetBrains Mono', 'Courier New', monospace;
  letter-spacing: 0.06em;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
}

.sb-input:focus {
  border-color: #1a5ea8;
  box-shadow: 0 0 0 2px rgba(26, 94, 168, 0.15);
}

.sb-input::placeholder { color: #94a3b8; font-family: 'Inter', sans-serif; letter-spacing: normal; }

/* 放在 input 裡面的按鈕群組 */
.sb-actions {
  position: absolute;
  right: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.sb-clear {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 12px;
  padding: 4px;
  border-radius: 50%;
  transition: all 0.15s;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
}

.sb-clear:hover { color: #64748b; background: #f1f5f9; }

.sb-btn {
  padding: 5px 12px;
  background: linear-gradient(135deg, #1a5ea8, #004f99);
  border: none;
  border-radius: 16px;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
}

.sb-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #2563eb, #1a5ea8);
  box-shadow: 0 2px 6px rgba(26, 94, 168, 0.3);
}

.sb-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.sb-spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: sb-spin 0.7s linear infinite;
}

@keyframes sb-spin { to { transform: rotate(360deg); } }

/* ── Quick Tags ─────────────────────────────────── */
.sb-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.sb-tag {
  padding: 4px 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  color: #64748b;
  font-size: 11px;
  cursor: pointer;
  font-family: 'JetBrains Mono', monospace;
  transition: all 0.15s;
  box-shadow: 0 1px 2px rgba(0,0,0,0.02);
}
.sb-tag:hover { border-color: #1a5ea8; color: #1a5ea8; background: #f8fafc; }

/* ── Dropdown ───────────────────────────────────── */
.sb-dropdown {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  max-height: 300px;
  overflow-y: auto;
  z-index: 100;
  padding: 4px 0;
}

.sb-dropdown-item {
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.sb-dropdown-item:hover {
  background: #f1f5f9;
}

.sb-dropdown-code {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 600;
  color: #1a5ea8;
  width: 60px;
}

.sb-dropdown-name {
  color: #1e293b;
  flex: 1;
}

.sb-dropdown-market {
  font-size: 11px;
  color: #94a3b8;
  background: #f8fafc;
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid #e2e8f0;
}
</style>

