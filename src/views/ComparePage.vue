<template>
  <div class="compare-container">
    <div class="compare-header" :class="{ collapsed: headerCollapsed }">
      <button
        class="header-toggle-btn"
        type="button"
        :title="headerCollapsed ? '展開選股搜尋' : '收合選股搜尋'"
        @click="toggleHeader"
      >
        <ChevronDown v-if="headerCollapsed" :size="18" :stroke-width="3" />
        <ChevronUp v-else :size="18" :stroke-width="3" />
      </button>

      <div v-show="!headerCollapsed" class="header-content">
        <div class="compare-title-row">
          <h3 class="title">選股比較</h3>
          <button class="ai-exec-btn" type="button" @click="compareStocks">執行比較</button>
        </div>

        <div class="selector-grid">
          <div v-for="(slot, index) in stockSlots" :key="index" class="selector-item">
            <div class="selector-label">標的 {{ index + 1 }}</div>
            <div class="search-box">
              <button
                type="button"
                class="selector-trigger company-name-cell justify-center"
                @click="openStockModal(index)"
              >
                <component v-if="slot.data" :is="getIndustryIcon(slot.data.industryGroup)" class="company-icon" />
                {{ slot.data?.stockName || slot.query || '點擊選擇公司' }}
              </button>
            </div>
            <div v-if="slot.error" class="empty-placeholder error-text" style="color: #dc2626; min-height: 30px; font-size: 16px;">
              {{ slot.error }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="compare-content-area">

      <div v-if="isLoading" class="empty-state">
        <div class="loading-bar"></div>
        <div class="empty-message-text">讀取比較資料中</div>
      </div>

      <div v-else-if="!comparisonReady" class="empty-state">
        <div class="empty-illustration">□</div>
        <div class="empty-message-text">選擇公司後開始比較</div>
      </div>

      <div v-else class="compare-body">
        <div class="compare-section">
          <h3 class="section-heading">
            <span class="section-icon">i</span>
            基本資訊
          </h3>
          <div class="compare-row">
            <div class="row-label">公司名稱</div>
            <div v-for="(slot, idx) in stockSlots" :key="idx" class="row-value highlight company-name-cell">
              <component v-if="slot.data" :is="getIndustryIcon(slot.data.industryGroup)" class="company-icon" />
              {{ slot.data?.stockName || '-' }}
            </div>
          </div>
          <div class="compare-row">
            <div class="row-label">市場</div>
            <div v-for="(slot, idx) in stockSlots" :key="idx" class="row-value">
              {{ slot.data?.market || '-' }}
            </div>
          </div>
          <div class="compare-row">
            <div class="row-label">產業</div>
            <div v-for="(slot, idx) in stockSlots" :key="idx" class="row-value">
              {{ groupLabel(slot.data?.industryGroup) || slot.data?.industryName || '-' }}
            </div>
          </div>
        </div>

        <div class="compare-section">
          <h3 class="section-heading">
            <span class="section-icon">E</span>
            EPS 與估值
          </h3>
          <div v-for="row in valuationRows" :key="row.label" class="compare-row">
            <div class="row-label">{{ row.label }}</div>
            <div
              v-for="(slot, idx) in stockSlots"
              :key="`${row.key}-${idx}`"
              class="row-value row-value-with-diff"
              :class="valueClass(row, slot.data)"
            >
              <span>{{ displayRowValue(row, slot.data) }}</span>
              <small v-if="diffText(row, idx)" :class="diffClass(row, idx)">
                {{ diffText(row, idx) }}
              </small>
            </div>
          </div>
        </div>

        <div class="compare-section">
          <h3 class="section-heading">
            <span class="section-icon">B</span>
            財務結構
          </h3>
          <div v-for="row in balanceRows" :key="row.label" class="compare-row">
            <div class="row-label">{{ row.label }}</div>
            <div
              v-for="(slot, idx) in stockSlots"
              :key="`${row.key}-${idx}`"
              class="row-value row-value-with-diff"
              :class="valueClass(row, slot.data)"
            >
              <span>{{ displayRowValue(row, slot.data) }}</span>
              <small v-if="diffText(row, idx)" :class="diffClass(row, idx)">
                {{ diffText(row, idx) }}
              </small>
            </div>
          </div>
        </div>

        <div class="compare-section">
          <h3 class="section-heading">
            <span class="section-icon">Q</span>
            近期 EPS
          </h3>
          <div class="history-grid">
            <div v-for="(slot, idx) in stockSlots" :key="idx" class="history-column">
              <div class="history-title company-name-cell">
                <component v-if="slot.data" :is="getIndustryIcon(slot.data.industryGroup)" class="company-icon" />
                {{ slot.data?.stockName || '-' }}
              </div>
              <div v-if="slot.data?.epsHistory?.length" class="eps-bars">
                <div v-for="item in slot.data.epsHistory.slice(0, 6)" :key="`${item.report_year}-${item.report_quarter}`" class="eps-bar-row">
                  <span>{{ item.report_year }}Q{{ item.report_quarter }}</span>
                  <div class="bar-track">
                    <div class="bar-fill" :style="{ width: epsBarWidth(item.eps_quarter, slot.data.epsHistory) }"></div>
                  </div>
                  <strong>{{ formatNumber(item.eps_quarter) }}</strong>
                </div>
              </div>
              <div v-else class="empty-history">-</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showStockModal" class="modal-overlay" @click.self="closeStockModal">
      <div class="modal-content">
        <div class="modal-header">
          <div>
            <h3>選擇股票</h3>
            <p>替換標的 {{ activeSlotIndex + 1 }}</p>
          </div>
          <button class="close-btn" type="button" title="關閉" @click="closeStockModal">×</button>
        </div>

        <div class="modal-searchbar">
          <SearchBar
            v-model="modalSearchQuery"
            v-model:market="modalMarket"
            v-model:industry-group="modalIndustry"
            id-prefix="compare-stock-search"
            @select-stock="selectStock"
            @submit="selectStockByQuery"
            @reset="resetModalSearch"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import {
  fetchBalanceSheetHistory,
  fetchEpsHistory,
} from '@/services/financialApi.js'
import SearchBar from '@/components/SearchBar.vue'
import {
  Cpu,
  Landmark,
  Plane,
  Monitor,
  Microscope,
  HardHat,
  Leaf,
  ShoppingCart,
  Factory,
  Box,
  ChevronDown,
  ChevronUp
} from 'lucide-vue-next'

const industryGroups = [
  { value: 'semiconductor', label: '半導體' },
  { value: 'finance', label: '金融' },
  { value: 'aviation', label: '航空/航運' },
  { value: 'electronics', label: '電子科技' },
  { value: 'biotech', label: '生技醫療' },
  { value: 'construction', label: '建材營造' },
  { value: 'energy_green', label: '能源綠能' },
  { value: 'consumer', label: '消費服務' },
  { value: 'traditional', label: '傳產製造' },
  { value: 'other', label: '其他' },
]

const stockSlots = reactive([
  { query: '台積電', stockCode: '2330', data: null, error: '' },
  { query: '鴻海', stockCode: '2317', data: null, error: '' },
  { query: '聯發科', stockCode: '2454', data: null, error: '' },
])

const isLoading = ref(false)
const headerCollapsed = ref(false)
const showStockModal = ref(false)
const activeSlotIndex = ref(0)
const modalSearchQuery = ref('')
const modalMarket = ref('all')
const modalIndustry = ref('')
const comparisonReady = computed(() => stockSlots.some((slot) => slot.data))

const valuationRows = [
  { label: '最近期別', key: 'period' },
  { label: '單季 EPS', key: 'epsQuarter', direction: 'higher' },
  { label: '累計 EPS', key: 'basicEps', direction: 'higher' },
  { label: 'EPS YoY', key: 'epsYoy', direction: 'higher', format: 'percent' },
  { label: 'EPS QoQ', key: 'epsQoq', direction: 'higher', format: 'percent' },
  { label: 'EPS TTM', key: 'epsTtm', direction: 'higher' },
]

const balanceRows = [
  { label: '資產總額', key: 'totalAssets', format: 'compact' },
  { label: '權益總額', key: 'totalEquity', format: 'compact', direction: 'higher' },
  { label: '負債比率', key: 'debtRatio', format: 'percent', direction: 'lower' },
  { label: '流動比率', key: 'currentRatio', format: 'percent', direction: 'higher' },
]

onMounted(compareStocks)

function toggleHeader() {
  headerCollapsed.value = !headerCollapsed.value
}

function openStockModal(index) {
  activeSlotIndex.value = index
  modalSearchQuery.value = stockSlots[index].data?.stockName || stockSlots[index].query || ''
  modalMarket.value = stockSlots[index].data?.market || 'all'
  modalIndustry.value = stockSlots[index].data?.industryGroup || ''
  showStockModal.value = true
}

function closeStockModal() {
  showStockModal.value = false
}

function selectStock(item) {
  const slot = stockSlots[activeSlotIndex.value]
  slot.query = item.stock_name
  slot.stockCode = item.stock_code
  slot.error = ''
  slot.data = null
  closeStockModal()
  compareStocks()
}

function selectStockByQuery({ query }) {
  const keyword = query.trim()
  if (!keyword) return
  const slot = stockSlots[activeSlotIndex.value]
  slot.query = keyword
  slot.stockCode = ''
  slot.error = ''
  slot.data = null
  closeStockModal()
  compareStocks()
}

function resetModalSearch() {
  modalSearchQuery.value = ''
  modalMarket.value = 'all'
  modalIndustry.value = ''
}

async function compareStocks() {
  isLoading.value = true
  await Promise.all(stockSlots.map((slot) => loadSlot(slot)))
  isLoading.value = false
}

async function loadSlot(slot) {
  slot.error = ''
  slot.data = null
  const identifier = slot.stockCode || slot.query
  if (!identifier) return

  try {
    const [epsResult, balanceResult] = await Promise.all([
      fetchEpsHistory(identifier, { limit: 12 }),
      fetchBalanceSheetHistory(identifier, { limit: 8 }),
    ])

    const latestEps = epsResult.results?.[0] ?? null
    const latestBalance = balanceResult.results?.[0] ?? null
    const base = latestEps || latestBalance

    if (!base) {
      slot.error = '查無資料'
      return
    }

    slot.data = {
      stockCode: base.stock_code || epsResult.stock_code,
      stockName: base.stock_name || slot.query,
      market: base.market || epsResult.market,
      industryGroup: base.industry_group,
      industryName: base.industry_name,
      period: latestEps ? `${latestEps.report_year}Q${latestEps.report_quarter}` : '--',
      epsQuarter: latestEps?.eps_quarter,
      basicEps: latestEps?.basic_eps,
      epsYoy: latestEps?.eps_yoy,
      epsQoq: latestEps?.eps_qoq,
      epsTtm: calculateEpsTtm(epsResult.results ?? []),
      totalAssets: latestBalance?.total_assets,
      totalEquity: latestBalance?.total_equity,
      debtRatio: latestBalance?.debt_ratio,
      currentRatio: latestBalance?.current_ratio,
      epsHistory: epsResult.results ?? [],
    }
  } catch (err) {
    slot.error = err.message || '資料取得失敗'
  }
}

function calculateEpsTtm(rows) {
  const quarters = rows
    .slice(0, 4)
    .map((row) => Number(row.eps_quarter))
    .filter((value) => Number.isFinite(value))

  if (!quarters.length) return null
  return Number(quarters.reduce((sum, value) => sum + value, 0).toFixed(2))
}

function displayRowValue(row, data) {
  if (!data) return '-'
  const value = data[row.key]
  if (row.format === 'percent') return formatPercent(value)
  if (row.format === 'compact') return formatCompact(value)
  return formatNumber(value)
}

function valueClass(row, data) {
  if (!row.direction || !data) return ''
  const values = stockSlots
    .map((slot) => Number(slot.data?.[row.key]))
    .filter((value) => Number.isFinite(value))
  const current = Number(data[row.key])
  if (!Number.isFinite(current) || values.length < 2) return ''
  const target = row.direction === 'higher' ? Math.max(...values) : Math.min(...values)
  return current === target ? 'highlight' : ''
}

function numericValue(row, data) {
  const value = Number(data?.[row.key])
  return Number.isFinite(value) ? value : null
}

function diffText(row, index) {
  if (index === 0 || !row.direction) return ''
  const base = numericValue(row, stockSlots[0]?.data)
  const current = numericValue(row, stockSlots[index]?.data)
  if (base === null || current === null) return ''

  const diff = current - base
  if (diff === 0) return '±0'
  const sign = diff > 0 ? '+' : ''
  if (row.format === 'percent') return `${sign}${diff.toFixed(2)}%`
  if (row.format === 'compact') return `${sign}${formatCompact(diff)}`
  return `${sign}${formatNumber(diff)}`
}

function diffClass(row, index) {
  const base = numericValue(row, stockSlots[0]?.data)
  const current = numericValue(row, stockSlots[index]?.data)
  if (base === null || current === null || current === base) return 'diff-neutral'

  const isBetter = row.direction === 'higher' ? current > base : current < base
  return isBetter ? 'diff-better' : 'diff-worse'
}

function groupLabel(value) {
  return industryGroups.find((group) => group.value === value)?.label ?? value
}

function getIndustryIcon(group) {
  switch (group) {
    case 'semiconductor': return Cpu
    case 'finance': return Landmark
    case 'aviation': return Plane
    case 'electronics': return Monitor
    case 'biotech': return Microscope
    case 'construction': return HardHat
    case 'energy_green': return Leaf
    case 'consumer': return ShoppingCart
    case 'traditional': return Factory
    case 'other': return Box
    default: return Box
  }
}

function formatNumber(value) {
  if (value == null || value === '') return '-'
  if (typeof value === 'string') return value
  return new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 }).format(Number(value))
}

