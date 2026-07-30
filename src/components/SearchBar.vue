<template>
  <div class="search-bar-container">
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
          placeholder="股票代號，例如 2330"
          @keydown.enter="handleQuery"
          maxlength="10"
          autocomplete="off"
          spellcheck="false"
        />
        <button v-if="inputCode" class="sb-clear" @click="inputCode = ''" title="清除">✕</button>
      </div>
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

    <!-- 快速標籤 -->
    <div class="sb-tags">
      <button v-for="s in quickStocks" :key="s" class="sb-tag" @click="quickQuery(s)">
        {{ s }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useMarketStore } from '@/stores/marketStore.js'

const market = useMarketStore()
const inputCode = ref(market.stockCode || '')

const quickStocks = ['2330', '2317', '0050', '2454']

watch(() => market.stockCode, (newVal) => {
  if (newVal) inputCode.value = newVal
})

function handleQuery() {
  const code = inputCode.value.trim()
  if (!code || market.isLoading) return
  market.query(code)
}

function quickQuery(code) {
  inputCode.value = code
  market.query(code)
}
</script>

<style scoped>
.search-bar-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 12px;
  padding: 10px 14px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.02);
}

.sb-search {
  display: flex;
  gap: 8px;
  align-items: center;
}

.sb-input-wrap {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
}

.sb-search-icon {
  position: absolute;
  left: 10px;
  color: #94a3b8;
  pointer-events: none;
}

.sb-input {
  width: 100%;
  padding: 8px 28px 8px 32px;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  color: #1e293b;
  font-size: 14px;
  outline: none;
  font-family: 'JetBrains Mono', 'Courier New', monospace;
  letter-spacing: 0.06em;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.sb-input:focus {
  border-color: #1a5ea8;
  box-shadow: 0 0 0 2px rgba(26, 94, 168, 0.15);
}

.sb-input::placeholder { color: #94a3b8; }

.sb-clear {
  position: absolute;
  right: 8px;
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 11px;
  padding: 2px 4px;
  border-radius: 4px;
  transition: color 0.15s;
}

.sb-clear:hover { color: #64748b; background: #e2e8f0; }

.sb-btn {
  padding: 8px 16px;
  background: linear-gradient(135deg, #1a5ea8, #004f99);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  gap: 5px;
}

.sb-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #2563eb, #1a5ea8);
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(26, 94, 168, 0.3);
}

.sb-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

.sb-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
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
  padding: 3px 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  color: #64748b;
  font-size: 11px;
  cursor: pointer;
  font-family: 'JetBrains Mono', monospace;
  transition: all 0.15s;
}
.sb-tag:hover { border-color: #1a5ea8; color: #1a5ea8; background: #e6f0fa; }
</style>
