<template>
  <div class="compare-container">
    <Splitpanes class="default-theme" horizontal style="height: 100vh">
      <!-- Top Pane: 案件對照分析 (Selectors) -->
      <Pane :size="headerSize" min-size="0" class="relative overflow-hidden" style="z-index: 20">
        <button class="header-toggle-btn" @click="toggleHeader" :title="headerSize > 0 ? '收合' : '展開'">
          <ChevronUp v-if="headerSize > 0" class="w-4 h-4" />
          <ChevronDown v-else class="w-4 h-4" />
        </button>
        <div class="compare-header" v-show="headerSize > 0">
          <div class="header-content">
            <!-- AI Search Bar -->
            <!--<div class="ai-search-card">
              <div class="ai-header-group">
                <Zap class="w-5 h-5 text-yellow-500" />
                <div class="ai-text-content">
                  <div class="ai-title">AI 智慧過濾</div>
                  <div class="ai-subtitle">使用自然語言快速篩選資料庫內容</div>
                </div>
              </div>
              
              <div class="ai-input-area">
                <div class="ai-input-wrapper">
                  <input 
                    type="text" 
                    placeholder="例如：幫我搜尋 2024 年至今的災害搶救類別資料..." 
                    class="ai-search-input"
                    readonly
                  />
                </div>
                <div class="ai-actions">
                  <button class="voice-btn" title="語音輸入">
                    <Mic class="w-8 h-8" />
                  </button>
                  <button class="ai-exec-btn">
                    執行搜尋
                  </button>
                </div>
              </div>
            </div>-->
            
            <h3 class="title">案件對照分析</h3>

            <div class="selector-grid">
              <div v-for="i in 3" :key="i" class="selector-item">
                <div class="search-box">
                  <input
                    v-if="!selectedCases[i-1]"
                    readonly
                    type="text"
                    placeholder="點擊選擇案件"
                    @click="openModal(i-1)"
                    class="cursor-pointer font-bold-large"
                  />
                  <div 
                    v-else 
                    class="selected-case-display cursor-pointer" 
                    @click="openModal(i-1)"
                    title="點擊更換案件"
                  >
                    <span class="selected-id-text">{{ selectedCases[i-1].id }}</span>
                    <button class="remove-btn-inner" @click.stop="removeCase(i-1)" title="移除此案件">
                      <X class="w-4 h-4" />
                    </button>
                  </div>

                </div>
                <div v-if="selectedCases[i-1]" class="selected-info">
                  <div class="case-type-tag">{{ selectedCases[i-1].case_type }}</div>
                  <div class="case-district">{{ selectedCases[i-1].district }}</div>
                </div>
                <div v-else class="empty-placeholder">
                  選擇案件進行比較
                </div>
              </div>
            </div>
          </div>
        </div>
      </Pane>

      <!-- Bottom Pane: 基本資訊 (Details) -->
      <Pane :size="100 - headerSize">
        <div class="compare-content-area">
          <button v-if="headerSize === 0" class="expand-header-btn" @click="toggleHeader">
            <ChevronDown class="w-4 h-4" /> 展開案件搜尋條件
          </button>
          <div v-if="comparisonReady" class="compare-body">
            <!-- Section: 基本資訊 -->
            <div class="compare-section">
              <h3 class="section-heading">
                <Info class="section-icon" />
                基本資訊
              </h3>
              <div class="compare-row">
                <div class="row-label">
                  <Hash class="label-icon" /> 案件編號
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item?.id || '-' }}
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">
                  <Calendar class="label-icon" /> 發生時間
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item ? formatDate(item.occurred_at) : '-' }}
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">
                  <MapPin class="label-icon" /> 地區
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item ? `${item.name}${item.district}` : '-' }}
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">
                  <ClipboardList class="label-icon" /> 地點描述
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item?.incident_location || '-' }}
                </div>
              </div>
            </div>

            <!-- Section: 案件性質 -->
            <div class="compare-section">
              <h3 class="section-heading">
                <ShieldAlert class="section-icon" />
                案件性質
              </h3>
              <div class="compare-row">
                <div class="row-label">
                   <Activity class="label-icon" /> 案件類型
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value highlight">
                  {{ item?.case_type || '-' }}
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">
                  <ShieldAlert class="label-icon" /> 勤務類型
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item?.duty_type || '-' }}
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">
                  <Activity class="label-icon" /> 風險數值
                </div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                   <div v-if="item">
                     <span :class="getValueClass(item.value)">{{ item.value }}</span>
                     <div v-if="idx > 0 && selectedCases[0]" class="diff-wrapper">
                       <span :class="getDiffClass(item.value, selectedCases[0].value, 'lower-is-better')">
                         {{ getDiffText(item.value, selectedCases[0].value) }}
                       </span>
                       <div class="diff-bar-track">
                         <div 
                           class="diff-bar-fill"
                           :class="getDiffClass(item.value, selectedCases[0].value, 'lower-is-better')" 
                           :style="{ width: getDiffBarWidth(item.value, selectedCases[0].value, 100) }"
                         ></div>
                       </div>
                     </div>
                   </div>
                   <span v-else>-</span>
                </div>
              </div>
            </div>

            <!-- Section: 傷亡統計 -->
            <div class="compare-section">
              <h3 class="section-heading">
                <Users class="section-icon" />
                傷亡統計
              </h3>
              <div class="compare-row">
                <div class="row-label">死亡</div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value" :class="{ 'warning': item?.casualties?.death > 0 }">
                  {{ item?.casualties?.death ?? '-' }}
                  <div v-if="idx > 0 && item && selectedCases[0]" class="diff-wrapper">
                    <span :class="getDiffClass(item.casualties?.death || 0, selectedCases[0].casualties?.death || 0, 'lower-is-better')">
                      {{ getDiffText(item.casualties?.death || 0, selectedCases[0].casualties?.death || 0) }}
                    </span>
                    <div class="diff-bar-track">
                      <div 
                        class="diff-bar-fill"
                        :class="getDiffClass(item.casualties?.death || 0, selectedCases[0].casualties?.death || 0, 'lower-is-better')" 
                        :style="{ width: getDiffBarWidth(item.casualties?.death || 0, selectedCases[0].casualties?.death || 0, 1) }"
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">重傷</div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value" :class="{ 'warning': item?.casualties?.severe_injury > 0 }">
                  {{ item?.casualties?.severe_injury ?? '-' }}
                  <div v-if="idx > 0 && item && selectedCases[0]" class="diff-wrapper">
                     <span :class="getDiffClass(item.casualties?.severe_injury || 0, selectedCases[0].casualties?.severe_injury || 0, 'lower-is-better')">
                      {{ getDiffText(item.casualties?.severe_injury || 0, selectedCases[0].casualties?.severe_injury || 0) }}
                     </span>
                     <div class="diff-bar-track">
                       <div 
                         class="diff-bar-fill"
                         :class="getDiffClass(item.casualties?.severe_injury || 0, selectedCases[0].casualties?.severe_injury || 0, 'lower-is-better')" 
                         :style="{ width: getDiffBarWidth(item.casualties?.severe_injury || 0, selectedCases[0].casualties?.severe_injury || 0, 1) }"
                       ></div>
                     </div>
                  </div>
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">輕傷</div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item?.casualties?.minor_injury ?? '-' }}
                  <div v-if="idx > 0 && item && selectedCases[0]" class="diff-wrapper">
                     <span :class="getDiffClass(item.casualties?.minor_injury || 0, selectedCases[0].casualties?.minor_injury || 0, 'lower-is-better')">
                      {{ getDiffText(item.casualties?.minor_injury || 0, selectedCases[0].casualties?.minor_injury || 0) }}
                     </span>
                     <div class="diff-bar-track">
                       <div 
                         class="diff-bar-fill"
                         :class="getDiffClass(item.casualties?.minor_injury || 0, selectedCases[0].casualties?.minor_injury || 0, 'lower-is-better')" 
                         :style="{ width: getDiffBarWidth(item.casualties?.minor_injury || 0, selectedCases[0].casualties?.minor_injury || 0, 1) }"
                       ></div>
                     </div>
                  </div>
                </div>
              </div>
              <div class="compare-row">
                <div class="row-label">失聯</div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value">
                  {{ item?.casualties?.missing ?? '-' }}
                  <div v-if="idx > 0 && item && selectedCases[0]" class="diff-wrapper">
                     <span :class="getDiffClass(item.casualties?.missing || 0, selectedCases[0].casualties?.missing || 0, 'lower-is-better')">
                      {{ getDiffText(item.casualties?.missing || 0, selectedCases[0].casualties?.missing || 0) }}
                     </span>
                     <div class="diff-bar-track">
                       <div 
                         class="diff-bar-fill"
                         :class="getDiffClass(item.casualties?.missing || 0, selectedCases[0].casualties?.missing || 0, 'lower-is-better')" 
                         :style="{ width: getDiffBarWidth(item.casualties?.missing || 0, selectedCases[0].casualties?.missing || 0, 1) }"
                       ></div>
                     </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Section: 內容摘要 -->
            <div class="compare-section">
              <h3 class="section-heading">
                <FileText class="section-icon" />
                內容摘要
              </h3>
              <div class="compare-row align-top">
                <div class="row-label">摘要</div>
                <div v-for="(item, idx) in selectedCases" :key="idx" class="row-value summary-text">
                  {{ item?.summary || '-' }}
                </div>
              </div>
            </div>
            <div class="compare-section">
              <h3 class="section-heading">
                <Lightbulb class="section-icon text-yellow-500" />
                AI 綜合分析
              </h3>
              
              <div class="compare-row align-top" v-if="aiAnalysis.commonality">
                <div class="row-label">案件共通性</div>
                <div class="row-value ai-text col-span-3" style="grid-column: span 3;">
                  <p>{{ aiAnalysis.commonality }}</p>
                </div>
              </div>

              <div class="compare-row align-top mt-6" v-if="aiAnalysis.suggestion">
                <div class="row-label">智能建議</div>
                <div class="row-value ai-text col-span-3" style="grid-column: span 3;">
                  <p>{{ aiAnalysis.suggestion }}</p>
                  <div class="text-xs text-gray-400 mt-2">
                    * 此內容由 AI 模型根據比較案件自動生成，僅供參考。
                  </div>
                </div>
              </div>
            </div>

          </div>

          <!-- Empty State -->
          <div v-else class="empty-state">
            <div class="empty-illustration">
              <LayoutList class="w-16 h-16 opacity-20" />
            </div>
            <p class="empty-message-text">請在上方選擇至少兩個案件進行詳細資訊對照</p>
          </div>
        </div>
      </Pane>
    </Splitpanes>

    <!-- Selection Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>選擇案件</h3>
          <button class="close-btn" @click="closeModal">
            <X class="w-6 h-6" />
          </button>
        </div>
        <div class="modal-body">
          <EventList @select="handleCaseSelect" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { 
  LayoutList, 
  ChevronUp, 
  ChevronDown, 
  Info, 
  ShieldAlert, 
  Users, 
  FileText, 
  Calendar, 
  MapPin, 
  ClipboardList, 
  Activity,
  Hash,
  X,
  Lightbulb,
  Zap,
  Mic
} from 'lucide-vue-next'
import EventList from './EventList.vue'
import { Splitpanes, Pane } from 'splitpanes'
import 'splitpanes/dist/splitpanes.css'

