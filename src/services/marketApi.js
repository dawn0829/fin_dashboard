/**
 * Market Data API Service
 * 封裝對 /api/market-data 的所有請求
 */

const BASE_URL = '/api/market-data'

/**
 * 取得個股即時資訊（snapshot + 近期 ticks + 五檔）
 * @param {string} stockCode
 * @param {Object} options
 * @param {boolean} options.includeTicks
 * @param {boolean} options.includeOrderBook
 * @param {number}  options.tickCount  - 1~1000
 * @param {number}  options.bidaskWaitSeconds
 */
export async function fetchStockRealtime(stockCode, options = {}) {
  const {
    includeTicks = true,
    includeOrderBook = true,
    tickCount = 20,
    bidaskWaitSeconds = 1.0,
  } = options

  const params = new URLSearchParams({
    include_ticks: includeTicks,
    include_order_book: includeOrderBook,
    tick_count: tickCount,
    bidask_wait_seconds: bidaskWaitSeconds,
  })

  const res = await fetch(`${BASE_URL}/stocks/${encodeURIComponent(stockCode)}/realtime?${params}`)

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `Request failed: ${res.status}`)
  }

  return res.json()
}

/**
 * 取得今日全量 ticks（從開盤 09:00 到現在，TimeRange 模式）
 * 適合初次載入圖表時使用。
 * @param {string} stockCode
 * @returns {Promise<{stock_code: string, ticks: TickItem[], count: number}>}
 */
export async function fetchTodayTicks(stockCode) {
  const res = await fetch(`${BASE_URL}/stocks/${encodeURIComponent(stockCode)}/ticks/today`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `fetchTodayTicks failed: ${res.status}`)
  }
  return res.json()
}

/**
 * 取得增量 ticks（輪詢使用）
 * 只回傳 ts > afterTs 的新筆資料。
 * @param {string} stockCode
 * @param {number} afterTs   - 最後一筆 tick 的 nanosecond timestamp（0 = 全部）
 * @param {number} fetchCount - 向後端請求的最新筆數（預設 100）
 * @returns {Promise<{stock_code: string, ticks: TickItem[], count: number}>}
 */
export async function fetchIncrementalTicks(stockCode, afterTs = 0, fetchCount = 100) {
  const params = new URLSearchParams({ after_ts: afterTs, fetch_count: fetchCount })
  const res = await fetch(
    `${BASE_URL}/stocks/${encodeURIComponent(stockCode)}/ticks/incremental?${params}`
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `fetchIncrementalTicks failed: ${res.status}`)
  }
  return res.json()
}

