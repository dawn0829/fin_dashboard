<template>
  <div class="stock-chart-panel">
    <!-- ── 查詢區塊 ─────────────────────────────────────────── -->
    <div class="search-bar-wrapper">
      <SearchBar
        v-model="stockSearchQuery"
        v-model:market="stockSearchMarket"
        v-model:industry-group="stockSearchIndustry"
        id-prefix="realtime-stock-search"
        @select-stock="querySelectedStock"
        @submit="querySubmittedStock"
        @reset="resetStockSearch"
      />
    </div>

    <!-- ── 空狀態 ─────────────────────────────────────────── -->
    <Transition name="fade">
      <div v-if="!market.hasData && !market.isLoading && !market.error" class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" class="empty-icon">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
        <p class="empty-title">即時行情</p>
        <p class="empty-hint">在左上角面板輸入公司名稱開始查詢</p>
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
          <span class="stock-name-badge">{{ market.displayName }}</span>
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
            <span class="last-updated">{{ market.lastUpdated }} 更新</span>
            <button class="refresh-btn" @click="refreshCurrentStock" title="重新整理">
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
        <!-- D3 -->
        <div class="chart-container">
          <div class="chart-tabs-wrapper">
            <div class="chart-tabs">
              <button
                v-for="mode in modeOptions" :key="mode.id"
                class="chart-tab range-tab" :class="{ active: activeMode === mode.id }"
                @click="setMode(mode.id)"
              >{{ mode.label }}</button>
            </div>
            <div class="chart-tabs" v-show="activeMode === 'history'">
              <button
                v-for="range in historyRangeOptions" :key="range.id"
                class="chart-tab range-tab" :class="{ active: historyRange === range.id }"
                @click="setHistoryRange(range.id)"
              >{{ range.label }}</button>
            </div>
          </div>
          <div ref="chartEl" class="d3-chart">
            <div ref="tooltipEl" class="chart-tooltip" />
          </div>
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
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import {
  axisBottom,
  axisLeft,
  line,
  max,
  min,
  pointer as d3Pointer,
  scaleLinear,
  select,
} from 'd3'
import { useMarketStore } from '@/stores/marketStore.js'
import SearchBar from './SearchBar.vue'

const market    = useMarketStore()
const chartEl   = ref(null)
const tooltipEl = ref(null)
const activeMode = ref('realtime')
const historyRange = ref('1d')
const stockSearchQuery = ref('')
const stockSearchMarket = ref('all')
const stockSearchIndustry = ref('')

const modeOptions = [
  { id: 'realtime', label: '即時' },
  { id: 'history', label: '歷史' },
]

const historyRangeOptions = [
  { id: '1d', label: '一日' },
  { id: '5d', label: '五日' },
  { id: '10d', label: '十日' },
  { id: '1m', label: '一月' },
  { id: '3m', label: '三月' },
  { id: '6m', label: '六月' },
  { id: '1y', label: '一年' },
]

async function setMode(mode) {
  activeMode.value = mode
  if (mode === 'history') await market.fetchRangeHistory(historyRange.value)
  drawChart()
}

async function setHistoryRange(range) {
  historyRange.value = range
  if (activeMode.value === 'history') await market.fetchRangeHistory(range)
  drawChart()
}

async function refreshCurrentStock() {
  await market.query(market.stockCode)
}

function querySelectedStock(item) {
  market.query(item.stock_code, { profile: item })
}

function querySubmittedStock({ query }) {
  if (!query || market.isLoading) return
  market.query(query)
}

function resetStockSearch() {
  market.clear()
}

onMounted(() => {
  // 切換路由回來時，若已有股票則重新查詢；否則預設 2330。
  // 保持搜尋框為空，不預填公司名稱。
  market.query(market.stockCode || '2330')
})

// ── D3 chart renderer ────────────────────────────────────────
const CHART = {
  red: '#ef4444',
  green: '#22c55e',
  border: '#cbd5e1',
}

let resizeObs = null
let drawRaf = 0

function clearChart() {
  if (!chartEl.value) return
  select(chartEl.value).selectAll('svg,.chart-empty').remove()
  hideTooltip()
}

function getChartSize() {
  if (!chartEl.value) return null
  const { width, height } = chartEl.value.getBoundingClientRect()
  if (width < 120 || height < 120) return null
  return { width: Math.floor(width), height: Math.floor(height) }
}

