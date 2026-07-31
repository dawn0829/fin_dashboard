<template>
  <div class="stock-chart-panel">
    <!-- ── 查詢區塊 ─────────────────────────────────────────── -->
    <div class="search-bar-wrapper">
      <SearchBar />
    </div>

    <!-- ── 空狀態 ─────────────────────────────────────────── -->
    <Transition name="fade">
      <div v-if="!market.hasData && !market.isLoading && !market.error" class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" class="empty-icon">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
        <p class="empty-title">即時行情</p>
        <p class="empty-hint">在左上角面板輸入股票代號開始查詢</p>
      </div>
    </Transition>

    <!-- ── 載入骨架 ─────────────────────────────────────────── -->
    <div v-if="market.isLoading" class="skeleton-wrapper">
      <div class="skeleton-header" />
      <div class="skeleton-chart" />
      <div class="skeleton-grid">
        <div class="skeleton-card" v-for="i in 4" :key="i" />
      </div>
    </div>

    <!-- ── 主內容 ─────────────────────────────────────────── -->
    <div v-if="market.hasData && !market.isLoading" class="content-wrapper">

      <!-- 股票 Header -->
      <div class="stock-header">
        <div class="stock-title-group">
          <span class="stock-code-badge">{{ market.stockCode }}</span>
          <span class="stock-price" :class="market.priceClass">
            {{ market.snapshot?.close ?? '--' }}
          </span>
          <span class="stock-change" :class="market.priceClass">
            {{ market.changeSign }}{{ market.snapshot?.change_price ?? '--' }}
            ({{ market.changeSign }}{{ market.snapshot?.change_rate != null
              ? market.snapshot.change_rate.toFixed(2) : '--' }}%)
          </span>
        </div>
        <div class="stock-meta">
          <span>開盤 <b>{{ market.snapshot?.open ?? '--' }}</b></span>
          <span>最高 <b class="c-up">{{ market.snapshot?.high ?? '--' }}</b></span>
          <span>最低 <b class="c-down">{{ market.snapshot?.low ?? '--' }}</b></span>
          <span>均價 <b>{{ market.snapshot?.average_price ?? '--' }}</b></span>
          <span>總量 <b>{{ formatVolume(market.snapshot?.total_volume) }}</b></span>
          <div class="meta-right">
            <!-- ── 輪詢控制列 ────────────────────────────── -->
            <div class="poll-controls">
              <!-- 狀態指示燈 -->
              <span
                class="poll-dot"
                :class="{ 'poll-dot--active': market.isPolling, 'poll-dot--refreshing': market.isRefreshing }"
                :title="market.isPolling ? `每 ${pollIntervalSec}s 自動刷新` : '自動刷新已停止'"
              />

              <!-- 間隔選擇 -->
              <select
                v-model="selectedInterval"
                class="poll-select"
                :disabled="market.isPolling"
                title="刷新間隔"
              >
                <option v-for="opt in intervalOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>

              <!-- 開啟 / 停止 按鈕 -->
              <button
                class="poll-toggle-btn"
                :class="{ 'poll-toggle-btn--stop': market.isPolling }"
                @click="togglePolling"
                :title="market.isPolling ? '停止自動刷新' : '開始自動刷新'"
              >
                <template v-if="market.isPolling">
                  <!-- Stop icon -->
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="4" y="4" width="16" height="16" rx="2"/>
                  </svg>
                  停止
                </template>
                <template v-else>
                  <!-- Play icon -->
                  <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21"/>
                  </svg>
                  自動刷新
                </template>
              </button>
            </div>

            <span class="last-updated">{{ market.lastUpdated }} 更新</span>
            <button class="refresh-btn" @click="market.query(market.stockCode)" title="重新整理">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- 圖表 + 五檔 -->
      <div class="chart-and-book">
        <!-- ECharts -->
        <div class="chart-container">
          <div class="chart-tabs">
            <button
              v-for="tab in chartTabs" :key="tab.id"
              class="chart-tab" :class="{ active: activeTab === tab.id }"
              @click="activeTab = tab.id"
            >{{ tab.label }}</button>
          </div>
          <div ref="chartEl" class="echarts-canvas" />
        </div>

        <!-- 五檔 -->
        <div class="order-book-panel" v-if="market.orderBook">
          <div class="book-title">五檔買賣</div>
          <div class="book-side asks">
            <div
              v-for="(ask, i) in [...(market.orderBook.asks ?? [])].reverse()"
              :key="'ask-' + i" class="book-row"
            >
              <span class="book-label">賣{{ market.orderBook.asks.length - i }}</span>
              <div class="book-bar-wrap">
                <div class="book-bar bar-ask" :style="{ width: barW(ask.volume) + '%' }" />
              </div>
              <span class="book-vol">{{ ask.volume }}</span>
              <span class="book-price c-up">{{ ask.price }}</span>
            </div>
          </div>
          <div class="book-mid">{{ market.snapshot?.close ?? '--' }}</div>
          <div class="book-side bids">
            <div
              v-for="(bid, i) in (market.orderBook.bids ?? [])"
              :key="'bid-' + i" class="book-row"
            >
              <span class="book-label">買{{ i + 1 }}</span>
              <div class="book-bar-wrap">
                <div class="book-bar bar-bid" :style="{ width: barW(bid.volume) + '%' }" />
              </div>
              <span class="book-vol">{{ bid.volume }}</span>
              <span class="book-price c-down">{{ bid.price }}</span>
            </div>
          </div>
          <div class="book-source">{{ market.orderBook.source }}</div>
        </div>
      </div>

      <!-- Notes -->
      <div v-if="market.notes.length" class="notes-bar">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
        {{ market.notes.join('；') }}
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import { useMarketStore } from '@/stores/marketStore.js'
import SearchBar from './SearchBar.vue'

