<template>
  <div class="home-market-page">
    <header class="dashboard-topbar">
      <div class="title-stack">
        <div class="topbar-title">台灣市場儀表板</div>
        <div class="topbar-subtitle">{{ activeIndicator.description }}</div>
      </div>
      <div class="topbar-actions">
        <span id="dashboard-clock" class="clock"></span>
        <button class="icon-button" type="button" title="重新整理" @click="loadActiveIndicator(true)">
          <RefreshCw :size="18" :stroke-width="2.4" />
        </button>
      </div>
    </header>

    <div class="indicator-switcher" role="tablist" aria-label="市場資料選擇">
      <button
        v-for="item in indicators"
        :key="item.id"
        class="indicator-tab"
        :class="{ active: item.id === activeIndicatorId }"
        type="button"
        role="tab"
        :aria-selected="item.id === activeIndicatorId"
        @click="selectIndicator(item.id)"
      >
        <span>{{ item.label }}</span>
        <small>{{ item.code }}</small>
      </button>
    </div>

    <main class="dashboard-grid">
      <aside class="left-column">
        <section class="dash-panel price-panel">
          <div class="panel-title">
            <Activity :size="17" />
            <span>焦點報價</span>
          </div>
          <div class="price-panel-body">
            <span class="contract-code">{{ overview?.code || activeIndicator.code }}</span>
            <div class="main-price" :class="priceClass">{{ formatNumber(snapshot?.close) }}</div>
            <div class="change-row" :class="priceClass">
              <span>{{ changeText }}</span>
              <strong>{{ changeRateText }}</strong>
            </div>
            <div class="source-line">
              <Database :size="14" />
              <span>{{ overview?.source || activeIndicator.source }}</span>
            </div>
          </div>
        </section>

        <section class="dash-panel metric-panel">
          <div class="panel-title">
            <TrendingUp :size="17" />
            <span>重點數據</span>
          </div>
          <div class="metric-list">
            <div v-for="metric in visibleMetrics" :key="metric.label" class="metric-line">
              <span>{{ metric.label }}</span>
              <strong :class="metric.tone ? `tone-${metric.tone}` : ''">
                {{ formatMetric(metric) }}
              </strong>
            </div>
          </div>
        </section>

        <section class="dash-panel note-panel">
          <div class="panel-title">
            <WifiOff v-if="hasError" :size="17" />
            <Database v-else :size="17" />
            <span>資料狀態</span>
          </div>
          <div class="status-stack">
            <span class="status-pill" :class="{ active: isReady, warn: hasError }">
              {{ statusText }}
            </span>
            <p>{{ lastUpdatedText }}</p>
            <p v-for="note in compactNotes" :key="note">{{ note }}</p>
          </div>
        </section>
      </aside>

      <section class="center-column dash-panel main-chart-panel">
        <div class="main-panel-header">
          <div>
            <span class="contract-code">{{ activeIndicator.code }}</span>
            <span class="contract-name">{{ activeIndicator.label }}</span>
          </div>
          <span class="status-pill" :class="{ active: isReady, warn: hasError }">
            {{ isLoading ? 'Loading' : overview?.data_status || 'idle' }}
          </span>
        </div>

        <div class="chart-area">
          <MarketTrendChart
            :points="chartPoints"
            :unit="overview?.unit || activeIndicator.unit"
            :base-value="chartBaseValue"
            :empty-text="chartEmptyText"
          />
          <div v-if="isLoading" class="chart-loading">
            <div class="loading-line large"></div>
            <div class="loading-line"></div>
            <div class="loading-line short"></div>
          </div>
        </div>
      </section>

      <aside class="right-column">
        <section class="dash-panel watch-panel">
          <div class="panel-title">
            <TrendingDown :size="17" />
            <span>資料選單</span>
          </div>
          <div class="watch-list">
            <button
              v-for="item in indicators"
              :key="item.id"
              class="watch-row"
              :class="{ active: item.id === activeIndicatorId }"
              type="button"
              @click="selectIndicator(item.id)"
            >
              <div>
                <span>{{ item.code }}</span>
                <strong>{{ item.label }}</strong>
              </div>
              <em :class="rowTone(item.id)">{{ rowValue(item.id) }}</em>
            </button>
          </div>
        </section>

        <section class="dash-panel context-panel">
          <div class="panel-title">
            <Database :size="17" />
            <span>市場脈絡</span>
          </div>
          <div class="context-list">
            <article v-for="item in contextItems" :key="item.label">
              <span>{{ item.label }}</span>
              <strong>{{ item.value }}</strong>
            </article>
          </div>
        </section>
      </aside>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  Activity,
  Database,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  WifiOff,
} from 'lucide-vue-next'
import MarketTrendChart from '@/components/MarketTrendChart.vue'
import { fetchMarketOverview } from '@/services/marketApi.js'