function createLayout(size, withVolume = true) {
  const margin = { top: 16, right: 18, bottom: 28, left: 58 }
  if (!withVolume) {
    return {
      ...size,
      margin,
      innerWidth: size.width - margin.left - margin.right,
      mainTop: margin.top,
      mainBottom: size.height - 42,
      volumeTop: null,
      volumeBottom: null,
    }
  }

  const volumeHeight = Math.max(58, Math.min(88, Math.round(size.height * 0.22)))
  const gap = 18
  const volumeBottom = size.height - margin.bottom
  const volumeTop = volumeBottom - volumeHeight
  return {
    ...size,
    margin,
    innerWidth: size.width - margin.left - margin.right,
    mainTop: margin.top,
    mainBottom: volumeTop - gap,
    volumeTop,
    volumeBottom,
  }
}

function createSvg(size) {
  clearChart()
  return select(chartEl.value)
    .append('svg')
    .attr('class', 'd3-chart-svg')
    .attr('width', size.width)
    .attr('height', size.height)
    .attr('viewBox', `0 0 ${size.width} ${size.height}`)
    .attr('role', 'img')
}

function toFiniteNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function toPositiveNumber(value) {
  const number = toFiniteNumber(value)
  return number != null && number > 0 ? number : null
}

function formatAxisNumber(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return ''
  if (Math.abs(number) >= 10000) return `${(number / 10000).toFixed(1)}萬`
  if (Math.abs(number) >= 1000) return Math.round(number).toLocaleString('zh-TW')
  if (Number.isInteger(number)) return String(number)
  return number.toFixed(2).replace(/\.?0+$/, '')
}

function formatPrice(value) {
  if (value == null) return '--'
  const number = Number(value)
  if (!Number.isFinite(number)) return '--'
  return number.toFixed(2).replace(/\.?0+$/, '')
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function tickLabel(tick, index) {
  const raw = tick?.datetime ?? tick?.time ?? ''
  if (!raw) return String(index + 1)
  const text = String(raw).replace('T', ' ')
  const timePart = text.includes(' ') ? text.split(' ').pop() : text
  if (/^\d{2}:\d{2}/.test(timePart)) return timePart.slice(0, 8)
  return text
}

function barLabel(bar, index) {
  const raw = bar?.time ?? bar?.datetime ?? bar?.date ?? ''
  if (!raw) return String(index + 1)
  const text = String(raw).replace('T', ' ')
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(text)) return `${text.slice(5, 10)} ${text.slice(11, 16)}`
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10)
  return text
}

function normalizeBidAskTicks(ticks) {
  return ticks
    .map((tick, index) => ({
      label: tickLabel(tick, index),
      bidPrice: toPositiveNumber(tick?.bid_price),
      bidVolume: toFiniteNumber(tick?.bid_volume) ?? 0,
      askPrice: toPositiveNumber(tick?.ask_price),
      askVolume: toFiniteNumber(tick?.ask_volume) ?? 0,
      close: toPositiveNumber(tick?.close),
    }))
    .filter(item => item.bidPrice != null || item.askPrice != null)
    .map((item, index) => {
      const midPrice = item.bidPrice != null && item.askPrice != null
        ? (item.bidPrice + item.askPrice) / 2
        : item.bidPrice ?? item.askPrice ?? item.close
      return { ...item, i: index, midPrice }
    })
}

function normalizeBars(bars) {
  return bars
    .map((bar, index) => ({
      label: barLabel(bar, index),
      open: toFiniteNumber(bar?.open),
      high: toFiniteNumber(bar?.high),
      low: toFiniteNumber(bar?.low),
      close: toFiniteNumber(bar?.close),
      volume: toFiniteNumber(bar?.volume) ?? 0,
    }))
    .filter(item =>
      item.open != null &&
      item.high != null &&
      item.low != null &&
      item.close != null
    )
    .map((item, index) => ({ ...item, i: index }))
}

function paddedDomain(values, paddingRatio = 0.08) {
  const numericValues = values.filter(value => Number.isFinite(value))
  const low = min(numericValues)
  const high = max(numericValues)
  if (low == null || high == null) return [0, 1]
  if (low === high) {
    const pad = Math.max(Math.abs(low) * paddingRatio, 1)
    return [low - pad, high + pad]
  }
  const pad = (high - low) * paddingRatio
  return [low - pad, high + pad]
}

