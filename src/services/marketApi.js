/**
 * Market Data API Service
 * 封裝對 /api/market-data 的所有請求
 */

const BASE_URL = '/api/market-data'

/**
 * 取得個股即時資訊
 * @param {string} stockCode - 股票代號，例如 "2330"
 * @param {Object} options
 * @param {boolean} options.includeTicks - 是否包含 ticks（預設 true）
 * @param {boolean} options.includeOrderBook - 是否包含五檔（預設 true）
 * @param {number} options.tickCount - 回傳 tick 筆數（1~200，預設 20）
 * @param {number} options.bidaskWaitSeconds - 等待五檔串流秒數（預設 1.0）
 * @returns {Promise<StockRealtimeResponse>}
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