const indicators = [
  {
    id: 'txf-near',
    label: '臺股期貨連續近月',
    code: 'TXFR1',
    unit: '點',
    source: 'Shioaji',
    description: '台指期近月、盤中成交與即時報價',
  },
  {
    id: 'sox',
    label: '費城半導體',
    code: '^SOX',
    unit: '點',
    source: 'Nasdaq',
    description: '美股半導體風險偏好與隔日台股電子族群參考',
  },
  {
    id: 'tsm-adr',
    label: '台積電 ADR',
    code: 'TSM',
    unit: 'USD',
    source: 'Nasdaq',
    description: '台積電 ADR 盤中走勢與台股權值情緒',
  },
  {
    id: 'txf-night',
    label: '台指期夜盤',
    code: 'TXFR1',
    unit: '點',
    source: 'Shioaji',
    description: '盤後交易時段的台指期連續近月資料',
  },
  {
    id: 'foreign-short',
    label: '外資空單',
    code: 'TX FINI',
    unit: '口',
    source: 'TAIFEX',
    description: '期交所三大法人 TX 外資未平倉空單日序列',
  },
]

const activeIndicatorId = ref('txf-near')
const overviewById = ref({})
const errorsById = ref({})
const loadingId = ref('')
const currentClock = ref('')
let clockEl = null
let refreshTimer = null
let clockTimer = null

const activeIndicator = computed(() => {
  return indicators.find(item => item.id === activeIndicatorId.value) || indicators[0]
})

const overview = computed(() => overviewById.value[activeIndicatorId.value] || null)
const snapshot = computed(() => overview.value?.snapshot || null)
const isLoading = computed(() => loadingId.value === activeIndicatorId.value)
const hasError = computed(() => Boolean(errorsById.value[activeIndicatorId.value]) || overview.value?.data_status === 'unavailable')
const isReady = computed(() => Boolean(overview.value?.snapshot || overview.value?.points?.length))

const priceClass = computed(() => {
  const change = snapshot.value?.change_price
  if (change == null) return ''
  return Number(change) >= 0 ? 'price-up' : 'price-down'
})

const changeText = computed(() => {
  const change = snapshot.value?.change_price
  if (change == null) return '--'
  const sign = Number(change) > 0 ? '+' : ''
  return `${sign}${formatNumber(change)}`
})

const changeRateText = computed(() => {
  const rate = snapshot.value?.change_rate
  if (rate == null) return '--%'
  const sign = Number(rate) > 0 ? '+' : ''
  return `${sign}${Number(rate).toFixed(2)}%`
})

const chartPoints = computed(() => overview.value?.points || [])

const chartBaseValue = computed(() => {
  const open = Number(snapshot.value?.open)
  if (Number.isFinite(open)) return open
  const first = Number(chartPoints.value[0]?.value)
  return Number.isFinite(first) ? first : null
})

const chartEmptyText = computed(() => {
  if (isLoading.value) return '資料載入中'
  if (hasError.value) return '資料暫時無法取得'
  return activeIndicatorId.value === 'foreign-short' ? '尚無外資空單日資料' : '尚無盤中走勢資料'
})