function xTicks(count, innerWidth) {
  if (count <= 1) return [0]
  const target = Math.max(2, Math.min(8, Math.floor(innerWidth / 105)))
  const step = Math.max(1, Math.ceil((count - 1) / (target - 1)))
  const ticks = []
  for (let index = 0; index < count; index += step) ticks.push(index)
  if (ticks[ticks.length - 1] !== count - 1) ticks.push(count - 1)
  return ticks
}

function indexLabel(labels) {
  return value => labels[Math.max(0, Math.min(labels.length - 1, Math.round(value)))] ?? ''
}

function aggregateVolumeBars(data, maxBars) {
  if (data.length <= maxBars) return data
  const bucketSize = data.length / maxBars
  const buckets = []

  for (let bucket = 0; bucket < maxBars; bucket += 1) {
    const start = Math.floor(bucket * bucketSize)
    const end = Math.min(data.length, Math.floor((bucket + 1) * bucketSize))
    const slice = data.slice(start, end)
    if (!slice.length) continue
    const last = slice[slice.length - 1]
    buckets.push({
      ...last,
      i: (slice[0].i + last.i) / 2,
      volume: slice.reduce((sum, item) => sum + item.volume, 0),
    })
  }

  return buckets
}

function drawAxes(svg, layout, x, y, labels, withVolume = true) {
  const axisBottomY = withVolume ? layout.volumeBottom : layout.mainBottom
  const tickValues = xTicks(labels.length, layout.innerWidth)

  svg.append('g')
    .attr('class', 'chart-grid')
    .attr('transform', `translate(${layout.margin.left},0)`)
    .call(
      axisLeft(y)
        .ticks(5)
        .tickSize(-layout.innerWidth)
        .tickFormat('')
    )
    .call(group => group.select('.domain').remove())

  svg.append('g')
    .attr('class', 'chart-axis chart-axis-y')
    .attr('transform', `translate(${layout.margin.left},0)`)
    .call(axisLeft(y).ticks(5).tickFormat(formatAxisNumber))
    .call(group => group.select('.domain').remove())

  svg.append('g')
    .attr('class', 'chart-axis chart-axis-x')
    .attr('transform', `translate(0,${axisBottomY})`)
    .call(
      axisBottom(x)
        .tickValues(tickValues)
        .tickFormat(indexLabel(labels))
    )
    .call(group => group.select('.domain').attr('stroke', CHART.border))
}

function drawVolumeAxis(svg, layout, yVolume) {
  if (!yVolume || layout.volumeTop == null) return
  svg.append('line')
    .attr('class', 'chart-volume-divider')
    .attr('x1', layout.margin.left)
    .attr('x2', layout.width - layout.margin.right)
    .attr('y1', layout.volumeTop)
    .attr('y2', layout.volumeTop)

  svg.append('g')
    .attr('class', 'chart-axis chart-axis-volume')
    .attr('transform', `translate(${layout.margin.left},0)`)
    .call(axisLeft(yVolume).ticks(2).tickFormat(formatAxisNumber))
    .call(group => group.select('.domain').remove())
}

function drawReferenceLine(svg, layout, y, value) {
  if (value == null) return
  const yPos = y(value)
  if (yPos < layout.mainTop || yPos > layout.mainBottom) return

  svg.append('line')
    .attr('class', 'chart-reference-line')
    .attr('x1', layout.margin.left)
    .attr('x2', layout.width - layout.margin.right)
    .attr('y1', yPos)
    .attr('y2', yPos)
}

function drawVolumeBars(svg, layout, x, yVolume, data, colorForItem, maxWidth = 8) {
  if (!yVolume || layout.volumeTop == null) return
  const visibleBars = aggregateVolumeBars(data, Math.max(1, Math.floor(layout.innerWidth)))
  const barSlot = layout.innerWidth / Math.max(visibleBars.length, 1)
  const barWidth = Math.max(1, Math.min(maxWidth, barSlot * 0.72))

  svg.append('g')
    .attr('class', 'chart-volume-bars')
    .selectAll('rect')
    .data(visibleBars)
    .join('rect')
    .attr('x', item => x(item.i) - barWidth / 2)
    .attr('y', item => yVolume(item.volume))
    .attr('width', barWidth)
    .attr('height', item => Math.max(1, layout.volumeBottom - yVolume(item.volume)))
    .attr('fill', colorForItem)
}

