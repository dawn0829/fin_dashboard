<template>
  <div class="search-bar-container" :class="{ 'no-border': noBorder }">
    <div class="search-main">
      <!-- 搜尋輸入框 -->
      <div class="search-input-wrapper">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜尋案件編號、地點、類型..."
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <button @click="handleSearch" class="search-button">
          <Search class="w-5 h-5" />
          搜尋
        </button>
      </div>
 
      <!-- 快速篩選按鈕列 -->
      <div class="quick-filters">
        <div class="filter-group">
          <label class="quick-label">勤務類型</label>
          <select v-model="filters.dutyType" class="quick-select" @change="applyFilters">
            <option value="">全部勤務</option>
            <option value="危害物質處理">危害物質處理</option>
            <option value="到院前處置">到院前處置</option>
            <option value="救助（受困）">救助（受困）</option>
            <option value="火災搶救">火災搶救</option>
          </select>
        </div>

        <!-- 排序功能 (清單頁面專用) -->
        <div v-if="showSort" class="filter-group">
          <label class="quick-label">排序方式</label>
          <select v-model="sortBy" class="quick-select" @change="handleSort">
            <option value="newest">發生時間 (新->舊)</option>
            <option value="oldest">發生時間 (舊->新)</option>
            <option value="risk-desc">風險數值 (高->低)</option>
            <option value="risk-asc">風險數值 (低->高)</option>
          </select>
        </div>

        <slot name="extra-filters"></slot>
      </div>

      <!-- 總體統計開關 -->
      <button 
        v-if="showStatsToggle"
        @click="toggleStats" 
        class="view-toggle-btn"
        :class="{ 'active': showStats, 'ml-auto': !showSort }"
      >
        <Activity class="w-5 h-5" />
        總體統計: {{ showStats ? '開啟' : '關閉' }}
      </button>

      <!-- 播放模式開關 -->
      <button 
        v-if="showPlaybackToggle"
        @click="togglePlaybackMode" 
        class="playback-toggle-btn"
        :class="{ 'active': playbackMode }"
      >
        <PlayCircle class="w-5 h-5" />
        播放模式: {{ playbackMode ? '開啟' : '關閉' }}
      </button>
    </div>

    <!-- 進階搜尋面板 -->
    <transition name="slide-down">
      <div v-if="showAdvancedSearch" class="advanced-search-panel">
        <div class="filter-grid">
          <!-- 時間範圍 -->
          <div class="filter-item">
            <label class="filter-label">時間範圍</label>
            <div class="date-range">
              <input
                v-model="filters.startDate"
                type="date"
                class="filter-input"
              />
              <span class="date-separator">至</span>
              <input
                v-model="filters.endDate"
                type="date"
                class="filter-input"
              />
            </div>
          </div>

          <!-- 案件類型 -->
          <div class="filter-item">
            <label class="filter-label">案件類型</label>
            <select v-model="filters.caseType" class="filter-select">
              <option value="">全部</option>
              <option value="火災">火災</option>
              <option value="救護">救護</option>
              <option value="救助">救助</option>
              <option value="其他">其他</option>
            </select>
          </div>

          <!-- 案件性質 -->
          <div class="filter-item">
            <label class="filter-label">案件性質</label>
            <select v-model="filters.caseNature" class="filter-select">
              <option value="">全部</option>
              <option value="一般">一般</option>
              <option value="重大">重大</option>
              <option value="緊急">緊急</option>
            </select>
          </div>

          <!-- 案件狀態 -->
          <div class="filter-item">
            <label class="filter-label">案件狀態</label>
            <select v-model="filters.status" class="filter-select">
              <option value="">全部</option>
              <option value="處理中">處理中</option>
              <option value="已結案">已結案</option>
              <option value="待處理">待處理</option>
            </select>
          </div>

          <!-- 地區 -->
          <div class="filter-item">
            <label class="filter-label">地區</label>
            <select v-model="filters.district" class="filter-select">
              <option value="">全部</option>
              <option value="台北市">台北市</option>
              <option value="新北市">新北市</option>
              <option value="桃園市">桃園市</option>
              <option value="台中市">台中市</option>
              <option value="台南市">台南市</option>
              <option value="高雄市">高雄市</option>
            </select>
          </div>
        </div>

        <!-- 操作按鈕 -->
        <div class="filter-actions">
          <button @click="resetFilters" class="btn-reset">
            <RotateCcw class="w-4 h-4" />
            重置
          </button>
          <button @click="applyFilters" class="btn-apply">
            <Check class="w-4 h-4" />
            套用篩選
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { Search, Filter, ChevronDown, RotateCcw, Check, Map, BarChart3, X, PlayCircle, Activity } from 'lucide-vue-next'

const props = defineProps({
  showSort: {
    type: Boolean,
    default: false
  },
  showStatsToggle: {
    type: Boolean,
    default: true
  },
  showPlaybackToggle: {
    type: Boolean,
    default: true
  },
  noBorder: {
    type: Boolean,
    default: false
  }
})

