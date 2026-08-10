<template>
  <div class="search-bar-container" :class="{ compact }">
    <slot name="leading" />

    <div class="filter-group">
      <label class="quick-label" :for="marketSelectId">市場</label>
      <select :id="marketSelectId" v-model="marketModel" class="filter-select" @change="scheduleSearch({ force: true })">
        <option value="all">全部</option>
        <option value="TWSE">上市</option>
        <option value="TPEx">上櫃</option>
      </select>
    </div>

    <div class="filter-group">
      <label class="quick-label">產業</label>
      <div class="industry-filter">
        <button
          type="button"
          class="filter-button"
          :class="{ active: selectedIndustryValues.length > 0 }"
          @click="showIndustryMenu = !showIndustryMenu"
        >
          <SlidersHorizontal :size="15" />
          <span>{{ selectedIndustryLabel }}</span>
        </button>
        <div v-if="showIndustryMenu" class="industry-menu">
          <button
            v-for="group in industryOptions"
            :key="group.value || 'all'"
            type="button"
            class="industry-option"
            :class="{ active: isIndustrySelected(group.value) }"
            @click="selectIndustry(group.value)"
          >
            <Check v-if="isIndustrySelected(group.value)" :size="14" />
            <span v-else class="check-placeholder" />
            {{ group.label }}
          </button>
        </div>
      </div>
    </div>

    <slot name="filters" />

    <div class="filter-group search-group">
      <label class="quick-label" :for="searchInputId">搜尋</label>
      <div class="input-wrap">
        <Search class="search-icon" :size="16" />
        <input
          :id="searchInputId"
          v-model.trim="searchModel"
          class="filter-input"
          type="search"
          :placeholder="placeholder"
          autocomplete="off"
          spellcheck="false"
          @focus="openSuggestions"
          @input="scheduleSearch()"
          @keydown.enter.prevent="handleSubmit"
        />
        <button
          v-if="searchModel"
          type="button"
          class="clear-btn"
          title="清除"
          @click="clearSearch"
        >
          <X :size="15" />
        </button>

        <div v-if="showResults && showDropdown" class="search-dropdown">
          <div v-if="isSearching" class="dropdown-empty">搜尋中</div>
          <div v-else-if="searchError" class="dropdown-empty dropdown-error">{{ searchError }}</div>
          <div v-else-if="!searchResults.length" class="dropdown-empty">
            {{ hasSearchCondition ? '查無符合條件的公司' : '輸入公司名稱開始搜尋' }}
          </div>
          <template v-else>
            <button
              v-for="item in searchResults"
              :key="`${item.market}-${item.stock_code}`"
              type="button"
              class="dropdown-item"
              @click="selectStock(item)"
            >
              <span class="dropdown-name">{{ item.stock_name }}</span>
              <span class="dropdown-meta">{{ industryLabel(item.industry_group) || item.industry_name || '未分類' }}</span>
            </button>
          </template>
        </div>
      </div>
    </div>

    <button v-if="showReset" class="reset-link" type="button" @click="resetFilters">重置</button>
    <button v-if="showRefresh" class="refresh-link" type="button" title="重新整理" @click="$emit('refresh')">
      <RefreshCw :size="16" />
    </button>

    <slot name="actions" />
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Check, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-vue-next'
import { fetchIndustryGroups } from '@/services/financialApi.js'
import { searchStocks } from '@/services/marketApi.js'

const props = defineProps({
  modelValue: { type: String, default: '' },
  market: { type: String, default: 'all' },
  industryGroup: { type: [String, Array], default: '' },
  placeholder: { type: String, default: '公司名稱 / 產業' },
  showResults: { type: Boolean, default: true },
  showReset: { type: Boolean, default: true },
  showRefresh: { type: Boolean, default: false },
  selectFirstOnSubmit: { type: Boolean, default: true },
  resultLimit: { type: Number, default: 30 },
  compact: { type: Boolean, default: false },
  idPrefix: { type: String, default: 'stock-search' },
})

const emit = defineEmits([
  'update:modelValue',
  'update:market',
  'update:industryGroup',
  'submit',
  'select-stock',
  'reset',
  'refresh',
])