function showTooltip(event, html) {
  if (!chartEl.value || !tooltipEl.value) return
  const [x, y] = d3Pointer(event, chartEl.value)
  const tooltip = tooltipEl.value
  tooltip.innerHTML = html
  tooltip.style.opacity = '1'
  tooltip.style.pointerEvents = 'none'

  const host = chartEl.value.getBoundingClientRect()
  const width = tooltip.offsetWidth || 170
  const height = tooltip.offsetHeight || 72
  const left = Math.max(8, Math.min(host.width - width - 8, x + 14))
  const top = Math.max(8, Math.min(host.height - height - 8, y + 12))
  tooltip.style.transform = `translate(${left}px, ${top}px)`
}

function hideTooltip() {
  if (!tooltipEl.value) return
  tooltipEl.value.style.opacity = '0'
}

function attachPointer(svg, layout, x, data, yForItem, tooltipForItem) {
  const focus = svg.append('g').attr('class', 'chart-focus').style('display', 'none')
  focus.append('line')
    .attr('class', 'chart-focus-line')
    .attr('y1', layout.mainTop)
    .attr('y2', layout.volumeBottom ?? layout.mainBottom)
  focus.append('circle').attr('class', 'chart-focus-dot').attr('r', 3.5)

  svg.append('rect')
    .attr('class', 'chart-pointer-overlay')
    .attr('x', layout.margin.left)
    .attr('y', layout.mainTop)
    .attr('width', layout.innerWidth)
    .attr('height', (layout.volumeBottom ?? layout.mainBottom) - layout.mainTop)
    .on('mousemove', event => {
      const [pointerX] = d3Pointer(event, svg.node())
      const index = Math.max(0, Math.min(data.length - 1, Math.round(x.invert(pointerX))))
      const item = data[index]
      const focusX = x(item.i)
      const focusY = yForItem(item)

      focus.style('display', null)
      focus.select('line').attr('x1', focusX).attr('x2', focusX)
      focus.select('circle').attr('cx', focusX).attr('cy', focusY)
      showTooltip(event, tooltipForItem(item))
    })
    .on('mouseleave', () => {
      focus.style('display', 'none')
      hideTooltip()
    })
}

function drawEmptyChart(message) {
  const size = getChartSize()
  clearChart()
  if (!size) return
  select(chartEl.value)
    .append('div')
    .attr('class', 'chart-empty')
    .text(message)
}

function drawLineLegend(svg, layout, items) {
  const itemWidth = 58
  const xStart = Math.max(
    layout.margin.left,
    layout.width - layout.margin.right - items.length * itemWidth
  )

  const legend = svg.append('g')
    .attr('class', 'chart-legend')
    .attr('transform', `translate(${xStart}, ${layout.mainTop + 2})`)

  items.forEach((item, index) => {
    const group = legend.append('g').attr('transform', `translate(${index * itemWidth}, 0)`)
    group.append('line')
      .attr('x1', 0)
      .attr('x2', 18)
      .attr('y1', 6)
      .attr('y2', 6)
      .attr('stroke', item.color)
      .attr('stroke-width', 2)
    group.append('text')
      .attr('x', 23)
      .attr('y', 10)
      .attr('fill', '#64748b')
      .attr('font-size', 11)
      .attr('font-weight', 600)
      .text(item.label)
  })
}

function renderBidAskChart(ticks) {
  const data = normalizeBidAskTicks(ticks)
  if (!data.length) {
    drawEmptyChart('尚無買賣價資料')
    return
  }

  const size = getChartSize()
  if (!size) return
  const layout = createLayout(size, false)
  const svg = createSvg(size)
  const labels = data.map(item => item.label)
  const priceValues = data.flatMap(item => [item.bidPrice, item.askPrice]).filter(value => value != null)
  const x = scaleLinear()
    .domain([0, Math.max(data.length - 1, 1)])
    .range([layout.margin.left, layout.width - layout.margin.right])
  const y = scaleLinear()
    .domain(paddedDomain(priceValues))
    .nice()
    .range([layout.mainBottom, layout.mainTop])

  drawAxes(svg, layout, x, y, labels, false)
  drawReferenceLine(svg, layout, y, market.snapshot?.open ?? data[0]?.midPrice)

  const bidLine = line()
    .defined(item => item.bidPrice != null)
    .x(item => x(item.i))
    .y(item => y(item.bidPrice))
  const askLine = line()
    .defined(item => item.askPrice != null)
    .x(item => x(item.i))
    .y(item => y(item.askPrice))

  svg.append('path')
    .datum(data)
    .attr('class', 'chart-line-path chart-line-bid')
    .attr('d', bidLine)
    .attr('stroke', CHART.green)

  svg.append('path')
    .datum(data)
    .attr('class', 'chart-line-path chart-line-ask')
    .attr('d', askLine)
    .attr('stroke', CHART.red)

  drawLineLegend(svg, layout, [
    { label: '買價', color: CHART.green },
    { label: '賣價', color: CHART.red },
  ])

  attachPointer(
    svg,
    layout,
    x,
    data,
    item => y(item.midPrice),
    item => [
      `<b>${escapeHtml(item.label)}</b>`,
      `買價 ${formatPrice(item.bidPrice)}　量 ${formatVolume(item.bidVolume)}`,
      `賣價 ${formatPrice(item.askPrice)}　量 ${formatVolume(item.askVolume)}`,
      `成交 ${formatPrice(item.close)}`,
    ].join('<br>')
  )
}

