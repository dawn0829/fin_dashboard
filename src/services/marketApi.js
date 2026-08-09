/**
 * Market Data API Service
 * 封裝對 /api/market-data 的所有請求
 */

const BASE_URL = '/api/market-data'

function buildParams(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  })
  return search
}

/**
 * 取得個股即時資訊（snapshot + 五檔）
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

export async function searchStocks(query = '', options = {}) {
  const params = buildParams({
    q: query,
    market: options.market ?? 'all',
    industry_group: options.industryGroup,
    limit: options.limit ?? 20,
  })
  const res = await fetch(`${BASE_URL}/stocks/search?${params}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `searchStocks failed: ${res.status}`)
  }
  return res.json()
}

/**
 * 取得當日 ticks；非交易時段由後端 fallback 到最近有資料交易日。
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
 * 取得指定 timestamp 之後的 ticks。
 * 只回傳 ts > afterTs 的新筆資料。
 * @param {string} stockCode
 * @param {number} afterTs   - 最後一筆 tick 的 nanosecond timestamp（0 = 依 fetchCount 取最新批次）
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

/**
 * 取得快速區間 K 線
 * @param {string} stockCode
 * @param {'1d'|'5d'|'10d'|'1m'|'3m'|'6m'|'1y'} range
 * @returns {Promise<{stock_code: string, kbars: Array}>}
 */
export async function fetchRangeKbars(stockCode, range = '1d') {
  const params = new URLSearchParams({ range })
  const res = await fetch(`${BASE_URL}/stocks/${encodeURIComponent(stockCode)}/kbars/range?${params}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `fetchRangeKbars failed: ${res.status}`)
  }
  return res.json()
}

/**
 * 取得首頁市場焦點資料。
 * @param {'txf-near'|'sox'|'tsm-adr'|'txf-night'|'foreign-short'} indicatorId
 */
export async function fetchMarketOverview(indicatorId) {
  const res = await fetch(`${BASE_URL}/overview/${encodeURIComponent(indicatorId)}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || `fetchMarketOverview failed: ${res.status}`)
  }
  return res.json()
}
