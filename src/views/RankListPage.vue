<template>
  <div class="event-list-container">
    <div class="rank-header" :class="{ collapsed: headerCollapsed }">
      <button
        class="header-toggle-btn"
        type="button"
        :title="headerCollapsed ? '展開搜尋' : '收合搜尋'"
        @click="toggleHeader"
      >
        <ChevronDown v-if="headerCollapsed" :size="18" :stroke-width="3" />
        <ChevronUp v-else :size="18" :stroke-width="3" />
      </button>

      <div v-show="!headerCollapsed" class="header-content">
        <SearchBar
          v-model="searchQuery"
          v-model:market="filters.market"
          v-model:industry-group="filters.industryGroup"
          id-prefix="rank-stock-search"
          :show-results="false"
          :show-refresh="true"
          @reset="resetFilters"
          @refresh="loadRanking"
        >
          <template #leading>
            <div class="filter-group mode-group">
              <button
                v-for="option in modeOptions"
                :key="option.value"
                type="button"
                class="mode-btn"
                :class="{ active: filters.mode === option.value }"
                @click="setMode(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
          </template>

          <template #filters>
            <div v-if="filters.mode === 'eps'" class="filter-group">
              <label class="quick-label">EPS</label>
              <select v-model="filters.epsType" class="filter-select">
                <option value="ytd">累計</option>
                <option value="quarter">單季</option>
              </select>
            </div>

            <div class="filter-group">
              <label class="quick-label">排序</label>
              <select v-model="filters.ordering" class="filter-select">
                <option value="desc">高到低</option>
                <option value="asc">低到高</option>
              </select>
            </div>
          </template>
        </SearchBar>
      </div>
    </div>

    <div class="list-stats-info">
      <div class="stats-text">
        找到 {{ filteredRows.length }} 筆符合條件的公司
        <span class="period-note">{{ periodLabel }}</span>
      </div>
      <div class="industry-legend">
        <button
          v-for="group in industryGroups"
          :key="group.value"
          type="button"
          class="legend-item"
          :class="{ active: isIndustrySelected(group.value) }"
          :title="isIndustrySelected(group.value) ? '點擊取消篩選' : group.label"
          @click="toggleIndustryFilter(group.value)"
        >
          <component :is="getIndustryIcon(group.value)" class="legend-icon" />
          <span>{{ group.label }}</span>
        </button>
      </div>
    </div>

    <div class="list-content">
      <div v-if="isLoading" class="empty-list">
        <div class="loading-bar"></div>
        <p>讀取排行中</p>
      </div>

      <div v-else-if="error" class="empty-list error-list">
        <p>{{ error }}</p>
      </div>

      <div v-else-if="filteredRows.length === 0" class="empty-list">
        <div class="empty-icon">□</div>
        <p>查無符合條件的公司資料</p>
      </div>

      <div v-else class="mail-list-wrapper">
        <div v-for="item in filteredRows" :key="`${item.rank}-${item.stock_code}`" class="list-card">
          <div class="list-card-container">
            <div class="card-left">
              <div class="case-type-circle" :class="rankCircleClass(item.rank)">
                <component :is="getIndustryIcon(item.industry_group)" class="rank-icon" />
              </div>
            </div>

            <div class="card-middle">
              <div class="card-top-row">
                <span class="card-sender">{{ item.stock_name }}</span>
                <span class="card-date">{{ item.market }}</span>
              </div>
              <div class="card-subject">
                <span class="case-id">[{{ groupLabel(item.industry_group) || item.industry_name || item.industry || '未分類' }}]</span>
                {{ subjectText(item) }}
              </div>
              <div class="card-summary">
                {{ summaryText(item) }}
              </div>
            </div>

            <div class="card-right">
              <div class="risk-badge" :class="badgeClass(item)">
                {{ mainMetric(item) }}
              </div>
              <div class="secondary-metric">
                {{ secondaryMetric(item) }}
              </div>
              <div v-if="item.closing_price != null" class="price-metric">
                現價 {{ formatNumber(item.closing_price) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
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
import { fetchEpsRanking, fetchPeRanking } from '@/services/financialApi.js'
import SearchBar from '@/components/SearchBar.vue'

const modeOptions = [
  { value: 'eps', label: 'EPS' },
  { value: 'pe', label: '本益比' },
]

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

const filters = reactive({
  mode: 'eps',
  market: 'all',
  industryGroup: [],
  epsType: 'ytd',
  ordering: 'desc',
})

const rankingData = ref(null)
const isLoading = ref(false)
const error = ref('')
const searchQuery = ref('')
const headerCollapsed = ref(false)
let requestSerial = 0

const filteredRows = computed(() => {
  const rows = rankingData.value?.results ?? []
  if (!searchQuery.value) return rows
  const q = searchQuery.value.toLowerCase()
  return rows.filter((item) => {
    return [
      item.stock_code,
      item.stock_name,
      item.market,
      item.industry_name,
      item.industry_group,
      item.industry,
    ].some((value) => String(value ?? '').toLowerCase().includes(q))
  })
})

const periodLabel = computed(() => {
  if (!rankingData.value) return '尚未載入'
  if (filters.mode === 'eps') return rankingData.value.period || '最新財報期'
  return rankingData.value.price_date ? `股價日 ${rankingData.value.price_date}` : '最新收盤價'
})

watch(
  () => [
    filters.mode,
    filters.market,
    filters.industryGroup.join(','),
    filters.epsType,
    filters.ordering,
  ],
  () => loadRanking(),
)

onMounted(loadRanking)

function toggleHeader() {
  headerCollapsed.value = !headerCollapsed.value
}

function setMode(mode) {
  filters.mode = mode
  filters.ordering = mode === 'pe' ? 'asc' : 'desc'
}

function resetFilters() {
  filters.mode = 'eps'
  filters.market = 'all'
  filters.industryGroup = []
  filters.epsType = 'ytd'
  filters.ordering = 'desc'
  searchQuery.value = ''
}

async function loadRanking() {
  const serial = ++requestSerial
  isLoading.value = true
  error.value = ''
  try {
    const result = filters.mode === 'eps'
      ? await fetchEpsRanking({
          market: filters.market,
          industryGroup: filters.industryGroup,
          epsType: filters.epsType,
          profitableOnly: false,
          ordering: filters.ordering,
          limit: 100,
        })
      : await fetchPeRanking({
          market: filters.market,
          industryGroup: filters.industryGroup,
          ordering: filters.ordering,
          limit: 100,
        })

    if (serial === requestSerial) rankingData.value = result
  } catch (err) {
    if (serial === requestSerial) {
      rankingData.value = null
      error.value = err.message || '排行資料取得失敗'
    }
  } finally {
    if (serial === requestSerial) isLoading.value = false
  }
}

function subjectText(item) {
  if (filters.mode === 'pe') {
    return `本益比 ${formatNumber(item.pe_ratio)} / 收盤價 ${formatNumber(item.closing_price)}`
  }
  const eps = filters.epsType === 'ytd' ? item.basic_eps : item.eps_quarter
  return `${filters.epsType === 'ytd' ? '累計 EPS' : '單季 EPS'} ${formatNumber(eps)}`
}

function summaryText(item) {
  if (filters.mode === 'pe') {
    return `EPS TTM ${formatNumber(item.eps_ttm)}，TTM 期間 ${item.ttm_period || '--'}，可用季數 ${item.quarters_available ?? '--'}`
  }
  return `YoY ${formatPercent(item.eps_yoy)}，QoQ ${formatPercent(item.eps_qoq)}，營收 ${formatCompact(item.revenue)}，營業利益 ${formatCompact(item.operating_income)}`
}

function mainMetric(item) {
  if (filters.mode === 'pe') return `PE ${formatNumber(item.pe_ratio)}`
  const eps = filters.epsType === 'ytd' ? item.basic_eps : item.eps_quarter
  return `EPS ${formatNumber(eps)}`
}

function secondaryMetric(item) {
  if (filters.mode === 'pe') return `EPS ${formatNumber(item.eps_ttm)}`
  return `YoY ${formatPercent(item.eps_yoy)}`
}

function badgeClass(item) {
  if (filters.mode === 'pe') {
    const pe = Number(item.pe_ratio)
    if (pe <= 12) return 'risk-normal'
    if (pe >= 30) return 'risk-extreme'
    return 'risk-high'
  }
  const eps = Number(filters.epsType === 'ytd' ? item.basic_eps : item.eps_quarter)
  if (eps >= 10) return 'risk-normal'
  if (eps <= 0) return 'risk-extreme'
  return 'risk-high'
}

function rankCircleClass(rank) {
  if (rank <= 3) return 'rank-top'
  if (rank <= 10) return 'rank-watch'
  return ''
}

function toggleIndustryFilter(value) {
  filters.industryGroup = isIndustrySelected(value)
    ? filters.industryGroup.filter(group => group !== value)
    : [...filters.industryGroup, value]
}

function isIndustrySelected(value) {
  return filters.industryGroup.includes(value)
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
  if (value == null || value === '') return '--'
  return new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 }).format(Number(value))
}

