<template>
  <div class="event-list-container">
    <!-- Header: Shared SearchBar -->
    <SearchBar 
      show-sort 
      :show-stats-toggle="false" 
      :show-playback-toggle="false" 
      @search="handleSearch" 
      @filter="handleFilter" 
      @sort="handleSort" 
    >
      <template #extra-filters>
        <div class="filter-group">
          <label class="quick-label">事故時間</label>
          <div class="date-range-inputs">
            <input type="date" v-model="extraFilters.startDate" class="filter-input-date" />
            <span>至</span>
            <input type="date" v-model="extraFilters.endDate" class="filter-input-date" />
          </div>
        </div>
        
        <div class="filter-group">
          <label class="quick-label">事故地點</label>
          <select v-model="extraFilters.district" class="filter-select">
            <option value="">全部</option>
            <option v-for="d in uniqueDistricts" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>

        <div class="filter-group">
          <label class="quick-label">人員傷亡</label>
          <select v-model="extraFilters.casualties" class="filter-select">
            <option value="">全部</option>
            <option value="has_casualties">有傷亡</option>
            <option value="death">有死亡</option>
            <option value="injury">有受傷</option>
          </select>
        </div>
        
        <button class="reset-link" @click="resetExtraFilters" style="margin: 0;">重置</button>
      </template>
    </SearchBar>

    <div class="list-stats-info">
      找到 {{ processedData.length }} 筆符合條件的案件
    </div>

    <!-- Main List: Email Layout -->
    <div class="list-content">
      <div v-if="processedData.length === 0" class="empty-list">
        <div class="empty-icon">
          <ClipboardList class="w-16 h-16 opacity-20" />
        </div>
        <p>查無符合條件的案件資料</p>
      </div>

      <div v-else class="mail-list-wrapper">
        <div
          v-for="item in processedData"
          :key="item.id"
          class="list-card"
          :class="{ 'is-selected': selectedId === item.id }"
          @click="selectItem(item)"
        >
          <div class="list-card-container">
            <!-- Left: Checkbox/Initials proxy -->
            <div class="card-left">
              <div class="case-type-circle" :style="{ backgroundColor: getCaseColor(item.case_type) }">
                {{ item.case_type.substring(0, 1) }}
              </div>
            </div>

            <!-- Middle: Content -->
            <div class="card-middle">
              <div class="card-top-row">
                <span class="card-sender">{{ item.district }} - {{ item.name }}</span>
                <span class="card-date">{{ formatDate(item.occurred_at) }}</span>
              </div>
              <div class="card-subject">
                <span class="case-id">[{{ item.id }}]</span>
                {{ item.case_type }} - {{ item.incident_location }}
              </div>
              <div class="card-summary">
                {{ item.summary }}
              </div>
            </div>

            <!-- Right: Status/Value -->
            <div class="card-right">
              <div class="risk-badge" :class="getValueClass(item.value)">
                風險 {{ item.value }}
              </div>
              <div class="casualty-info" v-if="hasCasualties(item)">
                <span class="text-red-500 font-bold" v-if="item.casualties.death">死 {{ item.casualties.death }}</span>
                <span class="text-orange-500" v-if="item.casualties.severe_injury">重傷 {{ item.casualties.severe_injury }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, reactive } from 'vue'
import { ClipboardList } from 'lucide-vue-next'
import SearchBar from './SearchBar.vue'

const allData = ref([])
const searchQuery = ref('')
const selectedId = ref(null)
const sortBy = ref('newest')

const filters = reactive({
  startDate: '',
  endDate: '',
  dutyType: '',
  caseType: '',
  caseNature: '',
  status: '',
  district: ''
})

const extraFilters = reactive({
  startDate: '',
  endDate: '',
  district: '',
  casualties: ''
})

const uniqueDistricts = computed(() => {
  const set = new Set(allData.value.map(i => i.district).filter(Boolean))
  return Array.from(set).sort()
})

const resetExtraFilters = () => {
  extraFilters.startDate = ''
  extraFilters.endDate = ''
  extraFilters.district = ''
  extraFilters.casualties = ''
}

onMounted(async () => {
  try {
    const res = await fetch('/data/location.json')
    const data = await res.json()
    allData.value = data
  } catch (e) {
    console.error('Failed to load events', e)
  }
})