const allData = ref([])
const searchQueries = ref(['', '', ''])
const searchResults = ref([[], [], []])
const selectedCases = ref([null, null, null])
const activeInput = ref(-1)
const headerSize = ref(25)
const aiAnalysis = ref({ commonality: '', suggestion: '' })

// Modal State
const showModal = ref(false)
const currentSlot = ref(0)

const openModal = (idx) => {
  currentSlot.value = idx
  showModal.value = true
}

const closeModal = () => {
  showModal.value = false
}

const handleCaseSelect = (item) => {
  selectedCases.value[currentSlot.value] = item
  showModal.value = false
  generateAIAnalysis()
}

const generateAIAnalysis = () => {
  const commonalities = [
    "數據顯示所選案件皆發生於低溫乾燥的冬季時段，且現場均發現老舊電氣設備使用痕跡。"
  ]
  
  const suggestions = [
    "建議加強轄區內高風險住戶的用電安全宣導，並針對老舊公寓進行重點巡查，防範電氣火災。",
    "建議指揮官應即時監控氣象數據，並善用天然屏障阻隔火勢，同時規劃上風處的撤退動線。"
  ]

  // Randomly select one pair (assuming they correspond by index for logic, or random mix)
  // Let's keep them paired for coherence
  const index = Math.floor(Math.random() * commonalities.length)
  
  aiAnalysis.value = {
    commonality: commonalities[index],
    suggestion: suggestions[index]
  }
}

