/**
 * Market Data Pinia Store
 * 集中管理即時行情的查詢狀態與資料，讓 FloatingPanel（查詢）與
 * StockRealtimeChart（圖表）能共享同一份資料，無須 props drilling。
 *
 * Tick 策略：
 *   - 初次查詢：呼叫 /ticks/today 拿今日全量（TimeRange），同時拿 snapshot/五檔
 *   - 輪詢刷新：呼叫 /ticks/incremental?after_ts=<lastTs> 只拿新增的 ticks，
 *               append 到 allTicks 陣列，同時更新 snapshot/五檔
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchStockRealtime,
  fetchTodayTicks,
  fetchIncrementalTicks,
} from '@/services/marketApi.js'

export const useMarketStore = defineStore('market', () => {
  // ── 狀態 ──────────────────────────────────────────────────
  const stockCode    = ref('')
  const data         = ref(null)        // snapshot / order_book / notes
  const allTicks     = ref([])          // 今日所有 ticks（全量 + 增量累積）
  const isLoading    = ref(false)
  const isRefreshing = ref(false)       // 靜默輪詢刷新中（不觸發骨架）
  const error        = ref('')
  const lastUpdated  = ref('')

  // ── Polling ───────────────────────────────────────────────
  const pollInterval = ref(0)           // 0 = 關閉，單位 ms
  let   _pollTimer   = null

  const isPolling = computed(() => pollInterval.value > 0 && !!stockCode.value)

  /** 最後一筆 tick 的 nanosecond ts，用於增量查詢 */
  const lastTickTs = computed(() => {
    if (!allTicks.value.length) return 0
    return allTicks.value[allTicks.value.length - 1]?.ts ?? 0
  })

  function startPolling(intervalMs) {
    stopPolling()
    pollInterval.value = intervalMs
    if (intervalMs <= 0 || !stockCode.value) return
    _schedulePoll(intervalMs)
  }

  function stopPolling() {
    pollInterval.value = 0
    if (_pollTimer != null) {
      clearTimeout(_pollTimer)
      _pollTimer = null
    }
  }

  function _schedulePoll(intervalMs) {
    _pollTimer = setTimeout(async () => {
      if (!stockCode.value || pollInterval.value <= 0) return
      await _silentRefresh()
      if (pollInterval.value > 0) _schedulePoll(pollInterval.value)
    }, intervalMs)
  }

  /**
   * 靜默刷新（輪詢）：
   *   1. 取得增量 ticks（after_ts = lastTickTs）→ append 到 allTicks
   *   2. 取得最新 snapshot / 五檔（不含 ticks）
   */
  async function _silentRefresh() {
    if (!stockCode.value) return
    isRefreshing.value = true
    try {
      const [incrResult, realtimeResult] = await Promise.all([
        fetchIncrementalTicks(stockCode.value, lastTickTs.value),
        fetchStockRealtime(stockCode.value, {
          includeTicks: false,
          includeOrderBook: true,
          bidaskWaitSeconds: 0.5,
        }),
      ])

      // Append 新 ticks
      if (incrResult.ticks?.length) {
        allTicks.value = [...allTicks.value, ...incrResult.ticks]
      }

      // 更新 snapshot / 五檔
      data.value = {
        ...data.value,
        snapshot:   realtimeResult.snapshot,
        order_book: realtimeResult.order_book,
        notes:      realtimeResult.notes,
      }

      lastUpdated.value = new Date().toLocaleTimeString('zh-TW')
      error.value       = ''
    } catch (e) {
      error.value = e.message || '刷新失敗'
    } finally {
      isRefreshing.value = false
    }
  }

  // ── Derived ───────────────────────────────────────────────
  const snapshot  = computed(() => data.value?.snapshot ?? null)
  const ticks     = computed(() => allTicks.value)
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
   * 初次查詢：
   *   1. 取得今日全量 ticks（/ticks/today）
   *   2. 取得 snapshot / 五檔（/realtime，不含 ticks）
   * @param {string} code
   * @param {Object} opts
   */
  async function query(code, opts = {}) {
    const trimmed = code?.trim()
    if (!trimmed) return

    // 換股票時停止舊的輪詢
    const prevInterval = pollInterval.value
    stopPolling()

    isLoading.value = true
    error.value     = ''
    data.value      = null
    allTicks.value  = []
    stockCode.value = trimmed.toUpperCase()

    try {
      const [todayResult, realtimeResult] = await Promise.all([
        fetchTodayTicks(trimmed),
        fetchStockRealtime(trimmed, {
          includeTicks: false,   // ticks 已由 today endpoint 提供
          includeOrderBook: true,
          bidaskWaitSeconds: opts.bidaskWaitSeconds ?? 1.0,
        }),
      ])

      allTicks.value  = todayResult.ticks ?? []
      data.value      = {
        snapshot:   realtimeResult.snapshot,
        order_book: realtimeResult.order_book,
        notes:      realtimeResult.notes,
      }
      lastUpdated.value = new Date().toLocaleTimeString('zh-TW')

      // 換股後若之前有輪詢，自動恢復
      if (prevInterval > 0) startPolling(prevInterval)
    } catch (e) {
      error.value = e.message || '查詢失敗，請確認股票代號或後端是否正常'
    } finally {
      isLoading.value = false
    }
  }

  /** 清除目前資料 */
  function clear() {
    stopPolling()
    data.value        = null
    allTicks.value    = []
    error.value       = ''
    stockCode.value   = ''
    lastUpdated.value = ''
  }

  return {
    // state
    stockCode,
    data,
    allTicks,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    pollInterval,
    // computed
    snapshot,
    ticks,
    orderBook,
    notes,
    hasData,
    isPolling,
    lastTickTs,
    changeSign,
    priceClass,
    // actions
    query,
    clear,
    startPolling,
    stopPolling,
  }
})