function renderKlineBars(rawBars, { base = null, emptyMessage = '尚無 K 線資料' } = {}) {
  const data = normalizeBars(rawBars)
  if (!data.length) {
    drawEmptyChart(emptyMessage)
    return
  }

  const size = getChartSize()
  if (!size) return
  const layout = createLayout(size, true)
  const svg = createSvg(size)
  const labels = data.map(item => item.label)
  const x = scaleLinear()
    .domain([0, Math.max(data.length - 1, 1)])
    .range([layout.margin.left, layout.width - layout.margin.right])
  const y = scaleLinear()
    .domain(paddedDomain([
      ...data.map(item => item.high),
      ...data.map(item => item.low),
    ]))
    .nice()
    .range([layout.mainBottom, layout.mainTop])
  const yVolume = scaleLinear()
    .domain([0, max(data, item => item.volume) || 1])
    .nice()
    .range([layout.volumeBottom, layout.volumeTop])
  const candleSlot = layout.innerWidth / Math.max(data.length, 1)
  const candleWidth = Math.max(2, Math.min(12, candleSlot * 0.62))

  drawAxes(svg, layout, x, y, labels, true)
  drawVolumeAxis(svg, layout, yVolume)
  drawReferenceLine(svg, layout, y, base)

  svg.append('g')
    .attr('class', 'chart-candle-wicks')
    .selectAll('line')
    .data(data)
    .join('line')
    .attr('x1', item => x(item.i))
    .attr('x2', item => x(item.i))
    .attr('y1', item => y(item.high))
    .attr('y2', item => y(item.low))
    .attr('stroke', item => item.close >= item.open ? CHART.red : CHART.green)

  svg.append('g')
    .attr('class', 'chart-candle-bodies')
    .selectAll('rect')
    .data(data)
    .join('rect')
    .attr('x', item => x(item.i) - candleWidth / 2)
    .attr('y', item => y(Math.max(item.open, item.close)))
    .attr('width', candleWidth)
    .attr('height', item => Math.max(1, Math.abs(y(item.open) - y(item.close))))
    .attr('fill', item => item.close >= item.open ? CHART.red : CHART.green)
    .attr('stroke', item => item.close >= item.open ? CHART.red : CHART.green)

  drawVolumeBars(
    svg,
    layout,
    x,
    yVolume,
    data,
    item => item.close >= item.open ? CHART.red : CHART.green,
    12
  )

  attachPointer(
    svg,
    layout,
    x,
    data,
    item => y(item.close),
    item => [
      `<b>${escapeHtml(item.label)}</b>`,
      `開 ${formatPrice(item.open)}　收 ${formatPrice(item.close)}`,
      `<span class="tooltip-low">低 ${formatPrice(item.low)}</span>　<span class="tooltip-high">高 ${formatPrice(item.high)}</span>`,
      `量 ${formatVolume(item.volume)}`,
    ].join('<br>')
  )
}

function renderDailyKlineChart(bars) {
  renderKlineBars(bars, { emptyMessage: '尚無區間 K 線資料' })
}

function drawChart() {
  nextTick(() => {
    if (!chartEl.value) return
    if (drawRaf) cancelAnimationFrame(drawRaf)
    drawRaf = requestAnimationFrame(() => {
      drawRaf = 0

      if (activeMode.value === 'history') {
        renderDailyKlineChart(market.rangeKbars[historyRange.value] ?? [])
        return
      }

      renderBidAskChart(market.ticks)
    })
  })
}