const toggleHeader = () => {
  headerSize.value = headerSize.value > 0 ? 0 : 45
}

const comparisonReady = computed(() => {
  return selectedCases.value.filter(c => c !== null).length >= 1
})

onMounted(async () => {
  try {
    const res = await fetch('/data/location.json')
    allData.value = await res.json()
    
    // 預設選中指定的案件
    const defaultIds = ['EVT-2026-0156', 'EVT-2026-0045', 'EVT-2026-0252']
    defaultIds.forEach((id, idx) => {
      const found = allData.value.find(item => item.id === id)
      if (found) {
        selectedCases.value[idx] = found
      }
    })
    
    // Initial generation
    generateAIAnalysis()
  } catch (e) {
    console.error('Failed to load data', e)
  }

  window.addEventListener('scroll', handleScroll)
})

const handleScroll = () => {
  isSticky.value = window.scrollY > 100
}

const handleSearch = (idx) => {
  // Deprecated in favor of Modal
}

const selectCase = (idx, item) => {
  selectedCases.value[idx] = item
  searchQueries.value[idx] = ''
  searchResults.value[idx] = []
  activeInput.value = -1
}

const removeCase = (idx) => {
  selectedCases.value[idx] = null
  if (selectedCases.value.filter(c => c).length > 0) {
    generateAIAnalysis()
  } else {
    aiAnalysis.value = { commonality: '', suggestion: '' }
  }
}

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const getValueClass = (val) => {
  if (val >= 90) return 'text-red-500 font-bold'
  if (val >= 70) return 'text-orange-500 font-bold'
  return 'text-blue-500'
}