const market    = useMarketStore()
const chartEl   = ref(null)
const activeTab = ref('tick')

// ── 輪詢設定 ─────────────────────────────────────────────────
const intervalOptions = [
  { label: '5 秒',  value: 5000  },
  { label: '10 秒', value: 10000 },
  { label: '30 秒', value: 30000 },
  { label: '60 秒', value: 60000 },
]
const selectedInterval = ref(10000)
const pollIntervalSec  = computed(() => selectedInterval.value / 1000)

function togglePolling() {
  if (market.isPolling) {
    market.stopPolling()
  } else {
    market.startPolling(selectedInterval.value)
  }
}

const chartTabs = [
  { id: 'tick',  label: 'Tick 成交' },
  { id: 'price', label: '價格走勢' },
  { id: 'kline', label: '1分鐘 K 棒' },
]

// ── ECharts ──────────────────────────────────────────────────
let chart = null

function initChart() {
  if (!chartEl.value) return
  chart?.dispose()
  chart = echarts.init(chartEl.value)
}

function renderTickChart(ticks) {
  if (!chart || !ticks.length) return

  const times  = ticks.map(t => t.datetime ? t.datetime.slice(11, 19) : '')
  const prices = ticks.map(t => t.close)
  const vols   = ticks.map(t => t.volume)
  const base   = prices[0] ?? 0

  chart.setOption({
    backgroundColor: 'transparent',
    animation: true,
    animationDuration: 400,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#cbd5e1',
      textStyle: { color: '#334155', fontSize: 12 },
      formatter(params) {
        const p = params[0], v = params[1]
        return `<b>${p.axisValue}</b><br/>成交：${p.value}<br/>量：${v?.value ?? '--'}`
      },
    },
    grid: [
      { left: 58, right: 16, top: 16, bottom: 96 },
      { left: 58, right: 16, top: '72%', bottom: 32 },
    ],
    xAxis: [
      { type: 'category', data: times, gridIndex: 0, axisLabel: { color: '#64748b', fontSize: 11 }, axisLine: { lineStyle: { color: '#cbd5e1' } } },
      { type: 'category', data: times, gridIndex: 1, axisLabel: { color: '#64748b', fontSize: 10 }, axisLine: { lineStyle: { color: '#cbd5e1' } } },
    ],
    yAxis: [
      { type: 'value', gridIndex: 0, scale: true, splitLine: { lineStyle: { color: '#f1f5f9' } }, axisLabel: { color: '#64748b', fontSize: 11 } },
      { type: 'value', gridIndex: 1, splitLine: { lineStyle: { color: '#f1f5f9' } }, axisLabel: { color: '#64748b', fontSize: 10 } },
    ],
    dataZoom: [
      { type: 'inside', xAxisIndex: [0, 1], start: 0, end: 100 },
      { type: 'slider', xAxisIndex: [0, 1], bottom: 5, height: 22, borderColor: '#cbd5e1', fillerColor: 'rgba(26,94,168,0.1)', textStyle: { color: '#64748b' } },
    ],
    series: [
      {
        name: '成交價', type: 'line', xAxisIndex: 0, yAxisIndex: 0,
        data: prices, smooth: 0.3, showSymbol: false,
        lineStyle: { width: 2, color: '#1a5ea8' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(26,94,168,0.2)' },
            { offset: 1, color: 'rgba(26,94,168,0.02)' },
          ])
        },
        markLine: {
          silent: true, symbol: 'none',
          data: [{ yAxis: base, lineStyle: { color: '#ea580c', type: 'dashed', width: 1 } }],
          label: { show: false },
        },
      },
      {
        name: '成交量', type: 'bar', xAxisIndex: 1, yAxisIndex: 1,
        data: vols, barMaxWidth: 8,
        itemStyle: {
          color: (p) => prices[p.dataIndex] >= base ? '#ef4444' : '#22c55e'
        },
      },
    ],
  }, true)
}