function formatPercent(value) {
  if (value == null || value === '') return '--'
  const sign = Number(value) > 0 ? '+' : ''
  return `${sign}${Number(value).toFixed(2)}%`
}

function formatCompact(value) {
  if (value == null || value === '') return '--'
  return new Intl.NumberFormat('zh-TW', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value))
}
</script>

<style scoped>
.event-list-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
  color: #1d1d1f;
  font-family: Inter, "Noto Sans TC", sans-serif;
}

.rank-header {
  position: relative;
  flex: 0 0 auto;
  background: #f8f9fa;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  padding: 16px 0;
  transition: padding 0.2s ease, border-color 0.2s ease;
}

.rank-header.collapsed {
  height: 0;
  padding: 0;
  border-bottom-color: transparent;
  overflow: visible;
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
  line-height: 1;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: all 0.2s;
}

.header-toggle-btn:hover {
  background: #f5f5f7;
  color: #1d1d1f;
  transform: translateX(-50%) scale(1.1);
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mode-group {
  padding-right: 6px;
}

.mode-btn {
  height: 36px;
  padding: 0 14px;
  border: 1px solid #d1d5da;
  border-radius: 18px;
  background: #ffffff;
  color: #374151;
  cursor: pointer;
  font-size: 14px;
  font-weight: 700;
}

.mode-btn.active {
  background: #0066cc;
  border-color: #0066cc;
  color: #ffffff;
}

.quick-label {
  font-size: 13px;
  font-weight: 600;
  color: #4b5563;
  white-space: nowrap;
}

.filter-select,
.filter-input {
  height: 36px;
  padding: 0 12px;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  background: white;
  font-size: 14px;
  color: #374151;
  transition: all 0.2s;
}

.filter-input {
  width: 220px;
}

.filter-select:focus,
.filter-input:focus {
  outline: none;
  border-color: #215f9a;
  box-shadow: 0 0 0 2px rgba(33, 95, 154, 0.1);
}

.search-group {
  margin-left: auto;
}

.reset-link,
.refresh-link {
  background: none;
  border: none;
  color: #0066cc;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  padding: 0;
}

.refresh-link {
  width: 34px;
  height: 34px;
  border: 1px solid #d1d5da;
  border-radius: 50%;
  background: #ffffff;
  font-size: 18px;
}

.reset-link:hover {
  text-decoration: underline;
}

.list-stats-info {
  flex: 0 0 auto;
  padding: 12px 30px;
  background-color: #f1f3f5;
  border-bottom: 1px solid #e1e4e8;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stats-text {
  font-size: 14px;
  color: #6c757d;
  font-weight: 500;
}

.industry-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: #4b5563;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  background: white;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #d1d5da;
  cursor: pointer;
  font-size: 12px;
  color: #4b5563;
  transition: all 0.15s;
}