function formatPercent(value) {
  if (value == null || value === '') return '-'
  const numeric = Number(value)
  const sign = numeric > 0 ? '+' : ''
  return `${sign}${numeric.toFixed(2)}%`
}

function formatCompact(value) {
  if (value == null || value === '') return '-'
  return new Intl.NumberFormat('zh-TW', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value))
}

function epsBarWidth(value, rows) {
  const max = Math.max(...rows.map((item) => Math.abs(Number(item.eps_quarter) || 0)), 1)
  const current = Math.abs(Number(value) || 0)
  return `${Math.max(4, Math.round((current / max) * 100))}%`
}
</script>

<style scoped>
.compare-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  color: #1d1d1f;
  overflow: hidden;
  font-family: Inter, "Noto Sans TC", sans-serif;
}

.compare-header {
  position: relative;
  flex: 0 0 auto;
  background: #f5f5f7;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  padding: 30px 0;
  transition: padding 0.2s ease, border-color 0.2s ease;
}

.compare-header.collapsed {
  height: 0;
  padding: 0;
  border-bottom-color: transparent;
  overflow: visible;
}

.header-content {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 40px;
}

.compare-title-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  margin-bottom: 24px;
}

.title {
  font-size: 32px;
  letter-spacing: -0.015em;
  font-weight: 700;
  margin: 0;
  text-align: center;
  color: #1d1d1f;
}