const visibleMetrics = computed(() => {
  const metrics = overview.value?.metrics || []
  if (metrics.length) return metrics
  return [
    { label: '開盤', value: snapshot.value?.open },
    { label: '最高', value: snapshot.value?.high, tone: 'up' },
    { label: '最低', value: snapshot.value?.low, tone: 'down' },
    { label: '成交量', value: snapshot.value?.total_volume || snapshot.value?.volume, format: 'volume' },
  ]
})

const compactNotes = computed(() => {
  const apiNotes = overview.value?.notes || []
  const error = errorsById.value[activeIndicatorId.value]
  return [error, ...apiNotes].filter(Boolean).slice(0, 3)
})

const statusText = computed(() => {
  if (isLoading.value) return '載入中'
  if (hasError.value) return '資料異常'
  if (isReady.value) return '資料已連線'
  return '等待查詢'
})

const lastUpdatedText = computed(() => {
  const updated = snapshot.value?.updated_at || overview.value?.trade_date
  if (updated) return `資料時間 ${formatDateTime(updated)}`
  return overview.value ? '資料時間 --' : '尚未載入'
})

const contextItems = computed(() => [
  { label: '資料種類', value: activeIndicatorId.value === 'foreign-short' ? '日資料' : '盤中序列' },
  { label: '圖表筆數', value: formatNumber(chartPoints.value.length) },
  { label: '資料來源', value: overview.value?.source || activeIndicator.value.source },
  { label: '更新狀態', value: statusText.value },
])

async function selectIndicator(id) {
  activeIndicatorId.value = id
  if (!overviewById.value[id] && !loadingId.value) {
    await loadActiveIndicator(false)
  }
}

async function loadActiveIndicator(force = false) {
  const id = activeIndicatorId.value
  if (!force && overviewById.value[id]) return
  loadingId.value = id
  errorsById.value = { ...errorsById.value, [id]: '' }
  try {
    const result = await fetchMarketOverview(id)
    overviewById.value = { ...overviewById.value, [id]: result }
  } catch (error) {
    errorsById.value = {
      ...errorsById.value,
      [id]: error.message || '市場資料取得失敗',
    }
  } finally {
    if (loadingId.value === id) loadingId.value = ''
  }
}

function rowValue(id) {
  const item = overviewById.value[id]
  if (!item) return id === activeIndicatorId.value && isLoading.value ? '載入中' : '--'
  if (item.data_status === 'unavailable') return '未連線'
  return formatNumber(item.snapshot?.close)
}

function rowTone(id) {
  const change = overviewById.value[id]?.snapshot?.change_price
  if (change == null) return ''
  return Number(change) >= 0 ? 'tone-up' : 'tone-down'
}

function formatMetric(metric) {
  if (metric.format === 'volume') return formatVolume(metric.value)
  const value = formatNumber(metric.value)
  return metric.unit ? `${value}${metric.unit}` : value
}

function formatNumber(value) {
  if (value == null || value === '') return '--'
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '--'
  return new Intl.NumberFormat('zh-TW', {
    maximumFractionDigits: Math.abs(numeric) >= 1000 ? 0 : 2,
  }).format(numeric)
}

function formatVolume(value) {
  if (value == null || value === '') return '--'
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '--'
  if (Math.abs(numeric) >= 10000) return `${(numeric / 10000).toFixed(1)}萬`
  return formatNumber(numeric)
}

function formatDateTime(value) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function updateClock() {
  // 保留此函式供初始化前呼叫（此時 clockEl 尚未挂載）
  if (clockEl) clockEl.textContent = new Date().toLocaleTimeString('zh-TW', { hour12: false })
}

onMounted(() => {
  // 時鐘直接操作 DOM，避免每秒觸發Vue重經染
  clockEl = document.getElementById('dashboard-clock')
  const updateClock = () => {
    const text = new Date().toLocaleTimeString('zh-TW', { hour12: false })
    if (clockEl) clockEl.textContent = text
  }
  updateClock()
  loadActiveIndicator(true)
  clockTimer = window.setInterval(updateClock, 1000)
  refreshTimer = window.setInterval(() => loadActiveIndicator(true), 30000)
})