function renderPriceChart(ticks) {
  if (!chart || !ticks.length) return

  const times  = ticks.map(t => t.datetime ? t.datetime.slice(11, 19) : '')
  const prices = ticks.map(t => t.close)

  chart.setOption({
    backgroundColor: 'transparent',
    animation: true,
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#cbd5e1',
      textStyle: { color: '#334155', fontSize: 12 },
    },
    grid: { left: 58, right: 16, top: 16, bottom: 48 },
    xAxis: { type: 'category', data: times, axisLabel: { color: '#64748b', fontSize: 11 }, axisLine: { lineStyle: { color: '#cbd5e1' } } },
    yAxis: { type: 'value', scale: true, splitLine: { lineStyle: { color: '#f1f5f9' } }, axisLabel: { color: '#64748b', fontSize: 11 } },
    dataZoom: [
      { type: 'inside', start: 0, end: 100 },
      { type: 'slider', bottom: 5, height: 22, borderColor: '#cbd5e1', fillerColor: 'rgba(139,92,246,0.1)', textStyle: { color: '#64748b' } },
    ],
    series: [{
      name: '成交價', type: 'line', data: prices, smooth: 0.4, showSymbol: false,
      lineStyle: { width: 2, color: '#8b5cf6' },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(139,92,246,0.2)' },
          { offset: 1, color: 'rgba(139,92,246,0.02)' },
        ])
      },
    }],
  }, true)
}

/**
 * 把 ticks 聚合為分鐘 OHLCV K 棒
 * @param {Array} ticks
 * @returns {Array<{time, open, high, low, close, volume}>}
 */
function ticksToMinuteKline(ticks) {
  const buckets = new Map()
  for (const t of ticks) {
    if (!t.datetime || t.close == null) continue
    // 截斷到分鐘："2025-07-31T09:01:23" -> "09:01"
    const minKey = t.datetime.slice(11, 16)
    if (!buckets.has(minKey)) {
      buckets.set(minKey, { time: minKey, open: t.close, high: t.close, low: t.close, close: t.close, volume: 0 })
    }
    const b = buckets.get(minKey)
    if (t.close > b.high)  b.high  = t.close
    if (t.close < b.low)   b.low   = t.close
    b.close  = t.close
    b.volume += (t.volume ?? 0)
  }
  return [...buckets.values()].sort((a, b) => a.time.localeCompare(b.time))
}