.selector-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 30px;
}

.selector-item {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

.selector-label {
  align-self: flex-start;
  color: #6e6e73;
  font-size: 13px;
  font-weight: 800;
}

.search-box {
  position: relative;
  width: 100%;
}

.search-box input {
  width: 100%;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #d2d2d7;
  background: #f5f5f7;
  font-size: 26px;
  font-weight: 900;
  transition: all 0.2s;
  text-align: center;
  height: 60px;
}

.selector-trigger {
  width: 100%;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #d2d2d7;
  background: #f5f5f7;
  color: #1d1d1f;
  cursor: pointer;
  font-size: 26px;
  font-weight: 900;
  transition: all 0.2s;
  text-align: center;
  height: 60px;
}

.selector-trigger:hover {
  background: #ffffff;
  border-color: #0066cc;
  box-shadow: 0 0 0 4px rgba(0, 102, 204, 0.1);
}

.search-box input:focus {
  outline: none;
  background: #ffffff;
  border-color: #0066cc;
  box-shadow: 0 0 0 4px rgba(0, 102, 204, 0.1);
}

.selected-info {
  text-align: center;
  margin-top: 8px;
}

.case-type-tag {
  font-size: 25px;
  font-weight: 700;
  color: #1d1d1f;
  margin-bottom: 2px;
}

.case-district {
  font-size: 20px;
  color: #86868b;
}

.empty-placeholder {
  min-height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #86868b;
  font-size: 22px;
  font-weight: 900;
  text-align: center;
}

.ai-exec-btn {
  background: #ffffff;
  border: 1px solid #d2d2d7;
  border-radius: 20px;
  padding: 8px 20px;
  font-size: 14px;
  font-weight: 600;
  color: #1d1d1f;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

.ai-exec-btn:hover {
  background: #f5f5f7;
  border-color: #86868b;
}

.header-toggle-btn {
  position: absolute;
  bottom: -12px;
  left: 50%;
  z-index: 30;
  width: 40px;
  height: 24px;
  transform: translateX(-50%);
  border: 1px solid #d1d5da;
  border-radius: 12px;
  background: #ffffff;
  color: #86868b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 900;
  line-height: 1;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: all 0.2s;
}

.header-toggle-btn:hover {
  background: #f5f5f7;
  color: #1d1d1f;
  transform: translateX(-50%) scale(1.1);
}

.compare-content-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: white;
}

.compare-body {
  max-width: 1200px;
  margin: 60px auto;
  padding: 0 40px;
}

.compare-section {
  margin-bottom: 80px;
}

.section-heading {
  font-size: 32px;
  letter-spacing: -0.01em;
  font-weight: 900;
  border-bottom: 3px solid #215f9a;
  padding-bottom: 12px;
  margin-bottom: 24px;
  color: #1d1d1f;
  display: flex;
  align-items: center;
  gap: 12px;
}

.section-icon {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #215f9a;
  color: #ffffff;
  font-size: 22px;
  font-weight: 900;
}

.compare-row {
  display: grid;
  grid-template-columns: 200px repeat(3, minmax(0, 1fr));
  gap: 20px;
  padding: 12px 0;
  border-bottom: 1px solid #e5e7eb;
  align-items: center;
}

.row-label {
  font-weight: 800;
  color: #1d1d1f;
  font-size: 22px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.row-value {
  min-width: 0;
  font-size: 22px;
  line-height: 1.2;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #111827;
}

.row-value.highlight {
  font-weight: 800;
  color: #215f9a;
}

.company-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.company-name-cell.justify-center {
  justify-content: center;
}

.company-icon {
  width: 22px;
  height: 22px;
  color: #215f9a;
  flex-shrink: 0;
}

.row-value-with-diff {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  overflow: hidden;
}

.row-value-with-diff > span {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row-value-with-diff small {
  font-size: 14px;
  line-height: 1;
  font-weight: 900;
  letter-spacing: 0;
}

.diff-better {
  color: #16a34a;
}

.diff-worse {
  color: #dc2626;
}

.diff-neutral {
  color: #86868b;
}

.history-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 30px;
}

.history-column {
  min-width: 0;
}

.history-title {
  margin-bottom: 12px;
  color: #1d1d1f;
  font-size: 25px;
  font-weight: 700;
}

.eps-bars {
  display: grid;
  gap: 10px;
}

.eps-bar-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr) 64px;
  align-items: center;
  gap: 10px;
}