const getDiffText = (current, base) => {
  const diff = current - base
  if (diff === 0) return '-'
  const sign = diff > 0 ? '+' : ''
  // Calculate percentage just for reference or stick to absolute?
  // User image showed +XX%. But for small counts (0 vs 1), % is weird.
  // Risk is 0-100, so absolute diff is fine. Casualties absolute diff is better.
  // Let's stick to absolute diff for now as per "green text" request, usually implies diff.
  return `${sign}${diff}`
}

const getDiffClass = (current, base, type = 'higher-is-better') => {
  const diff = current - base
  if (diff === 0) return 'diff-neutral'
  
  if (type === 'lower-is-better') {
    return diff < 0 ? 'diff-better' : 'diff-worse'
  }
  return diff > 0 ? 'diff-better' : 'diff-worse'
}

const getDiffBarWidth = (current, base, scale) => {
  const diff = Math.abs(current - base)
  // Simple linear scale capped at 100%
  // For Risk (0-100), scale 100 is good.
  // For Casualties, counts are small (e.g., 0 vs 2), so scale should be smaller (e.g. 5 or 10) to make bar visible.
  // Let's passed scale param.
  const percentage = Math.min((diff / scale) * 100, 100)
  return `${percentage}%`
}

// Close dropdown when clicking outside
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      activeInput.value = -1
    }
  })
}
</script>

<style scoped>
.compare-container {
  height: 100%;
  background-color: #ffffff;
  color: #1d1d1f;
  overflow: hidden;
}

.compare-header {
  background: #f5f5f7;
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  padding: 30px 0;
  height: 100%;
  /* overflow-y: auto; 移除此項以防止下拉選單被遮擋 */
}

.header-content {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 40px;
}

.title {
  font-size: 32px;
  letter-spacing: -0.015em;
  font-weight: 700;
  margin-bottom: 24px;
  text-align: center;
  color: #1d1d1f;
}

