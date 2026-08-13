<template>
  <div ref="chartEl" class="market-trend-chart">
    <div ref="tooltipEl" class="chart-tooltip" />
  </div>
</template>

<script setup>
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import {
  area,
  axisBottom,
  axisLeft,
  line,
  max,
  min,
  pointer as d3Pointer,
  scaleLinear,
  select,
} from 'd3'

const props = defineProps({
  points: {
    type: Array,
    default: () => [],
  },
  unit: {
    type: String,
    default: '',
  },
  baseValue: {
    type: Number,
    default: null,
  },
  emptyText: {
    type: String,
    default: '尚無趨勢資料',
  },
})

const chartEl = ref(null)
const tooltipEl = ref(null)
let resizeObs = null
let drawRaf = 0

function toNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function normalizePoints(points) {
  return points
    .map((point, index) => {
      const value = toNumber(point?.value ?? point?.close)
      if (value == null) return null
      return {
        ...point,
        index,
        value,
        volume: toNumber(point?.volume),
        label: point?.label || labelFromDatetime(point?.datetime) || String(index + 1),
      }
    })
    .filter(Boolean)
}

function labelFromDatetime(value) {
  if (!value) return ''
  const text = String(value).replace('T', ' ')
  const parts = text.split(' ')
  const time = parts[1] || ''
  if (/^\d{2}:\d{2}/.test(time)) return time.slice(0, 5)
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(5, 10)
  return text
}

function formatNumber(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '--'
  if (Math.abs(number) >= 10000) return number.toLocaleString('zh-TW', { maximumFractionDigits: 0 })
  return number.toLocaleString('zh-TW', { maximumFractionDigits: 2 })
}

function formatAxisNumber(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return ''
  if (Math.abs(number) >= 10000) return `${(number / 10000).toFixed(1)}萬`
  if (Math.abs(number) >= 1000) return Math.round(number).toLocaleString('zh-TW')
  if (Number.isInteger(number)) return String(number)
  return number.toFixed(2).replace(/\.?0+$/, '')
}

function xTickValues(count, width) {
  if (count <= 1) return [0]
  const target = Math.max(2, Math.min(7, Math.floor(width / 110)))
  const step = Math.max(1, Math.ceil((count - 1) / (target - 1)))
  const ticks = []
  for (let index = 0; index < count; index += step) ticks.push(index)
  if (ticks[ticks.length - 1] !== count - 1) ticks.push(count - 1)
  return ticks
}

function paddedDomain(values) {
  const low = min(values)
  const high = max(values)
  if (low == null || high == null) return [0, 1]
  if (low === high) {
    const pad = Math.max(Math.abs(low) * 0.01, 1)
    return [low - pad, high + pad]
  }
  const pad = (high - low) * 0.1
  return [low - pad, high + pad]
}

function clearChart() {
  if (!chartEl.value) return
  select(chartEl.value).selectAll('svg,.chart-empty').remove()
  hideTooltip()
}

function drawEmpty(message) {
  clearChart()
  if (!chartEl.value) return
  select(chartEl.value)
    .append('div')
    .attr('class', 'chart-empty')
    .text(message)
}

function getSize() {
  if (!chartEl.value) return null
  const { width, height } = chartEl.value.getBoundingClientRect()
  if (width < 180 || height < 120) return null
  return { width: Math.floor(width), height: Math.floor(height) }
}

function showTooltip(event, html) {
  if (!chartEl.value || !tooltipEl.value) return
  const [x, y] = d3Pointer(event, chartEl.value)
  const tooltip = tooltipEl.value
  tooltip.innerHTML = html
  tooltip.style.opacity = '1'
  const host = chartEl.value.getBoundingClientRect()
  const width = tooltip.offsetWidth || 150
  const height = tooltip.offsetHeight || 70
  const left = Math.max(8, Math.min(host.width - width - 8, x + 14))
  const top = Math.max(8, Math.min(host.height - height - 8, y + 12))
  tooltip.style.transform = `translate(${left}px, ${top}px)`
}

function hideTooltip() {
  if (!tooltipEl.value) return
  tooltipEl.value.style.opacity = '0'
}