const searchQuery = ref('')
const sortBy = ref('newest')
const showAdvancedSearch = ref(false)
const showStats = ref(true)
const playbackMode = ref(false)

const filters = reactive({
  startDate: '',
  endDate: '',
  dutyType: '',
  caseType: '',
  caseNature: '',
  status: '',
  district: ''
})

const emit = defineEmits(['search', 'filter', 'sort', 'toggle-playback', 'toggle-stats'])

const handleSearch = () => {
  emit('search', searchQuery.value)
}

const handleSort = () => {
  emit('sort', sortBy.value)
}

const toggleStats = () => {
  showStats.value = !showStats.value
  emit('toggle-stats', showStats.value)
}

const togglePlaybackMode = () => {
  playbackMode.value = !playbackMode.value
  emit('toggle-playback', playbackMode.value)
}

const toggleAdvancedSearch = () => {
  showAdvancedSearch.value = !showAdvancedSearch.value
}

const resetFilters = () => {
  filters.startDate = ''
  filters.endDate = ''
  filters.dutyType = ''
  filters.caseType = ''
  filters.caseNature = ''
  filters.status = ''
  filters.district = ''
  emit('filter', { ...filters })
}

const applyFilters = () => {
  emit('filter', { ...filters })
}
</script>

<style scoped>
.search-bar-container {
  background: white;
  border-bottom: 1px solid #e1e4e8;
}
.search-bar-container.no-border {
  border-bottom: none;
}

.search-main {
  display: flex;
  flex-wrap: wrap; /* Allow wrapping */
  gap: 12px;
  padding: 16px 20px;
  align-items: center;
}

/* ... existing styles ... */

.quick-filters {
  display: flex;
  flex-wrap: wrap; /* Allow wrapping */
  gap: 16px;
  align-items: center;
}

.search-input-wrapper {
  /* flex: 1; */
  display: flex;
  gap: 8px;
}

.search-input {
  /* flex: 1; */
  padding: 10px 16px;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.2s;
}

.search-input:focus {
  outline: none;
  border-color: #215f9a;
  box-shadow: 0 0 0 3px rgba(33, 95, 154, 0.1);
}

.search-button {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: #215f9a;
  color: white;
  border: none;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s;
}

.search-button:hover {
  background: #0f4a66;
}

.advanced-search-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: white;
  color: #5f6368;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.advanced-search-toggle:hover {
  background: #f8f9fa;
  border-color: #215f9a;
  color: #215f9a;
}

.view-toggle-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: auto; /* 將按鈕推向最右側 */
}

.view-toggle-btn.active {
  background: #215f9a;
  color: white;
  border-color: #215f9a;
}

.view-toggle-btn:hover {
  border-color: #215f9a;
}

.playback-toggle-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.playback-toggle-btn.active {
  background: #215f9a;
  color: white;
  border-color: #215f9a;
}

.playback-toggle-btn:hover {
  border-color: #215f9a;
  opacity: 0.9;
}

.quick-filters {
  display: flex;
  gap: 16px;
  align-items: center;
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

.quick-select {
  padding: 8px 12px;
  border: 1px solid #d1d5da;
  border-radius: 6px;
  font-size: 14px;
  background: white;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 130px;
}

.quick-select:hover {
  border-color: #215f9a;
}

.quick-select:focus {
  outline: none;
  border-color: #215f9a;
  box-shadow: 0 0 0 2px rgba(33, 95, 154, 0.1);
}

.advanced-search-panel {
  padding: 20px;
  background: #f8f9fa;
  border-top: 1px solid #e1e4e8;
}

.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.filter-label {
  font-size: 13px;
  font-weight: 500;
  color: #5f6368;
}

.filter-input,
.filter-select {
  padding: 8px 12px;
  border: 1px solid #d1d5da;
  border-radius: 4px;
  font-size: 14px;
  background: white;
  transition: border-color 0.2s;
}

.filter-input:focus,
.filter-select:focus {
  outline: none;
  border-color: #215f9a;
}

.date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-separator {
  color: #5f6368;
  font-size: 14px;
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid #e1e4e8;
}

.btn-reset,
.btn-apply {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-reset {
  background: white;
  color: #5f6368;
  border: 1px solid #d1d5da;
}

.btn-reset:hover {
  background: #f8f9fa;
}

.btn-apply {
  background: #215f9a;
  color: white;
}

.btn-apply:hover {
  background: #0f4a66;
}

/* 動畫效果 */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.3s ease;
  max-height: 500px;
  overflow: hidden;
}

.slide-down-enter-from,
.slide-down-leave-to {
  max-height: 0;
  opacity: 0;
}

/* Modal 樣式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-content {
  background: white;
  width: 90%;
  max-width: 1000px;
  height: 80vh;
  border-radius: 16px;
  position: relative;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  padding: 20px;
}

.modal-close {
  position: absolute;
  top: 15px;
  right: 15px;
  background: none;
  border: none;
  cursor: pointer;
  color: #6b7280;
  z-index: 10;
  transition: color 0.2s;
}

.modal-close:hover {
  color: #111827;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