function renderKlineChart(ticks) {
  if (!chart || !ticks.length) return
  const bars = ticksToMinuteKline(ticks)
  if (!bars.length) return

  const times  = bars.map(b => b.time)
  const ohlc   = bars.map(b => [b.open, b.close, b.low, b.high])
  const vols   = bars.map(b => b.volume)
  const base   = market.snapshot?.open ?? bars[0]?.open ?? 0

  chart.setOption({
    backgroundColor: 'transparent',
    animation: false,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#cbd5e1',
      textStyle: { color: '#334155', fontSize: 12 },
      formatter(params) {
        const k = params.find(p => p.seriesName === 'K棒')
        const v = params.find(p => p.seriesName === '量')
        if (!k) return ''
        const [o, c, l, h] = k.value
        return [
          `<b>${k.axisValue}</b>`,
          `開 ${o}　收 ${c}`,
          `<span style="color:#22c55e">低 ${l}</span>　<span style="color:#ef4444">高 ${h}</span>`,
          `量 ${v?.value ?? '--'}`,
        ].join('<br/>')
      },
    },
    grid: [
      { left: 62, right: 16, top: 16, bottom: 96 },
      { left: 62, right: 16, top: '72%', bottom: 32 },
    ],
    xAxis: [
      { type: 'category', data: times, gridIndex: 0, axisLabel: { color: '#64748b', fontSize: 11 }, axisLine: { lineStyle: { color: '#cbd5e1' } }, boundaryGap: true },
      { type: 'category', data: times, gridIndex: 1, axisLabel: { color: '#64748b', fontSize: 10 }, axisLine: { lineStyle: { color: '#cbd5e1' } }, boundaryGap: true },
    ],
    yAxis: [
      { type: 'value', gridIndex: 0, scale: true, splitLine: { lineStyle: { color: '#f1f5f9' } }, axisLabel: { color: '#64748b', fontSize: 11 } },
      { type: 'value', gridIndex: 1, splitLine: { lineStyle: { color: '#f1f5f9' } }, axisLabel: { color: '#64748b', fontSize: 10 } },
    ],
    dataZoom: [
      { type: 'inside', xAxisIndex: [0, 1], start: Math.max(0, 100 - Math.ceil(6000 / bars.length)), end: 100 },
      { type: 'slider', xAxisIndex: [0, 1], bottom: 5, height: 22, borderColor: '#cbd5e1', fillerColor: 'rgba(245,158,11,0.12)', textStyle: { color: '#64748b' } },
    ],
    series: [
      {
        name: 'K棒', type: 'candlestick', xAxisIndex: 0, yAxisIndex: 0,
        data: ohlc,
        itemStyle: {
          color: '#ef4444',        // 陽線（漲）填充
          color0: '#22c55e',       // 陰線（跌）填充
          borderColor:  '#ef4444',
          borderColor0: '#22c55e',
        },
        markLine: {
          silent: true, symbol: 'none',
          data: [{ yAxis: base, lineStyle: { color: '#ea580c', type: 'dashed', width: 1 } }],
          label: { show: false },
        },
      },
      {
        name: '量', type: 'bar', xAxisIndex: 1, yAxisIndex: 1,
        data: vols, barMaxWidth: 12,
        itemStyle: {
          color: (p) => (ohlc[p.dataIndex]?.[1] ?? 0) >= (ohlc[p.dataIndex]?.[0] ?? 0) ? '#ef4444' : '#22c55e'
        },
      },
    ],
  }, true)
}

function drawChart() {
  nextTick(() => {
    // 若 ECharts 實例已存在，但 DOM 元素已經因為 v-if 重新建立而改變，則需銷毀重建
    if (chart && chart.getDom() !== chartEl.value) {
      chart.dispose()
      chart = null
    }
    
    if (!chart) initChart()
    const t = market.ticks
    if (activeTab.value === 'tick')  renderTickChart(t)
    if (activeTab.value === 'price') renderPriceChart(t)
    if (activeTab.value === 'kline') renderKlineChart(t)
  })
}