.legend-item:hover {
  border-color: #215f9a;
  background: #f0f7ff;
  color: #215f9a;
}

.legend-item.active {
  background: #215f9a;
  border-color: #215f9a;
  color: #ffffff;
}

.legend-item.active .legend-icon {
  color: #ffffff;
}

.legend-icon {
  width: 14px;
  height: 14px;
  color: #6b7280;
}

.period-note {
  margin-left: 12px;
  color: #0066cc;
  font-weight: 700;
}

.list-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px;
}

.mail-list-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  background: white;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  overflow: hidden;
}

.list-card {
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f2;
  cursor: pointer;
  transition: all 0.2s;
}

.list-card:hover {
  background-color: #f5faff;
}

.list-card-container {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.card-left {
  flex-shrink: 0;
}

.case-type-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  background: #94a3b8;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.rank-icon {
  width: 22px;
  height: 22px;
  stroke-width: 2.6;
}

.case-type-circle.rank-top {
  background: #ef4444;
}

.case-type-circle.rank-watch {
  background: #f59e0b;
}

.card-middle {
  flex: 1;
  min-width: 0;
}

.card-top-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 4px;
}

.card-sender {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 700;
  font-size: 15px;
  color: #1d1d1f;
}

.card-date {
  flex: 0 0 auto;
  font-size: 13px;
  color: #86868b;
}

.card-subject {
  font-weight: 600;
  font-size: 16px;
  color: #1d1d1f;
  margin-bottom: 4px;
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.case-id {
  flex: 0 0 auto;
  color: #0066cc;
  font-family: monospace;
}

.card-summary {
  font-size: 14px;
  color: #4b5563;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  width: 132px;
}

.risk-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
}

.risk-extreme { background: #fee2e2; color: #b91c1c; }
.risk-high { background: #ffedd5; color: #9a3412; }
.risk-normal { background: #e0f2fe; color: #0369a1; }

.secondary-metric {
  color: #6b7280;
  font-size: 12px;
  font-weight: 700;
}

.price-metric {
  color: #374151;
  font-size: 12px;
  font-weight: 700;
  padding: 2px 6px;
  background: #f3f4f6;
  border-radius: 4px;
}

.empty-list {
  display: flex;
  min-height: 420px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: #86868b;
}

.empty-list p {
  margin: 0;
  font-weight: 700;
}

.empty-icon {
  font-size: 52px;
  opacity: 0.26;
}

.error-list {
  color: #b91c1c;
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

@media (max-width: 840px) {
  .list-stats-info {
    display: none;
  }

  .rank-header {
    padding-top: 72px;
  }

  .event-list-container {
    padding-top: 0;
  }

  .search-group {
    margin-left: 0;
  }

  .filter-input {
    width: min(100%, 260px);
  }

  .list-content {
    padding: 14px;
  }

  .card-right {
    width: 108px;
  }
}
</style>