onUnmounted(() => {
  if (clockTimer) window.clearInterval(clockTimer)
  if (refreshTimer) window.clearInterval(refreshTimer)
  clockEl = null
})
</script>

<style scoped>
.home-market-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  color: #f8fafc;
  font-family: Inter, "Noto Sans TC", sans-serif;
  background:
    radial-gradient(circle at 20% 18%, rgba(20, 184, 166, 0.22), transparent 30%),
    radial-gradient(circle at 82% 22%, rgba(245, 158, 11, 0.18), transparent 28%),
    linear-gradient(135deg, #080c13 0%, #111827 48%, #171717 100%);
}

.dashboard-topbar {
  min-height: 74px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 22px 8px;
}

.topbar-title {
  font-size: 26px;
  font-weight: 900;
  line-height: 1;
}

.topbar-subtitle {
  margin-top: 7px;
  color: rgba(226, 232, 240, 0.78);
  font-size: 13px;
  font-weight: 800;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.clock {
  min-width: 94px;
  font-family: "JetBrains Mono", monospace;
  font-size: 15px;
  font-weight: 900;
  text-align: right;
}

.icon-button {
  width: 40px;
  height: 40px;
  display: inline-grid;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  background: rgba(2, 6, 23, 0.42);
  color: #f8fafc;
  cursor: pointer;
}

.indicator-switcher {
  flex: 0 0 auto;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  padding: 8px 16px 10px;
}

.indicator-tab {
  min-width: 0;
  min-height: 54px;
  display: grid;
  align-content: center;
  gap: 5px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.42);
  color: rgba(226, 232, 240, 0.78);
  cursor: pointer;
  text-align: left;
  padding: 9px 12px;
}

.indicator-tab span,
.watch-row strong {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.indicator-tab span {
  font-size: 13px;
  font-weight: 900;
}

.indicator-tab small {
  color: rgba(148, 163, 184, 0.9);
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  font-weight: 900;
}

.indicator-tab.active {
  border-color: rgba(34, 211, 238, 0.58);
  background: rgba(14, 116, 144, 0.28);
  color: #fff;
}

.dashboard-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(220px, 3fr) minmax(360px, 6fr) minmax(240px, 3fr);
  gap: 14px;
  padding: 0 16px 16px;
  overflow: hidden;
}

.left-column,
.right-column {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
}

.dash-panel {
  min-height: 0;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.34);
  backdrop-filter: blur(9px);
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.24);
  will-change: transform;
  contain: layout style;
}

.panel-title {
  height: 46px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 15px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  color: #e2e8f0;
  font-size: 14px;
  font-weight: 900;
}

.price-panel {
  flex: 0 0 32%;
}

.metric-panel {
  flex: 0 0 31%;
}

.note-panel,
.context-panel,
.watch-panel {
  flex: 1;
}

.price-panel-body {
  height: calc(100% - 46px);
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 16px;
}

.contract-code {
  display: inline-flex;
  width: fit-content;
  min-height: 28px;
  align-items: center;
  padding: 4px 9px;
  border-radius: 8px;
  background: rgba(250, 204, 21, 0.13);
  color: #fde68a;
  font-family: "JetBrains Mono", monospace;
  font-size: 12px;
  font-weight: 900;
}

.main-price {
  font-family: "JetBrains Mono", monospace;
  font-size: clamp(38px, 5vw, 64px);
  font-weight: 1000;
  line-height: 0.95;
}

.change-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-family: "JetBrains Mono", monospace;
  font-weight: 900;
}

.change-row span {
  font-size: 24px;
}

.change-row strong {
  font-size: 16px;
}

.source-line {
  display: flex;
  align-items: center;
  gap: 7px;
  color: rgba(226, 232, 240, 0.68);
  font-size: 12px;
  font-weight: 800;
}

.metric-list,
.status-stack,
.context-list,
.watch-list {
  height: calc(100% - 46px);
  min-height: 0;
  overflow: auto;
}