// 當 store 資料更新時重繪（初次查詢 or 靜默刷新）
watch(() => market.data, (v) => { if (v) drawChart() })
// 輪詢增量 append 後也觸發重繪
watch(() => market.allTicks.length, () => { if (market.hasData) drawChart() })
watch(activeTab, () => { if (market.hasData) drawChart() })

// Resize observer
let resizeObs = null
watch(chartEl, (el) => {
  if (!el) return
  resizeObs?.disconnect()
  resizeObs = new ResizeObserver(() => chart?.resize())
  resizeObs.observe(el)
})

onUnmounted(() => {
  market.stopPolling()
  resizeObs?.disconnect()
  chart?.dispose()
})

// ── Utils ─────────────────────────────────────────────────────
function formatVolume(v) {
  if (v == null) return '--'
  return v >= 10000 ? (v / 10000).toFixed(1) + '萬' : String(v)
}

const maxVol = () => {
  const ob = market.orderBook
  if (!ob) return 1
  return Math.max(...[...ob.bids, ...ob.asks].map(x => x.volume ?? 0), 1)
}

function barW(vol) {
  return Math.max(4, Math.round((vol / maxVol()) * 100))
}
</script>

<style scoped>
.stock-chart-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f8fafc;
  color: #334155;
  font-family: 'Inter', 'Noto Sans TC', sans-serif;
  overflow: hidden;
}

.search-bar-wrapper {
  padding: 16px 16px 4px;
  flex-shrink: 0;
}