const fallbackIndustryOptions = [
  { value: '', label: '全部' },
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

const industryOptions = ref(fallbackIndustryOptions)
const showIndustryMenu = ref(false)
const showDropdown = ref(false)
const searchResults = ref([])
const isSearching = ref(false)
const searchError = ref('')
let searchTimeout = null
let requestSerial = 0

const searchInputId = computed(() => `${props.idPrefix}-input`)
const marketSelectId = computed(() => `${props.idPrefix}-market`)

const searchModel = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
})

const marketModel = computed({
  get: () => props.market || 'all',
  set: value => emit('update:market', value),
})

const industryModel = computed({
  get: () => props.industryGroup || '',
  set: value => emit('update:industryGroup', value),
})

const selectedIndustryValues = computed(() => {
  const value = industryModel.value
  return Array.isArray(value) ? value.filter(Boolean) : value ? [value] : []
})

const selectedIndustryLabel = computed(() => {
  const selected = selectedIndustryValues.value
  if (!selected.length) return '全部'
  if (selected.length === 1) {
    return industryOptions.value.find(group => group.value === selected[0])?.label ?? selected[0]
  }
  return `已選 ${selected.length} 類`
})

const hasSearchCondition = computed(() => {
  return !!searchModel.value.trim() || selectedIndustryValues.value.length > 0 || marketModel.value !== 'all'
})

onMounted(async () => {
  document.addEventListener('click', handleClickOutside)
  await loadIndustryGroups()
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
  window.clearTimeout(searchTimeout)
})

async function loadIndustryGroups() {
  try {
    const result = await fetchIndustryGroups()
    const groups = result.results ?? []
    industryOptions.value = [
      { value: '', label: '全部' },
      ...groups.map(group => ({ value: group.value, label: group.label })),
    ]
  } catch (error) {
    industryOptions.value = fallbackIndustryOptions
  }
}

async function runSearch({ force = false } = {}) {
  if (!props.showResults) return
  if (!hasSearchCondition.value && !force) {
    searchResults.value = []
    showDropdown.value = false
    return
  }

  const serial = ++requestSerial
  isSearching.value = true
  searchError.value = ''
  showDropdown.value = true

  try {
    const results = await searchStocks(searchModel.value.trim(), {
      market: marketModel.value,
      industryGroup: Array.isArray(industryModel.value)
        ? selectedIndustryValues.value[0] || ''
        : industryModel.value,
      limit: props.resultLimit,
    })
    if (serial === requestSerial) searchResults.value = results
  } catch (error) {
    if (serial === requestSerial) {
      searchResults.value = []
      searchError.value = error.message || '股票搜尋失敗'
    }
  } finally {
    if (serial === requestSerial) isSearching.value = false
  }
}

function scheduleSearch(options = {}) {
  window.clearTimeout(searchTimeout)
  if (!props.showResults) return
  searchTimeout = window.setTimeout(() => runSearch(options), 250)
}

function openSuggestions() {
  if (!props.showResults) return
  if (hasSearchCondition.value) {
    runSearch({ force: true })
  } else {
    showDropdown.value = true
  }
}

function clearSearch() {
  searchModel.value = ''
  searchResults.value = []
  showDropdown.value = false
}

function resetFilters() {
  searchModel.value = ''
  marketModel.value = 'all'
  industryModel.value = ''
  searchResults.value = []
  showDropdown.value = false
  showIndustryMenu.value = false
  emit('reset')
}

function selectIndustry(value) {
  if (Array.isArray(industryModel.value)) {
    if (!value) {
      industryModel.value = []
    } else if (selectedIndustryValues.value.includes(value)) {
      industryModel.value = selectedIndustryValues.value.filter(group => group !== value)
    } else {
      industryModel.value = [...selectedIndustryValues.value, value]
    }
  } else {
    industryModel.value = value
    showIndustryMenu.value = false
  }

  if (props.showResults && (searchModel.value.trim() || selectedIndustryValues.value.length > 0 || marketModel.value !== 'all')) {
    scheduleSearch({ force: true })
  } else {
    searchResults.value = []
    showDropdown.value = false
  }
}

function handleSubmit() {
  const firstResult = searchResults.value[0]
  if (props.showResults && props.selectFirstOnSubmit && firstResult) {
    selectStock(firstResult)
    return
  }

  emit('submit', {
    query: searchModel.value.trim(),
    market: marketModel.value,
    industryGroup: industryModel.value,
  })
}

function selectStock(item) {
  searchModel.value = item.stock_name
  showDropdown.value = false
  emit('select-stock', item)
}