.selector-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 30px;
}

.compare-content-area {
  height: 100%;
  overflow-y: auto;
  background: white;
}

.compare-body {
  max-width: 1080px;
  margin: 40px auto;
  padding: 0 40px;
}

/* Ensure the bottom pane still scrolls if it needs to */
:deep(.splitpanes__pane:last-child) {
  overflow-y: auto !important;
}

:deep(.splitpanes__splitter) {
  background-color: #e1e4e8;
  height: 6px;
  border-top: 1px solid #d1d5da;
  border-bottom: 1px solid #d1d5da;
}

:deep(.splitpanes__splitter:hover) {
  background-color: #d1d5da;
}

.header-toggle-btn {
  position: absolute;
  bottom: -12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  background: white;
  border: 1px solid #d1d5da;
  width: 40px;
  height: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #86868b;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  transition: all 0.2s;
}

.header-toggle-btn:hover {
  background: #f5f5f7;
  color: #1d1d1f;
  transform: translateX(-50%) scale(1.1);
}

.expand-header-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px auto 0;
  padding: 8px 16px;
  background: #f5f5f7;
  border: 1px solid #d2d2d7;
  border-radius: 20px;
  font-size: 14px;
  color: #0066cc;
  cursor: pointer;
  transition: all 0.2s;
}

.expand-header-btn:hover {
  background: #eef1f5;
  text-decoration: underline;
}

.selector-item {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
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
  font-size: 26px; /* Very Large */
  font-weight: 900; /* Very Bold */
  transition: all 0.2s;
  text-align: center;
  height: 60px; /* Increased height */
}

.search-box input:focus {
  outline: none;
  background: #ffffff;
  border-color: #0066cc;
  box-shadow: 0 0 0 4px rgba(0, 102, 204, 0.1);
}

.results-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0,0,0,0.2);
  margin-top: 12px;
  max-height: 400px;
  overflow-y: auto;
  z-index: 9999; /* 確保在最上層 */
  border: 1px solid rgba(0,0,0,0.1);
}

.result-item {
  padding: 14px 20px;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  border-bottom: 1px solid #f5f5f7;
  text-align: left;
}

.result-item:hover {
  background-color: #0066cc;
}

.result-item:hover .item-id,
.result-item:hover .item-info {
  color: white;
}

.item-id {
  font-weight: 600;
  color: #1d1d1f;
  font-size: 14px;
}

.item-info {
  font-size: 12px;
  color: #86868b;
  margin-top: 2px;
}

.selected-case-display {
  width: 100%;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #0066cc;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 0 0 4px rgba(0, 102, 204, 0.1);
  transition: all 0.2s;
}

.selected-case-display:hover {
  background: #f0f7ff;
  border-color: #005bb7;
}

.selected-id-text {
  font-size: 14px;
  font-weight: 600;
  color: #0066cc;
}