/* ── Empty ──────────────────────────────────────── */
.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.empty-icon { color: #cbd5e1; }
.empty-title { font-size: 16px; font-weight: 700; color: #1e293b; margin: 0; }
.empty-hint  { font-size: 13px; color: #64748b; margin: 0; }

/* ── Skeleton ───────────────────────────────────── */
.skeleton-wrapper {
  flex: 1;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow: hidden;
}
.skeleton-header {
  height: 64px; border-radius: 10px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
}
.skeleton-chart {
  flex: 1; border-radius: 10px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
}
.skeleton-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; height: 60px; }
.skeleton-card {
  border-radius: 8px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: shimmer 1.2s infinite;
}
@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ── Content ────────────────────────────────────── */
.content-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 12px 16px;
  gap: 10px;
}

/* Stock Header */
.stock-header {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 11px 16px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}
.stock-title-group { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.stock-code-badge {
  background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 5px;
  padding: 2px 10px; font-size: 13px; font-weight: 700; color: #1a5ea8;
  font-family: 'JetBrains Mono', monospace; letter-spacing: 0.08em;
}
.stock-price  { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
.stock-change { font-size: 13px; font-weight: 600; }

.price-up   { color: #ef4444; }
.price-down { color: #22c55e; }
.c-up   { color: #ef4444; }
.c-down { color: #22c55e; }

.stock-meta {
  display: flex; align-items: center; gap: 14px;
  font-size: 12px; color: #64748b; flex-wrap: wrap;
}
.stock-meta b { color: #334155; font-weight: 600; }
.meta-right   { display: flex; align-items: center; gap: 6px; margin-left: auto; flex-wrap: wrap; }
.last-updated { font-size: 11px; color: #94a3b8; }
.refresh-btn  {
  background: none; border: none; color: #94a3b8; cursor: pointer;
  padding: 3px; border-radius: 4px; display: flex; align-items: center;
  transition: color 0.15s;
}
.refresh-btn:hover { color: #1a5ea8; }

/* ── 輪詢控制列 ─────────────────────────────────── */
.poll-controls {
  display: flex; align-items: center; gap: 5px;
  background: #f1f5f9; border: 1px solid #e2e8f0;
  border-radius: 20px; padding: 3px 8px 3px 6px;
}

/* 狀態指示燈 */
.poll-dot {
  width: 7px; height: 7px; border-radius: 50%;
  background: #cbd5e1; flex-shrink: 0;
  transition: background 0.3s;
}
.poll-dot--active {
  background: #22c55e;
  animation: pulse-dot 1.8s ease-in-out infinite;
}
.poll-dot--refreshing {
  background: #f59e0b;
  animation: pulse-dot 0.6s ease-in-out infinite;
}
@keyframes pulse-dot {
  0%, 100% { opacity: 1;   transform: scale(1); }
  50%       { opacity: 0.5; transform: scale(1.3); }
}

/* 間隔 select */
.poll-select {
  border: none; background: transparent;
  font-size: 11px; color: #475569; font-weight: 600;
  cursor: pointer; outline: none; padding: 0 2px;
}
.poll-select:disabled { color: #94a3b8; cursor: default; }

/* 開始 / 停止 按鈕 */
.poll-toggle-btn {
  display: inline-flex; align-items: center; gap: 3px;
  border: none; border-radius: 12px; cursor: pointer;
  font-size: 11px; font-weight: 600; padding: 2px 7px;
  background: #1a5ea8; color: #fff;
  transition: background 0.15s, transform 0.1s;
}
.poll-toggle-btn:hover { background: #1e40af; transform: scale(1.03); }
.poll-toggle-btn--stop { background: #ef4444; }
.poll-toggle-btn--stop:hover { background: #dc2626; }

/* Chart + Book */
.chart-and-book { flex: 1; display: flex; gap: 10px; overflow: hidden; min-height: 0; }

.chart-container {
  flex: 1; background: #ffffff; border: 1px solid #e2e8f0;
  border-radius: 10px; overflow: hidden; display: flex;
  flex-direction: column; min-width: 0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}
.chart-tabs { display: flex; gap: 4px; padding: 8px 12px 0; border-bottom: 1px solid #e2e8f0; flex-shrink: 0; }
.chart-tab {
  padding: 5px 14px; background: none; border: none;
  border-bottom: 2px solid transparent; color: #64748b;
  font-size: 12px; font-weight: 600; cursor: pointer;
  transition: all 0.15s; margin-bottom: -1px;
}
.chart-tab:hover  { color: #334155; }
.chart-tab.active { color: #1a5ea8; border-bottom-color: #1a5ea8; }
.echarts-canvas   { flex: 1; width: 100%; min-height: 0; }

/* Order Book */
.order-book-panel {
  width: 176px; min-width: 152px; background: #ffffff;
  border: 1px solid #e2e8f0; border-radius: 10px;
  padding: 10px; display: flex; flex-direction: column;
  gap: 2px; overflow-y: auto; flex-shrink: 0; font-size: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}
.book-title {
  font-size: 11px; font-weight: 700; color: #334155;
  text-align: center; letter-spacing: 0.06em;
  padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;
  margin-bottom: 3px; flex-shrink: 0;
}
.book-row {
  display: grid; grid-template-columns: 24px 1fr 36px 54px;
  align-items: center; gap: 3px; padding: 2px 0;
}
.book-label { color: #64748b; font-size: 10px; }
.book-bar-wrap { position: relative; height: 9px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
.book-bar { position: absolute; top: 0; height: 100%; border-radius: 3px; transition: width 0.3s; }
.bar-ask { background: rgba(248,113,113,0.4); right: 0; }
.bar-bid { background: rgba(74,222,128,0.4); left: 0; }
.book-vol   { color: #475569; text-align: right; font-size: 11px; }
.book-price { font-weight: 600; text-align: right; font-family: monospace; font-size: 12px; }
.book-mid {
  text-align: center; font-size: 13px; font-weight: 700; color: #f59e0b;
  padding: 4px 0; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; margin: 2px 0;
}
.book-source { margin-top: 4px; font-size: 10px; color: #94a3b8; text-align: center; }

/* Notes */
.notes-bar {
  display: flex; align-items: center; gap: 6px; font-size: 11px;
  color: #64748b; padding: 6px 10px; background: #f8fafc;
  border: 1px solid #e2e8f0; border-radius: 8px; flex-shrink: 0;
}

/* Transition */
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