.eps-bar-row span,
.eps-bar-row strong {
  color: #1d1d1f;
  font-size: 14px;
  font-weight: 700;
}

.eps-bar-row strong {
  text-align: right;
}

.bar-track {
  height: 10px;
  overflow: hidden;
  border-radius: 8px;
  background: #e5e7eb;
}

.bar-fill {
  height: 100%;
  border-radius: 8px;
  background: #215f9a;
}

.empty-history {
  color: #86868b;
  font-size: 22px;
  font-weight: 900;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: rgba(0, 0, 0, 0.5);
}

.modal-content {
  width: min(980px, 92vw);
  height: min(760px, 88vh);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 20px 50px rgba(0,0,0,0.3);
}

.modal-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #e1e4e8;
}

.modal-header h3 {
  margin: 0;
  color: #1d1d1f;
  font-size: 24px;
  font-weight: 800;
}

.modal-header p {
  margin: 4px 0 0;
  color: #86868b;
  font-size: 14px;
  font-weight: 700;
}

.close-btn {
  width: 38px;
  height: 38px;
  border: none;
  border-radius: 50%;
  background: #f5f5f7;
  color: #86868b;
  cursor: pointer;
  font-size: 26px;
  line-height: 1;
}

.close-btn:hover {
  background: #d70015;
  color: #ffffff;
}

.modal-searchbar {
  flex: 0 0 auto;
  background: #f5f5f7;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 120px 0;
  color: #86868b;
}

.empty-illustration {
  margin-bottom: 24px;
  font-size: 56px;
  opacity: 0.25;
}

.empty-message-text {
  font-size: 32px;
  font-weight: 900;
  color: #1d1d1f;
  margin-top: 16px;
}

.loading-bar {
  width: min(360px, 70%);
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(90deg, #d1d5da, #0066cc, #d1d5da);
  background-size: 200% 100%;
  animation: loading 1s infinite;
}

@keyframes loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 900px) {
  .compare-header {
    padding-top: 72px;
  }

  .header-content,
  .compare-body {
    padding: 0 20px;
  }

  .selector-grid,
  .history-grid {
    grid-template-columns: 1fr;
  }

  .compare-content-area {
    height: auto;
    max-height: none;
  }

  .compare-container {
    overflow: auto;
  }

  .compare-row {
    grid-template-columns: 80px repeat(3, minmax(0, 1fr));
    min-width: 100%;
  }

  .row-label,
  .row-value {
    font-size: 13px;
    padding: 12px 6px;
  }
}
</style>