.remove-btn-inner {
  background: #f5f5f7;
  border: none;
  color: #86868b;
  cursor: pointer;
  padding: 4px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.remove-btn-inner:hover {
  background: #d70015;
  color: white;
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
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #86868b;
  font-size: 26px; /* Very Large */
  font-weight: 900; /* Very Bold */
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
  font-weight: 900; /* Very Bold */
  border-bottom: 3px solid #215f9a; /* Thicker underline */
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
  color: #215f9a;
}

.compare-row {
  display: grid;
  grid-template-columns: 200px repeat(3, 1fr);
  gap: 20px;
  padding: 12px 0; /* Tight spacing */
  border-bottom: 1px solid #e5e7eb;
  align-items: center; /* Center align for tightness */
}

.row-label {
  font-weight: 800; /* Very Bold */
  color: #1d1d1f;
  font-size: 22px; /* Very Big */
  display: flex;
  align-items: center;
  gap: 12px;
}

.label-icon {
  width: 24px;
  height: 24px;
  color: #6b7280;
  stroke-width: 3px; /* Bolder icons */
}

.row-value {
  font-size: 22px; /* Very Big */
  line-height: 1.2; /* Tight line height */
  font-weight: 700; /* Bold */
  letter-spacing: -0.01em;
  color: #111827;
}

.ai-search-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 24px 32px;
  margin-bottom: 30px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); /* Soft shadow */
  border: 1px solid rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ai-header-group {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.ai-text-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ai-title {
  font-size: 22px; /* Similar to image */
  font-weight: 800;
  color: #1d1d1f;
  line-height: 1.2;
}

.ai-subtitle {
  font-size: 22px;
  color: #86868b;
  font-weight: 500;
}

.ai-input-area {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.ai-input-wrapper {
  flex: 1;
}

.ai-search-input {
  width: 100%;
  border: none;
  background: transparent;
  font-size: 18px;
  color: #1d1d1f;
  font-weight: 500;
  padding: 8px 0;
}

.ai-search-input::placeholder {
  color: #d1d1d6; /* Very light placeholder */
}

.ai-search-input:focus {
  outline: none;
}

.ai-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.voice-btn {
  background: none;
  border: 2px solid #e5dedecb;
  color: #6e6e73;
  cursor: pointer;
  transition: all 0.2s;
  padding: 8px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.voice-btn:hover {
  background: #f5f5f7;
  color: #1d1d1f;
}

.voice-btn svg {
  stroke-width: 1;
  width: 35px; /* Super large */
  height: 35px;
}

.ai-exec-btn {
  background: #ffffff;
  border: 1px solid #d2d2d7;
  border-radius: 20px; /* Pillow shape */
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



.row-value.highlight {
  font-weight: 700;
  color: #215f9a;
}

.row-value.summary-text {
  font-size: 18px;
  line-height: 1.5;
  color: #1f2937;
  font-weight: 600;
}

.warning {
  color: #dc2626 !important;
  font-weight: 800;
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
}

.empty-message-text {
  font-size: 32px; /* Very Large */
  font-weight: 900; /* Very Bold */
  color: #1d1d1f;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .header-content, .compare-body {
    padding: 0 20px;
  }
  .selector-grid {
    gap: 20px;
  }
  .compare-row {
    grid-template-columns: 100px repeat(3, 1fr);
    gap: 15px;
    font-size: 14px;
  }
  .row-label .row-value {
    font-size: 14px;
  }
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9999;
  padding-left: 20rem; /* Shift center to the right to clear sidebar */
  padding-top: 5rem;
  /* backdrop-filter: blur(4px); 移除此項以防止螢幕閃爍問題 */
}

.modal-content {
  background: white;
  width: 90%;
  height: 90%;
  max-width: 1200px;
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.3);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.modal-header {
  padding: 20px;
  border-bottom: 1px solid #e1e4e8;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h3 {
  font-size: 20px;
  font-weight: 700;
  color: #1d1d1f;
}

.close-btn {
  background: none;
  border: none;
  cursor: pointer;
  color: #86868b;
  padding: 4px;
  border-radius: 50%;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f5f5f7;
  color: #1d1d1f;
}

.modal-body {
  flex: 1;
  overflow: hidden;
  background: #f8f9fa;
}

.cursor-pointer {
  cursor: pointer;
}
.cursor-pointer {
  cursor: pointer;
}

.ai-text {
  font-size: 18px;
  line-height: 1.5;
  color: #1f2937;
  background: #f0fdf4;
  padding: 20px;
  border-radius: 12px;
  border-left: 6px solid #10b981;
  font-weight: 600;
}

.text-yellow-500 {
  color: #f59e0b;
}

.col-span-3 {
  grid-column: span 3;
}

.diff-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 13px;
  height: 20px;
}

.diff-bar-track {
  width: 120px;
  height: 8px;
  background: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
}

.diff-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.3s ease;
}

.diff-bar-fill.diff-better {
  background-color: #10b981;
}

.diff-bar-fill.diff-worse {
  background-color: #ef4444;
}

.diff-bar-fill.diff-neutral {
  background-color: transparent;
}

.diff-better {
  color: #10b981; /* Green */
  font-weight: 700;
}

.diff-worse {
  color: #ef4444; /* Red */
  font-weight: 700;
}

.diff-neutral {
  color: #9ca3af;
}
</style>