function drawChart() {
  nextTick(() => {
    if (!chartEl.value) return
    if (drawRaf) cancelAnimationFrame(drawRaf)
    drawRaf = requestAnimationFrame(() => {
      drawRaf = 0
      const data = normalizePoints(props.points)
      if (!data.length) {
        drawEmpty(props.emptyText)
        return
      }
      const size = getSize()
      if (!size) return

      clearChart()

      const margin = { top: 18, right: 18, bottom: 28, left: 58 }
      const width = size.width - margin.left - margin.right
      const height = size.height - margin.top - margin.bottom
      const values = data.map(point => point.value)
      const labels = data.map(point => point.label)
      const x = scaleLinear()
        .domain([0, Math.max(data.length - 1, 1)])
        .range([margin.left, size.width - margin.right])
      const y = scaleLinear()
        .domain(paddedDomain(values))
        .nice()
        .range([size.height - margin.bottom, margin.top])
      const base = props.baseValue ?? data[0].value
      const isUp = data[data.length - 1].value >= base
      const strokeColor = isUp ? '#ef4444' : '#10b981'
      const fillColor = isUp ? 'rgba(239, 68, 68, 0.18)' : 'rgba(16, 185, 129, 0.18)'

      const svg = select(chartEl.value)
        .append('svg')
        .attr('class', 'd3-chart-svg')
        .attr('width', size.width)
        .attr('height', size.height)
        .attr('viewBox', `0 0 ${size.width} ${size.height}`)
        .attr('role', 'img')

      svg.append('g')
        .attr('class', 'chart-grid')
        .attr('transform', `translate(${margin.left},0)`)
        .call(
          axisLeft(y)
            .ticks(5)
            .tickSize(-width)
            .tickFormat('')
        )
        .call(group => group.select('.domain').remove())

      svg.append('g')
        .attr('class', 'chart-axis chart-axis-y')
        .attr('transform', `translate(${margin.left},0)`)
        .call(axisLeft(y).ticks(5).tickFormat(formatAxisNumber))
        .call(group => group.select('.domain').remove())

      svg.append('g')
        .attr('class', 'chart-axis chart-axis-x')
        .attr('transform', `translate(0,${size.height - margin.bottom})`)
        .call(
          axisBottom(x)
            .tickValues(xTickValues(data.length, width))
            .tickFormat(value => labels[Math.round(value)] ?? '')
        )
        .call(group => group.select('.domain').remove())

      if (Number.isFinite(base)) {
        const baseY = y(base)
        svg.append('line')
          .attr('class', 'chart-reference-line')
          .attr('x1', margin.left)
          .attr('x2', size.width - margin.right)
          .attr('y1', baseY)
          .attr('y2', baseY)
      }

      const areaPath = area()
        .x(point => x(point.index))
        .y0(size.height - margin.bottom)
        .y1(point => y(point.value))

      const linePath = line()
        .x(point => x(point.index))
        .y(point => y(point.value))

      svg.append('path')
        .datum(data)
        .attr('class', 'chart-area-path')
        .attr('d', areaPath)
        .attr('fill', fillColor)

      svg.append('path')
        .datum(data)
        .attr('class', 'chart-line-path')
        .attr('d', linePath)
        .attr('stroke', strokeColor)

      const focus = svg.append('g').attr('class', 'chart-focus').style('display', 'none')
      focus.append('line')
        .attr('class', 'chart-focus-line')
        .attr('y1', margin.top)
        .attr('y2', size.height - margin.bottom)
      focus.append('circle')
        .attr('class', 'chart-focus-dot')
        .attr('r', 4)
        .attr('stroke', strokeColor)

      svg.append('rect')
        .attr('class', 'chart-pointer-overlay')
        .attr('x', margin.left)
        .attr('y', margin.top)
        .attr('width', width)
        .attr('height', height)
        .on('mousemove', event => {
          const [pointerX] = d3Pointer(event, svg.node())
          const index = Math.max(0, Math.min(data.length - 1, Math.round(x.invert(pointerX))))
          const item = data[index]
          const focusX = x(item.index)
          const focusY = y(item.value)
          focus.style('display', null)
          focus.select('line').attr('x1', focusX).attr('x2', focusX)
          focus.select('circle').attr('cx', focusX).attr('cy', focusY)
          showTooltip(
            event,
            [
              `<b>${item.label}</b>`,
              `${formatNumber(item.value)} ${props.unit}`.trim(),
              item.volume != null ? `量 ${formatNumber(item.volume)}` : '',
            ].filter(Boolean).join('<br>')
          )
        })
        .on('mouseleave', () => {
          focus.style('display', 'none')
          hideTooltip()
        })
    })
  })
}

// 用長度與最後一筆值作為 shallow change signal，避免大陣列深比較
watch(() => {
  const pts = props.points
  return pts.length > 0 ? `${pts.length}:${pts[pts.length - 1]?.value ?? pts[pts.length - 1]?.close}` : ''
}, drawChart)
watch(() => props.baseValue, drawChart)
watch(() => props.unit, drawChart)

watch(chartEl, el => {
  resizeObs?.disconnect()
  if (!el) return
  resizeObs = new ResizeObserver(drawChart)
  resizeObs.observe(el)
  drawChart()
})

onMounted(drawChart)

onUnmounted(() => {
  resizeObs?.disconnect()
  if (drawRaf) cancelAnimationFrame(drawRaf)
  clearChart()
})
</script>

<style scoped>
.market-trend-chart {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.market-trend-chart :deep(.d3-chart-svg) {
  display: block;
  width: 100%;
  height: 100%;
}

.market-trend-chart :deep(.chart-empty) {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(226, 232, 240, 0.68);
  font-size: 13px;
  font-weight: 800;
}

.market-trend-chart :deep(.chart-axis text) {
  fill: rgba(226, 232, 240, 0.68);
  font-size: 11px;
  font-weight: 700;
}

.market-trend-chart :deep(.chart-axis line),
.market-trend-chart :deep(.chart-axis path) {
  stroke: rgba(148, 163, 184, 0.28);
}

.market-trend-chart :deep(.chart-grid line) {
  stroke: rgba(148, 163, 184, 0.14);
  shape-rendering: crispEdges;
}

.market-trend-chart :deep(.chart-line-path) {
  fill: none;
  stroke-width: 2.4;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.market-trend-chart :deep(.chart-reference-line) {
  stroke: rgba(250, 204, 21, 0.68);
  stroke-width: 1;
  stroke-dasharray: 4 4;
}

.market-trend-chart :deep(.chart-pointer-overlay) {
  fill: transparent;
  pointer-events: all;
}

.market-trend-chart :deep(.chart-focus-line) {
  stroke: rgba(226, 232, 240, 0.52);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.market-trend-chart :deep(.chart-focus-dot) {
  fill: #020617;
  stroke-width: 2;
}

.chart-tooltip {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 3;
  max-width: 220px;
  padding: 8px 10px;
  border: 1px solid rgba(148, 163, 184, 0.38);
  border-radius: 8px;
  background: rgba(2, 6, 23, 0.94);
  color: #e2e8f0;
  font-size: 12px;
  line-height: 1.55;
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.36);
  opacity: 0;
  transform: translate(8px, 8px);
  transition: opacity 0.08s ease;
  white-space: nowrap;
}
</style>
