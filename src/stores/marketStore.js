/**
 * Market Data Pinia Store
 * 集中管理即時行情的查詢狀態與資料，讓 FloatingPanel（查詢）與
 * StockRealtimeChart（圖表）能共享同一份資料，無須 props drilling。
 *
 * 資料策略：
 *   - 即時模式：抓當日完整 ticks 畫買賣線，同時拿 snapshot/五檔
 *   - 歷史模式：按需抓一日到一年 K 線，與即時資料分開保存
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  fetchStockRealtime,
  fetchTodayTicks,
  fetchRangeKbars,
  searchStocks,
} from '@/services/marketApi.js'

export const useMarketStore = defineStore('market', () => {
  // ── 狀態 ──────────────────────────────────────────────────
  const stockCode    = ref('')
  const stockName    = ref('')
  const stockProfile = ref(null)
  const data         = ref(null)        // snapshot / order_book / notes
  const allTicks     = ref([])          // 即時當日完整 ticks
  const rangeKbars   = ref({})          // 歷史快速區間 K 線快取
  const rangeMeta    = ref({})          // 區間資料來源與提示
  const isLoading    = ref(false)
  const error        = ref('')
  const lastUpdated  = ref('')

  // ── Derived ───────────────────────────────────────────────
  const snapshot  = computed(() => data.value?.snapshot ?? null)
  const ticks     = computed(() => allTicks.value)
  const orderBook = computed(() => data.value?.order_book ?? null)
  const notes     = computed(() => data.value?.notes ?? [])
  const displayName = computed(() => stockName.value || stockProfile.value?.stock_name || stockCode.value)

  const hasRangeData = computed(() => Object.values(rangeKbars.value).some(rows => rows?.length))
  const hasData     = computed(() => !!data.value || allTicks.value.length > 0 || hasRangeData.value)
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
   *   1. 取得當日完整 ticks
   *   2. 取得 snapshot / 五檔（/realtime，不含 ticks）
   * @param {string} code
   * @param {Object} opts
   */
  async function query(identifier, opts = {}) {
    const trimmed = identifier?.trim()
    if (!trimmed) return
    const providedProfile = opts.profile ?? opts.stock ?? null

    isLoading.value = true
    error.value     = ''
    data.value      = null
    allTicks.value  = []
    rangeKbars.value = {}
    rangeMeta.value  = {}
    stockCode.value = providedProfile?.stock_code ?? trimmed.toUpperCase()
    stockName.value = providedProfile?.stock_name ?? trimmed
    stockProfile.value = providedProfile

    try {
      const profilePromise = providedProfile
        ? Promise.resolve([providedProfile])
        : searchStocks(trimmed, { limit: 5 }).catch(() => [])

      const [todaySettled, realtimeSettled, profileResults] = await Promise.all([
        fetchTodayTicks(trimmed).then(
          value => ({ ok: true, value }),
          error => ({ ok: false, error }),
        ),
        fetchStockRealtime(trimmed, {
          includeTicks: false,   // 即時 ticks 已由 today endpoint 提供
          includeOrderBook: true,
          bidaskWaitSeconds: opts.bidaskWaitSeconds ?? 1.0,
        }).then(
          value => ({ ok: true, value }),
          error => ({ ok: false, error }),
        ),
        profilePromise,
      ])
      const todayTicksResult = todaySettled.ok ? todaySettled.value : null
      const realtimeResult = realtimeSettled.ok ? realtimeSettled.value : null
      const partialNotes = []

      if (!todaySettled.ok) {
        partialNotes.push(`最近交易日 ticks 取得失敗：${todaySettled.error?.message || todaySettled.error}`)
      }
      if (!realtimeSettled.ok) {
        partialNotes.push(`即時 snapshot 取得失敗，改用 ticks fallback：${realtimeSettled.error?.message || realtimeSettled.error}`)
      }
      if (!todayTicksResult && !realtimeResult) {
        throw new Error(partialNotes.join('；') || '行情資料取得失敗')
      }

      const resolvedCode = realtimeResult?.stock_code || todayTicksResult?.stock_code || providedProfile?.stock_code || stockCode.value
      const resolvedProfile = providedProfile
        || (profileResults ?? []).find(item => item.stock_code === resolvedCode)
        || (profileResults ?? [])[0]
      const mergedTicks = todayTicksResult?.ticks ?? realtimeResult?.ticks ?? []
      const fallbackSnapshot = realtimeResult?.snapshot ?? snapshotFromTicks(mergedTicks, resolvedCode)

      stockCode.value = resolvedCode
      stockName.value = resolvedProfile?.stock_name ?? stockName.value
      stockProfile.value = resolvedProfile ?? stockProfile.value
      allTicks.value  = mergedTicks
      data.value      = {
        snapshot:   fallbackSnapshot,
        order_book: realtimeResult?.order_book ?? null,
        notes:      [
          ...(todayTicksResult?.notes ?? []),
          ...(realtimeResult?.notes ?? []),
          ...partialNotes,
        ],
      }
      lastUpdated.value = new Date().toLocaleTimeString('zh-TW')
    } catch (e) {
      error.value = e.message || '查詢失敗，請確認公司名稱或後端是否正常'
    } finally {
      isLoading.value = false
    }
  }

  async function fetchRangeHistory(range) {
    if (!stockCode.value) return
    if (rangeKbars.value[range]?.length) return
    isLoading.value = true
    try {
      const res = await fetchRangeKbars(stockCode.value, range)
      error.value = ''
      rangeKbars.value = {
        ...rangeKbars.value,
        [range]: res.kbars || res.bars || [],
      }
      rangeMeta.value = {
        ...rangeMeta.value,
        [range]: res,
      }
    } catch (e) {
      error.value = e.message || '取得區間 K 線失敗'
    } finally {
      isLoading.value = false
    }
  }

  /** 清除目前資料 */
  function clear() {
    data.value        = null
    allTicks.value    = []
    rangeKbars.value  = {}
    rangeMeta.value   = {}
    error.value       = ''
    stockCode.value   = ''
    stockName.value   = ''
    stockProfile.value = null
    lastUpdated.value = ''
  }

  function snapshotFromTicks(ticks, code) {
    const rows = (ticks ?? []).filter(tick => Number.isFinite(Number(tick?.close)))
    if (!rows.length) return null

    const first = rows[0]
    const last = rows[rows.length - 1]
    const prices = rows.map(tick => Number(tick.close))
    const volumes = rows
      .map(tick => Number(tick.volume))
      .filter(value => Number.isFinite(value))

    return {
      ts: last.ts ?? null,
      code,
      exchange: null,
      open: Number(first.close),
      high: Math.max(...prices),
      low: Math.min(...prices),
      close: Number(last.close),
      average_price: null,
      volume: Number.isFinite(Number(last.volume)) ? Number(last.volume) : null,
      total_volume: volumes.length ? volumes.reduce((sum, value) => sum + value, 0) : null,
      amount: null,
      total_amount: null,
      change_price: null,
      change_rate: null,
      buy_price: Number.isFinite(Number(last.bid_price)) ? Number(last.bid_price) : null,
      buy_volume: Number.isFinite(Number(last.bid_volume)) ? Number(last.bid_volume) : null,
      sell_price: Number.isFinite(Number(last.ask_price)) ? Number(last.ask_price) : null,
      sell_volume: Number.isFinite(Number(last.ask_volume)) ? Number(last.ask_volume) : null,
      volume_ratio: null,
    }
  }

  return {
    // state
    stockCode,
    stockName,
    stockProfile,
    data,
    allTicks,
    rangeKbars,
    rangeMeta,
    isLoading,
    error,
    lastUpdated,
    // computed
    snapshot,
    ticks,
    orderBook,
    notes,
    displayName,
    hasData,
    changeSign,
    priceClass,
    // actions
    query,
    clear,
    fetchRangeHistory,
  }

})