const processedData = computed(() => {
  let result = [...allData.value]

  // Search
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(item => 
      item.id.toLowerCase().includes(q) ||
      item.district.includes(q) ||
      item.case_type.includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.incident_location.toLowerCase().includes(q)
    )
  }

  // Filters
  if (filters.caseType) {
    result = result.filter(item => item.case_type === filters.caseType)
  }
  if (filters.district) {
    result = result.filter(item => item.district === filters.district)
  }
  if (filters.dutyType) {
    result = result.filter(item => item.duty_type === filters.dutyType)
  }
  // ... can add more filters if needed (date range, etc.)
  
  // Extra Filters (Local)
  if (extraFilters.district) {
    result = result.filter(item => item.district === extraFilters.district)
  }
  if (extraFilters.startDate) {
    result = result.filter(item => new Date(item.occurred_at) >= new Date(extraFilters.startDate))
  }
  if (extraFilters.endDate) {
    const end = new Date(extraFilters.endDate)
    end.setHours(23, 59, 59, 999)
    result = result.filter(item => new Date(item.occurred_at) <= end)
  }
  if (extraFilters.casualties) {
    result = result.filter(item => {
      const c = item.casualties || {}
      const death = c.death || 0
      const injury = (c.severe_injury || 0) + (c.minor_injury || 0)
      const total = death + injury
      
      if (extraFilters.casualties === 'has_casualties') return total > 0
      if (extraFilters.casualties === 'death') return death > 0
      if (extraFilters.casualties === 'injury') return injury > 0
      return true
    })
  }

  // Sorting
  result.sort((a, b) => {
    if (sortBy.value === 'newest') {
      return new Date(b.occurred_at) - new Date(a.occurred_at)
    } else if (sortBy.value === 'oldest') {
      return new Date(a.occurred_at) - new Date(b.occurred_at)
    } else if (sortBy.value === 'risk-desc') {
      return b.value - a.value
    } else if (sortBy.value === 'risk-asc') {
      return a.value - b.value
    }
    return 0
  })

  return result
})

const handleSearch = (val) => {
  searchQuery.value = val
}

const handleFilter = (val) => {
  Object.assign(filters, val)
}

const handleSort = (val) => {
  sortBy.value = val
}

const emit = defineEmits(['select'])

const selectItem = (item) => {
  selectedId.value = item.id
  emit('select', item)
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getCaseColor = (type) => {
  const colors = {
    '火災': '#ef4444',
    '化學品': '#f59e0b',
    '救護': '#3b82f6',
    '水災': '#06b6d4',
    '溺水': '#2563eb',
    '車禍': '#64748b'
  }
  return colors[type] || '#94a3b8'
}

const getValueClass = (val) => {
  if (val >= 90) return 'risk-extreme'
  if (val >= 70) return 'risk-high'
  return 'risk-normal'
}

const hasCasualties = (item) => {
  if (!item.casualties) return false
  return item.casualties.death > 0 || item.casualties.severe_injury > 0
}
</script>

<style scoped>
.event-list-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
}

.list-stats-info {
  padding: 12px 30px;
  background-color: #f1f3f5;
  border-bottom: 1px solid #e1e4e8;
  font-size: 14px;
  color: #6c757d;
  border-bottom: 1px solid #e1e4e8;
  font-size: 14px;
  color: #6c757d;
  font-weight: 500;
}

/* Filter styles compatible with SearchBar slot */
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

.filter-select, .filter-input-date {
  padding: 8px 12px;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  background: white;
  font-size: 14px;
  color: #374151;
  transition: all 0.2s;
}

.filter-select:focus, .filter-input-date:focus {
  outline: none;
  border-color: #215f9a;
  box-shadow: 0 0 0 2px rgba(33, 95, 154, 0.1);
}

.date-range-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-range-inputs span {
  font-size: 12px;
  color: #86868b;
}

.reset-link {
  background: none;
  border: none;
  color: #0066cc;
  cursor: pointer;
  font-size: 13px;
  padding: 0;
}
.reset-link:hover { text-decoration: underline; }

/* List Content Styling - Mimicking Email_MailList */
.list-content {
  flex: 1;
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

.list-card.is-selected {
  background-color: #eef7ff;
  border-left: 4px solid #0066cc;
}

.list-card-container {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

/* Card Left: Initials */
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
  font-weight: 700;
  font-size: 18px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

/* Card Middle: Content */
.card-middle {
  flex: 1;
  min-width: 0; /* Important for text truncation */
}

.card-top-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}

.card-sender {
  font-weight: 700;
  font-size: 15px;
  color: #1d1d1f;
}

.card-date {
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
}

.case-id {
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

/* Card Right: Badges */
.card-right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  width: 100px;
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

.casualty-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 12px;
}

.empty-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100px 0;
  color: #86868b;
}

.empty-icon {
  margin-bottom: 20px;
}
</style>