// 當 store 資料更新時重繪（初次查詢 / 手動重新整理 / 歷史切換）
watch(() => market.data, async value => {
  if (!value) return
  if (activeMode.value === 'history') await market.fetchRangeHistory(historyRange.value)
  drawChart()
})
// 當選股後不更新搜尋框文字，保留使用者輸入的原始內容
watch(() => market.allTicks.length, () => { if (market.hasData && activeMode.value === 'realtime') drawChart() })
watch(() => market.rangeKbars[historyRange.value]?.length, () => { if (activeMode.value === 'history') drawChart() })

watch(chartEl, el => {
  resizeObs?.disconnect()
  if (!el) return
  resizeObs = new ResizeObserver(() => drawChart())
  resizeObs.observe(el)
  drawChart()
})

onUnmounted(() => {
  resizeObs?.disconnect()
  if (drawRaf) cancelAnimationFrame(drawRaf)
  clearChart()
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
.stock-name-badge {
  background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 5px;
  padding: 2px 10px; font-size: 13px; font-weight: 700; color: #1a5ea8;
  letter-spacing: 0;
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

/* Chart + Book */
.chart-and-book { flex: 1; display: flex; gap: 10px; overflow: hidden; min-height: 0; }

.chart-container {
  flex: 1; background: #ffffff; border: 1px solid #e2e8f0;
  border-radius: 10px; overflow: hidden; display: flex;
  flex-direction: column; min-width: 0;
  box-shadow: 0 1px 3px rgba(0,0,0,0.02);
}
.chart-tabs-wrapper { display: flex; gap: 16px; flex-wrap: wrap; flex-shrink: 0; }
.chart-tabs { display: flex; gap: 4px; padding: 8px 12px 0; border-bottom: 1px solid #e2e8f0; flex-shrink: 0; }
.chart-tab {
  padding: 5px 14px; background: none; border: none;
  border-bottom: 2px solid transparent; color: #64748b;
  font-size: 12px; font-weight: 600; cursor: pointer;
  transition: all 0.15s; margin-bottom: -1px;
}
.chart-tab:hover  { color: #334155; }
.chart-tab.active { color: #1a5ea8; border-bottom-color: #1a5ea8; }
.d3-chart {
  position: relative;
  flex: 1;
  width: 100%;
  min-height: 0;
  overflow: hidden;
}
.d3-chart :deep(.d3-chart-svg) {
  display: block;
  width: 100%;
  height: 100%;
}
.d3-chart :deep(.chart-empty) {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #94a3b8;
  font-size: 13px;
  font-weight: 600;
}
.chart-tooltip {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  max-width: 230px;
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: rgba(255,255,255,0.96);
  color: #334155;
  font-size: 12px;
  line-height: 1.55;
  box-shadow: 0 10px 24px rgba(15,23,42,0.12);
  opacity: 0;
  transform: translate(8px, 8px);
  transition: opacity 0.08s ease;
  white-space: nowrap;
}
:deep(.chart-axis text) {
  fill: #64748b;
  font-size: 11px;
}
:deep(.chart-axis line),
:deep(.chart-axis path) {
  stroke: #cbd5e1;
}
:deep(.chart-grid line) {
  stroke: #f1f5f9;
  shape-rendering: crispEdges;
}
:deep(.chart-line-path) {
  fill: none;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
}
:deep(.chart-volume-divider) {
  stroke: #e2e8f0;
}
:deep(.chart-reference-line) {
  stroke: #ea580c;
  stroke-width: 1;
  stroke-dasharray: 4 4;
}
:deep(.chart-candle-wicks line) {
  stroke-width: 1;
}
:deep(.chart-candle-bodies rect) {
  shape-rendering: crispEdges;
}
:deep(.chart-volume-bars rect) {
  opacity: 0.72;
}
:deep(.chart-pointer-overlay) {
  fill: transparent;
  pointer-events: all;
}
:deep(.chart-focus-line) {
  stroke: #94a3b8;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
:deep(.chart-focus-dot) {
  fill: #ffffff;
  stroke: #1a5ea8;
  stroke-width: 2;
}
:deep(.tooltip-low) { color: #22c55e; }
:deep(.tooltip-high) { color: #ef4444; }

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

@media (max-width: 820px) {
  .stock-chart-panel {
    height: auto;
    min-height: 100%;
  }
  .content-wrapper {
    overflow: visible;
  }
  .chart-and-book {
    flex-direction: column;
    overflow: visible;
  }
  .chart-container {
    min-height: 450px;
    flex: 0 0 450px;
  }
  .order-book-panel {
    width: 100%;
    flex: 0 0 auto;
    max-height: none;
    overflow: visible;
  }
}
</style>
