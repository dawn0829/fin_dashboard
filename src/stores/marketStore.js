/**
 * Market Data Pinia Store
 * 集中管理即時行情的查詢狀態與資料，讓 FloatingPanel（查詢）與
 * StockRealtimeChart（圖表）能共享同一份資料，無須 props drilling。
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchStockRealtime } from '@/services/marketApi.js'

export const useMarketStore = defineStore('market', () => {
  // ── 狀態 ──────────────────────────────────────────────────
  const stockCode   = ref('')          // 目前查詢的股票代號
  const data        = ref(null)        // API 回傳的完整資料
  const isLoading   = ref(false)
  const error       = ref('')
  const lastUpdated = ref('')

  // ── Derived ───────────────────────────────────────────────
  const snapshot  = computed(() => data.value?.snapshot ?? null)
  const ticks     = computed(() => data.value?.ticks ?? [])
  const orderBook = computed(() => data.value?.order_book ?? null)
  const notes     = computed(() => data.value?.notes ?? [])

  const hasData     = computed(() => !!data.value)
  const changeSign  = computed(() => {
    const cp = snapshot.value?.change_price
    return cp != null && cp > 0 ? '+' : ''
  })
  const priceClass  = computed(() => {
    const cp = snapshot.value?.change_price
    if (cp == null) return ''
    return cp > 0 ? 'price-up' : cp < 0 ? 'price-down' : ''
  })

  // ── Actions ───────────────────────────────────────────────
  /**
   * 查詢即時行情，由 FloatingPanel 呼叫
   * @param {string} code - 股票代號
   * @param {Object} opts - fetchStockRealtime options
   */
  async function query(code, opts = {}) {
    const trimmed = code?.trim()
    if (!trimmed) return

    isLoading.value = true
    error.value     = ''
    data.value      = null
    stockCode.value = trimmed.toUpperCase()

    try {
      data.value      = await fetchStockRealtime(trimmed, { tickCount: 30, ...opts })
      lastUpdated.value = new Date().toLocaleTimeString('zh-TW')
    } catch (e) {
      error.value = e.message || '查詢失敗，請確認股票代號或後端是否正常'
    } finally {
      isLoading.value = false
    }
  }

  /** 清除目前資料 */
  function clear() {
    data.value      = null
    error.value     = ''
    stockCode.value = ''
    lastUpdated.value = ''
  }

  return {
    // state
    stockCode,
    data,
    isLoading,
    error,
    lastUpdated,
    // computed
    snapshot,
    ticks,
    orderBook,
    notes,
    hasData,
    changeSign,
    priceClass,
    // actions
    query,
    clear,
  }
})