function industryLabel(value) {
  if (!value) return ''
  return industryOptions.value.find(group => group.value === value)?.label ?? value
}

function isIndustrySelected(value) {
  if (!value) return selectedIndustryValues.value.length === 0
  return selectedIndustryValues.value.includes(value)
}

function handleClickOutside(event) {
  if (!event.target?.closest?.('.search-bar-container')) {
    showDropdown.value = false
    showIndustryMenu.value = false
  }
}
</script>

<style scoped>
.search-bar-container {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 18px 30px;
  background: #ffffff;
  border-bottom: 1px solid #e1e4e8;
}

.search-bar-container.compact {
  padding: 12px 14px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.quick-label {
  font-size: 13px;
  font-weight: 600;
  color: #4b5563;
  white-space: nowrap;
}

.filter-select,
.filter-input,
.filter-button {
  height: 36px;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  background: #ffffff;
  color: #374151;
  font-size: 14px;
  transition: border-color 0.2s, box-shadow 0.2s, color 0.2s;
}

.filter-select {
  padding: 0 12px;
}

.filter-input {
  width: 100%;
  padding: 0 38px 0 36px;
  outline: none;
}

.filter-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
  appearance: none;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: #215f9a;
  box-shadow: 0 0 0 2px rgba(33, 95, 154, 0.1);
}

.filter-input::placeholder {
  color: #94a3b8;
}

.filter-button {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
}

.filter-button:hover,
.filter-button.active {
  border-color: #215f9a;
  color: #215f9a;
  box-shadow: 0 0 0 2px rgba(33, 95, 154, 0.08);
}

.industry-filter,
.input-wrap {
  position: relative;
}

.search-group {
  flex: 1 1 280px;
  min-width: 240px;
  max-width: 400px;
  margin-left: auto;
}

.input-wrap {
  flex: 1;
  min-width: 0;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 12px;
  color: #94a3b8;
  transform: translateY(-50%);
  pointer-events: none;
}

.clear-btn {
  position: absolute;
  top: 50%;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  transform: translateY(-50%);
}

.clear-btn:hover {
  background: #f1f5f9;
  color: #64748b;
}

.industry-menu,
.search-dropdown {
  position: absolute;
  z-index: 100;
  background: #ffffff;
  border: 1px solid #d1d5da;
  border-radius: 8px;
  box-shadow: 0 12px 24px rgba(15, 23, 42, 0.14);
}

.industry-menu {
  top: calc(100% + 6px);
  right: 0;
  width: 168px;
  padding: 6px;
}

.industry-option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #374151;
  cursor: pointer;
  font-size: 13px;
  text-align: left;
}

.industry-option:hover,
.industry-option.active {
  background: #f0f7ff;
  color: #215f9a;
}

.check-placeholder {
  width: 14px;
  height: 14px;
  flex: 0 0 auto;
}

.search-dropdown {
  top: calc(100% + 6px);
  left: 0;
  width: min(460px, 100vw - 48px);
  max-height: 320px;
  overflow-y: auto;
  padding: 4px;
}

.dropdown-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 8px 10px;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.dropdown-item:hover {
  background: #f0f7ff;
}

.dropdown-name {
  min-width: 0;
  overflow: hidden;
  color: #1d1d1f;
  font-size: 14px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-meta {
  color: #64748b;
  font-size: 12px;
  white-space: nowrap;
}

.dropdown-empty {
  padding: 16px 12px;
  color: #64748b;
  font-size: 13px;
  text-align: center;
}

.dropdown-error {
  color: #dc2626;
}

.reset-link,
.refresh-link {
  border: none;
  background: none;
  color: #0066cc;
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  padding: 0;
}

.refresh-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid #d1d5da;
  border-radius: 50%;
  background: #ffffff;
}

.reset-link:hover {
  text-decoration: underline;
}

@media (max-width: 840px) {
  .search-bar-container {
    padding: 14px;
  }

  .search-bar-container.compact {
    padding: 12px;
  }

  .search-group {
    flex: 1 1 100%;
    margin-left: 0;
  }

  .filter-group {
    flex: 1 1 auto;
  }

  .input-wrap,
  .industry-filter,
  .filter-button,
  .filter-select {
    width: 100%;
  }

  .filter-button {
    justify-content: center;
  }
}
</style>