.metric-list {
  display: grid;
  align-content: center;
  gap: 11px;
  padding: 14px 15px;
}

.metric-line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 9px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.metric-line span,
.status-stack p,
.context-list span {
  color: rgba(226, 232, 240, 0.68);
  font-size: 12px;
  font-weight: 800;
}

.metric-line strong,
.context-list strong {
  color: #f8fafc;
  font-family: "JetBrains Mono", monospace;
  font-size: 17px;
  font-weight: 900;
  text-align: right;
}

.status-stack {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 14px 15px;
}

.status-stack p {
  margin: 0;
  line-height: 1.55;
}

.status-pill {
  display: inline-flex;
  width: fit-content;
  min-height: 28px;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.16);
  color: #e2e8f0;
  font-size: 12px;
  font-weight: 900;
}

.status-pill.active {
  background: rgba(34, 197, 94, 0.18);
  color: #86efac;
}

.status-pill.warn {
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
}

.main-chart-panel {
  position: relative;
  display: flex;
  flex-direction: column;
}

.main-panel-header {
  min-height: 62px;
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.contract-name {
  margin-left: 10px;
  color: rgba(248, 250, 252, 0.92);
  font-size: 18px;
  font-weight: 900;
}

.chart-area {
  position: relative;
  flex: 1;
  min-height: 0;
  padding: 8px 8px 4px;
}

.chart-loading {
  position: absolute;
  inset: 8px;
  display: grid;
  place-content: center;
  gap: 10px;
  background: rgba(2, 6, 23, 0.28);
}

.loading-line {
  width: 220px;
  height: 10px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.12), rgba(226, 232, 240, 0.32), rgba(148, 163, 184, 0.12));
  background-size: 200% 100%;
  animation: shimmer 1.1s infinite;
}

.loading-line.large {
  width: 300px;
}

.loading-line.short {
  width: 160px;
}

.watch-list {
  display: grid;
  align-content: start;
  gap: 8px;
  padding: 12px;
}

.watch-row {
  min-height: 62px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid rgba(148, 163, 184, 0.13);
  border-radius: 8px;
  background: rgba(2, 6, 23, 0.22);
  color: #e2e8f0;
  cursor: pointer;
  padding: 9px 10px;
  text-align: left;
}

.watch-row.active {
  border-color: rgba(34, 211, 238, 0.5);
  background: rgba(14, 116, 144, 0.23);
}

.watch-row div {
  min-width: 0;
  display: grid;
  gap: 5px;
}

.watch-row span {
  color: rgba(148, 163, 184, 0.9);
  font-family: "JetBrains Mono", monospace;
  font-size: 11px;
  font-weight: 900;
}

.watch-row strong {
  font-size: 13px;
  font-weight: 900;
}

.watch-row em {
  flex: 0 0 auto;
  color: rgba(226, 232, 240, 0.76);
  font-family: "JetBrains Mono", monospace;
  font-size: 13px;
  font-style: normal;
  font-weight: 900;
}

.context-list {
  display: grid;
  align-content: center;
  gap: 10px;
  padding: 14px;
}

.context-list article {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 38px;
}

.price-up,
.tone-up,
.tone-up strong {
  color: #f87171 !important;
}

.price-down,
.tone-down,
.tone-down strong {
  color: #34d399 !important;
}

.tone-up {
  color: #f87171 !important;
}

.tone-down {
  color: #34d399 !important;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 1180px) {
  .dashboard-grid {
    grid-template-columns: 260px minmax(0, 1fr);
  }

  .right-column {
    display: none;
  }
}

@media (max-width: 820px) {
  .home-market-page {
    overflow: auto;
  }

  .dashboard-topbar {
    align-items: flex-start;
    padding-top: 72px;
  }

  .indicator-switcher,
  .dashboard-grid {
    grid-template-columns: 1fr;
  }

  .dashboard-grid {
    overflow: visible;
  }

  .left-column {
    order: 2;
  }

  .main-chart-panel {
    min-height: 420px;
  }
}
</style>
