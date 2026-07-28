<template>
  <div class="case-details-wrapper">
    <!-- 隱藏的匯入檔案選擇器 -->
    <input
      ref="fileInputRef"
      type="file"
      accept=".json,.geojson"
      style="display:none"
      @change="onFileSelected"
    />
    <div class="case-details" :class="{ 'is-collapsed': collapsed }">
      <div v-show="!collapsed" class="case-details-inner">

        <!-- ── 卡片可滾動區 ───────────────────────────────── -->
        <div class="cards-area relative">

          <!-- 空白狀態提示 -->
          <div v-if="!store.fixedHulls || store.fixedHulls.length === 0" class="absolute inset-0 flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
            <p class="text-gray-400 text-sm font-semibold tracking-wider">執行模擬後，這裡將顯示搜救建議...</p>
          </div>

          <!-- Card 2：搜救範圍 -->
          <div v-else class="info-card">
            <div class="card-header">
              <span class="card-title-dot" style="background: linear-gradient(135deg,#48bb78,#276749); box-shadow: 0 0 6px rgba(72,187,120,0.6);"></span>
              <h2 class="card-title">搜救範圍</h2>
            </div>
            <div class="card-body">
              <div class="range-list">

                <!-- 動態生成的搜救範圍 -->
                <div class="vertex-list" v-for="(hull, index) in store.fixedHulls" :key="index">
                  <div class="vertex-list-header dark-blue-shadow">
                    <div class="hull-toggle" @click="toggleHull(index)">
                      <Eye v-if="hull.visible" class="visibility-icon" :style="{ color: hull.color }" />
                      <EyeOff v-else class="visibility-icon text-muted" />
                      <span :style="{ color: hull.color }">{{ hull.desc }}</span>
                    </div>
                  </div>

                  <!-- 檢視模式：純文字 -->
                  <template v-if="!isEditing">
                    <div class="vertex-item" v-show="hull.visible" v-for="(vertex, vIndex) in hull.vertices" :key="vIndex">
                      <span class="vertex-label" :style="{ color: hull.color, borderColor: hull.color }">{{ vertex.label }}</span>
                      <span class="vertex-coord">{{ vertex.coordStr }}</span>
                    </div>
                  </template>

                  <!-- 編輯模式：lat/lon input + 地圖選點 -->
                  <template v-else>
                    <div class="vertex-item vertex-edit-row" v-for="(vertex, vIndex) in hull.vertices" :key="vIndex">
                      <span class="vertex-label" :style="{ color: hull.color, borderColor: hull.color }">{{ vertex.label }}</span>
                      <div class="vertex-inputs">
                        <input
                          type="number" step="0.00001"
                          class="vertex-input"
                          :value="Number(vertex.lat).toFixed(5)"
                          placeholder="緯度"
                          @change="(e) => onVertexInputChange(index, vIndex, 'lat', e.target.value, hull.vertices[vIndex])"
                        />
                        <input
                          type="number" step="0.00001"
                          class="vertex-input"
                          :value="Number(vertex.lon).toFixed(5)"
                          placeholder="經度"
                          @change="(e) => onVertexInputChange(index, vIndex, 'lon', e.target.value, hull.vertices[vIndex])"
                        />
                        <button
                          class="vertex-pick-btn"
                          :class="{ picking: pickingTarget?.hull === index && pickingTarget?.vertex === vIndex }"
                          @click="onPickFromMap(index, vIndex)"
                          title="地圖選點"
                        >📍</button>
                      </div>
                    </div>
                  </template>
                </div>

              </div>
            </div>
          </div>

        </div>
            <!-- 底部功能列（Responsive） -->
        <div class="action-bar-container">
          <div class="action-bar desktop-actions">
            <!-- Teleport 到機器人上方 -->
            <Teleport to=".robot-image-container" v-if="isMounted">
              <Transition name="robot-btn-pop">
                <button
                  v-if="isEditing"
                  class="finish-edit-float-btn"
                  @click.stop="toggleEditMode"
                >
                  ✅ 完成編輯
                </button>
              </Transition>
            </Teleport>

            <button
              v-show="!isEditing"
              class="action-btn hide-on-mobile"
              :disabled="!store.fixedHulls || store.fixedHulls.length === 0"
              @click="toggleEditMode"
            >
              <span class="btn-label">編輯座標</span>
            </button>
            <button
              class="action-btn"
              :disabled="!store.fixedHulls || store.fixedHulls.length === 0"
              @click="exportGeoJSON"
            >
              <span class="btn-label">匯出 GeoJSON</span>
            </button>
            <button
              class="action-btn hide-on-xs"
              :disabled="!store.currentCaseId || !store.fixedHulls || store.fixedHulls.length === 0 || isExporting"
              @click="doExportReport"
            >
              <span class="btn-label">{{ isExporting ? '產生中...' : '匯出報表' }}</span>
            </button>
            <button
              class="action-btn hide-on-mobile"
              :disabled="!store.currentTaskId"
              @click="fileInputRef.click()"
            >
              <span class="btn-label">匯入 GeoJSON</span>
            </button>
            <button
              class="action-btn hide-on-mobile"
              @click="importPlan"
            >
              <span class="btn-label">帶入預劃</span>
            </button>
            
            <!-- 寬度縮減時顯示的更多 Dropdown -->
            <div class="more-action-dropdown show-on-mobile">
              <button class="action-btn icon-only-btn" @click.stop="showMoreMenu = !showMoreMenu">
                <MoreVertical :size="16" />
              </button>
              
              <div v-show="showMoreMenu" class="mobile-more-menu">
                <div v-show="!isEditing" class="more-menu-item" @click="handleAction('edit'); showMoreMenu = false">
                  編輯座標
                </div>
                <div class="more-menu-item show-on-xs-menu" @click="handleAction('export_report'); showMoreMenu = false">
                  {{ isExporting ? '產生中...' : '匯出報表' }}
                </div>
                <div class="more-menu-item" @click="handleAction('import_json'); showMoreMenu = false">
                  匯入 GeoJSON
                </div>
                <div class="more-menu-item" @click="handleAction('import_plan'); showMoreMenu = false">
                  帶入預劃
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- 收合切換按鈕 -->
    <button
      class="case-details-toggle"
      :class="{ 'is-collapsed': collapsed }"
      @click="emit('toggle')"
    >
      <ChevronRight v-if="collapsed" class="toggle-icon" />
      <ChevronLeft v-else class="toggle-icon" />
    </button>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, onMounted } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  MoreVertical
} from 'lucide-vue-next'

import { useMapStore } from '../stores/mapStore'
import { useMap } from '../composables/useMap'
import { useApi } from '../composables/useApi'

const store = useMapStore()
const { updateFixedHullsVisibility, updateVertex, startVertexPick, cancelVertexPick, getCurrentSearchAreaGeoJSON, importSearchAreaGeoJSON } = useMap()
const api = useApi()

const showMoreMenu = ref(false)
const isEditing = ref(false)
const isSaving = ref(false)
const isExporting = ref(false)
const pickingTarget = ref(null) // { hull, vertex }
const hasUnsavedChanges = ref(false)
const fileInputRef = ref(null) // 隱藏的 file input ref

const isMounted = ref(false)
onMounted(() => {
  isMounted.value = true
})

const toggleHull = (index) => {
  if (store.fixedHulls[index]) {
    store.fixedHulls[index].visible = !store.fixedHulls[index].visible
    updateFixedHullsVisibility(index, store.fixedHulls[index].visible)
  }
}

// ── 頂點輸入變更 ────────────────────────────────────────────
const pendingEdits = {}  // { "hullIdx-vertexIdx": { lat, lon } }

const onVertexInputChange = (hullIndex, vertexIndex, axis, rawValue, currentVertex) => {
  const key = `${hullIndex}-${vertexIndex}`
  if (!pendingEdits[key]) {
    pendingEdits[key] = { lat: currentVertex.lat, lon: currentVertex.lon }
  }
  const parsed = parseFloat(rawValue)
  if (isNaN(parsed)) return
  pendingEdits[key][axis] = parsed
  const { lat, lon } = pendingEdits[key]
  updateVertex(hullIndex, vertexIndex, lat, lon)
  hasUnsavedChanges.value = true
}

// ── 地圖選點 ────────────────────────────────────────────────
const onPickFromMap = (hullIndex, vertexIndex) => {
  // 若已在選同一點，取消
  if (pickingTarget.value?.hull === hullIndex && pickingTarget.value?.vertex === vertexIndex) {
    cancelVertexPick()
    pickingTarget.value = null
    return
  }
  pickingTarget.value = { hull: hullIndex, vertex: vertexIndex }
  startVertexPick(hullIndex, vertexIndex, () => {
    pickingTarget.value = null
    hasUnsavedChanges.value = true
  })
}

// ── 切換編輯模式 ────────────────────────────────────────────
const toggleEditMode = async () => {
  if (isEditing.value) {
    if (!hasUnsavedChanges.value) {
      // 沒做任何修改，直接退出編輯模式
      isEditing.value = false
      return
    }
    // 完成編輯：儲存 GeoJSON
    await saveEdited()
  } else {
    // 進入編輯：確保 vertices 帶有 lat/lon 數值
    ensureVertexLatLon()
    hasUnsavedChanges.value = false
    isEditing.value = true
  }
}

// 確保 fixedHulls 的每個 vertex 有 lat/lon 數值欄位（初次進入編輯前轉換）
const ensureVertexLatLon = () => {
  if (!store.fixedHulls) return
  store.fixedHulls.forEach(hull => {
    hull.vertices.forEach(v => {
      if (v.lat === undefined || v.lon === undefined) {
        // 從 coordStr 反解（格式: "N 24-30-12.34 E 121-45-56.78"）
        const parts = v.coordStr.trim().split(/\s+/)
        // parts: ["N", "24-30-12.34", "E", "121-45-56.78"]
        const parseDMS = (dir, dmsStr) => {
          const [d, m, s] = dmsStr.split('-').map(Number)
          const dec = d + m / 60 + s / 3600
          return (dir === 'S' || dir === 'W') ? -dec : dec
        }
        if (parts.length >= 4) {
          v.lat = parseDMS(parts[0], parts[1])
          v.lon = parseDMS(parts[2], parts[3])
        }
      }
    })
  })
}

// 儲存編輯後的 GeoJSON
const saveEdited = async () => {
  const taskId = store.currentTaskId
  if (!taskId) {
    alert('無法儲存：尚未執行模擬或載入任務')
    return
  }
  const geojson = getCurrentSearchAreaGeoJSON()
  if (!geojson) {
    alert('無法取得搜救範圍資料')
    return
  }
  isSaving.value = true
  try {
    const res = await api.saveGeoJSON(taskId, geojson, '手動編輯')
    if (res?.status === 'success' || res?.data?.task_id) {
      const newTaskId = res.data?.task_id ?? res.task_id
      if (newTaskId) store.setCurrentTaskId(newTaskId)
      isEditing.value = false
      Object.keys(pendingEdits).forEach(k => delete pendingEdits[k])
    } else {
      alert('儲存失敗：' + (res?.message || '未知錯誤'))
    }
  } catch (err) {
    console.error('[CaseDetails] saveGeoJSON error:', err)
    alert('儲存時發生錯誤：' + err.message)
  } finally {
    isSaving.value = false
  }
}

onBeforeUnmount(() => {
  cancelVertexPick()
})

// ── 匯出 GeoJSON ─────────────────────────────────────────────
const exportGeoJSON = () => {
  const geojson = getCurrentSearchAreaGeoJSON()
  if (!geojson) {
    alert('沒有搜救範圍可以匯出，請先執行模擬。')
    return
  }
  const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'search_area.geojson'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ── 匯入 GeoJSON ─────────────────────────────────────────────
const onFileSelected = (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (ev) => {
    let geojson
    try {
      geojson = JSON.parse(ev.target.result)
    } catch {
      alert('無法解析檔案，請確認是有效的 GeoJSON 格式。')
      return
    }

    // 將 GeoJSON 畫到地圖
    const hulls = importSearchAreaGeoJSON(geojson)
    if (hulls.length === 0) {
      alert('該 GeoJSON 中沒有可辨識的 Polygon 或 LineString 資料。')
      return
    }

    // 更新 store
    store.fixedHulls = hulls

    // 將匯入的內容儲存為新任務
    const taskId = store.currentTaskId
    if (taskId) {
      try {
        const res = await api.saveGeoJSON(taskId, geojson, 'GeoJSON匯入')
        if (res?.status === 'success' || res?.data?.task_id) {
          const newTaskId = res.data?.task_id ?? res.task_id
          if (newTaskId) store.setCurrentTaskId(newTaskId)
        } else {
          console.warn('[CaseDetails] 匯入儲存失敗:', res?.message)
        }
      } catch (err) {
        console.error('[CaseDetails] importGeoJSON save error:', err)
      }
    }
  }
  reader.readAsText(file)
  // 清空 input 使同一檔案可重複匯入
  e.target.value = ''
}

// ── 匯出報表 ─────────────────────────────────────────────
const doExportReport = async () => {
  const caseId = store.currentCaseId
  if (!caseId) {
    alert('請先選擇案件！')
    return
  }
  const geojson = getCurrentSearchAreaGeoJSON()
  if (!geojson) {
    alert('沒有搜救範圍可以匯出，請先執行模擬。')
    return
  }
  isExporting.value = true
  try {
    await api.exportReport(caseId, geojson)
  } catch (err) {
    alert('報表產生失敗：' + err.message)
  } finally {
    isExporting.value = false
  }
}

// ── 帶入預劃 ─────────────────────────────────────────────
const importPlan = () => {
  const caseId = store.currentCaseId
  if (!caseId) {
    alert('請先選擇案件！')
    return
  }
  const url = `https://nrccbkup.nfa.gov.tw/nrcc/admin/nrccdata/rescuedsp/add/?case0=${caseId}`
  window.open(url, '_blank')
}
const selectedAction = ref('')

const handleAction = (val) => {
  if (!val) return
  if (val === 'edit') {
    toggleEditMode()
  } else if (val === 'export_json') {
    exportGeoJSON()
  } else if (val === 'export_report') {
    doExportReport()
  } else if (val === 'import_json') {
    fileInputRef.value?.click()
  } else if (val === 'import_plan') {
    importPlan()
  } else {
    console.log('Action selected:', val)
  }
  // Reset so it acts like a command menu
  selectedAction.value = ''
}

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['toggle'])
</script>

<style scoped>
/* ── Wrapper ─────────────────────────────────────────── */
.case-details-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

/* ── Panel ───────────────────────────────────────────── */
.case-details {
  background: var(--color-metallic-panel);
  height: 100%;
  overflow: hidden;
  color: var(--color-metallic-text-main);
  border-left: 1px solid var(--color-metallic-line-strong);
  border-radius: var(--radius-card) 0 0 var(--radius-card);
  box-shadow: var(--shadow-metallic-double);
  display: flex;
  flex-direction: column;
}

/* ── Inner layout ────────────────────────────────────── */
.case-details-inner {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  container-type: inline-size;
}

/* ── Cards scrollable area ───────────────────────────── */
.cards-area {
  flex: 1 1 0;
  min-height: 0;          /* 讓 flex 子元素能被裁切並滾動 */
  overflow-y: auto;
  padding: 16px 16px 10px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  scrollbar-width: thin;
  scrollbar-color: var(--color-metallic-line-strong, #3a4050) transparent;
}

.cards-area::-webkit-scrollbar { width: 5px; }
.cards-area::-webkit-scrollbar-thumb {
  background: var(--color-metallic-line-strong, #3a4050);
  border-radius: 3px;
}

/* ── Info Section ───────────────────────────────────────── */
.info-card {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

/* Card header */
.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 4px 12px;
  border-bottom: 1px solid var(--color-metallic-line-strong, #3a4050);
  margin-bottom: 8px;
}

.card-title-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  background: linear-gradient(135deg,#5b8dee,#3a6fd8);
  box-shadow: 0 0 6px rgba(91,141,238,.6);
  flex-shrink: 0;
}

.card-title {
  margin: 0;
  font-size: .95rem;
  font-weight: 600;
  letter-spacing: .04em;
  color: var(--color-metallic-text-main, #e2e8f0);
  flex: 1;
}



/* Card body */
.card-body {
  padding: 0 4px 12px;
}

/* ── 搜救建議 items ───────────────────────────────────── */
.suggest-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.suggest-item {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.06);
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.suggest-item:hover {
  transform: translateY(-2px);
  background: rgba(255,255,255,.05);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.priority-tag {
  flex-shrink: 0;
  font-size: .65rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 4px;
  margin-top: 2px;
  letter-spacing: .04em;
}

.priority-high .priority-tag { background: rgba(252,129,74,.2); color:#fc814a; border:1px solid rgba(252,129,74,.35); }
.priority-med  .priority-tag { background: rgba(246,173,85,.18); color:#f6ad55; border:1px solid rgba(246,173,85,.3); }
.priority-low  .priority-tag { background: rgba(113,128,150,.2); color:#a0aec0; border:1px solid rgba(113,128,150,.3); }

.suggest-content { flex: 1; min-width: 0; }

.suggest-title {
  margin: 0 0 4px;
  font-size: .83rem;
  font-weight: 600;
  color: var(--color-metallic-text-main, #e2e8f0);
}

.suggest-desc {
  margin: 0;
  font-size: .78rem;
  color: var(--color-metallic-text-muted, #718096);
  line-height: 1.5;
}


.meta-sep { opacity: .3; }
.meta-icon { font-style: normal; }

/* ── 搜救範圍 vertex-list blocks ─────────────────────── */
.range-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.vertex-list {
  border-radius: 8px;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.08);
  overflow: hidden;
  transition: box-shadow 0.2s ease;
}

.vertex-list:hover {
  box-shadow: 0 4px 14px rgba(0,0,0,0.18);
}

.vertex-list-header {
  padding: 8px 12px;
  background: rgba(255,255,255,.04);
  border-bottom: 1px solid rgba(255,255,255,.08);
  font-size: .78rem;
  font-weight: 600;
  letter-spacing: .02em;
}

.dark-blue-shadow {
  color: #1e3a8a; /* 深藍色 */
}

.hull-toggle {
  display: flex;
  align-items: center; /* 調整置中對齊 icon 和文字 */
  gap: 8px;
  cursor: pointer;
  line-height: 1.4;
  user-select: none;
}

.visibility-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  stroke-width: 2.5;
}

.visibility-icon.text-muted {
  color: #718096;
}

.hull-toggle span {
  flex: 1;
  min-width: 0;
  word-break: break-word;
}

.vertex-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 12px;
  border-bottom: 1px solid rgba(255,255,255,.04);
  transition: background 0.15s ease;
}

.vertex-item:last-child {
  border-bottom: none;
}

.vertex-item:hover {
  background: rgba(255,255,255,.04);
}

.vertex-label {
  flex-shrink: 0;
  font-size: .78rem;
  font-weight: 700;
  color: #1e3a8a; /* 深藍色文字 */
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border-radius: 50%;
  border: 3px solid #1e3a8a; /* 圓框 */
  letter-spacing: 0;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.vertex-coord {
  font-size: .75rem;
  color: var(--color-metallic-text-main, #a0aec0);
  font-family: 'Courier New', Courier, monospace;
  letter-spacing: .02em;
}

/* ── Action Bar Container ────────────────────────────── */
.action-bar-container {
  flex-shrink: 0;
  position: relative;
  background: rgba(240, 244, 248, 0.05); /* Slight tint to blend with panel but lighter */
}

/* ── Desktop Action Bar ──────────────────────────────── */
.desktop-actions {
  display: flex;
  align-items: stretch;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid rgba(26, 94, 168, 0.2);
  background: rgba(240, 244, 248, 0.85); /* Light gray-blue */
}

/* ── Mobile Action Dropdown ──────────────────────────── */
.more-action-dropdown {
  display: none;
  position: relative;
  flex: 0 0 auto;
}

.icon-only-btn {
  padding: 8px;
  flex: none;
  width: 34px;
}

.mobile-more-menu {
  position: absolute;
  bottom: 100%;
  right: 0;
  margin-bottom: 6px;
  background: white;
  border: 1px solid rgba(26, 94, 168, 0.2);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 50;
  min-width: 120px;
  overflow: hidden;
}

.more-menu-item {
  padding: 10px 14px;
  font-size: .75rem;
  font-weight: 600;
  color: #1a5ea8;
  cursor: pointer;
  transition: background 0.2s ease;
  white-space: nowrap;
  border-bottom: 1px solid rgba(26, 94, 168, 0.1);
}

.more-menu-item:last-child {
  border-bottom: none;
}

.more-menu-item:hover {
  background: rgba(37, 117, 209, 0.1);
}

/* Container query triggers mobile layout under 600px */
@container (max-width: 600px) {
  .hide-on-mobile {
    display: none !important;
  }
  .show-on-mobile {
    display: block !important;
  }
}

.show-on-xs-menu {
  display: none;
}

/* Container query triggers xs layout under 300px */
@container (max-width: 300px) {
  .hide-on-xs {
    display: none !important;
  }
  .show-on-xs-menu {
    display: block !important;
  }
}

/* ── Action Button (Desktop Only) ────────────────────── */
.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 4px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  cursor: pointer;
  background: #ffffff;
  color: #1a1a1a;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  transition: all 0.2s ease;
  font-weight: 500;
}

.action-btn:hover {
  background: #f9fafb;
  border-color: #d1d5db;
  color: #000000;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
}

.action-btn:active {
  transform: translateY(0);
  background: #f3f4f6;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.05);
}

.btn-label {
  font-size: .75rem;
  letter-spacing: .02em;
  white-space: nowrap;
  line-height: 1;
}

/* ── Collapse Toggle ─────────────────────────────────── */
.case-details-toggle {
  position: absolute;
  top: 50%;
  left: -17px;
  transform: translateY(-50%);
  width: 35px; height: 35px;
  background: #004f99;
  border: none;
  border-radius: 8px;
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background .2s ease, left .3s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,.4);
}

.case-details-toggle:hover { background: #003d7a; }
.case-details-toggle.is-collapsed { left: -35px; }

.toggle-icon { width: 20px; height: 20px; }

:deep(*) {
  font-size: 20px !important;
  font-weight: 900 !important;
  line-height: 1.3 !important;
}

/* ── 編輯座標：按鈕 active 狀態 ───────────────────── */
.action-btn--editing {
  background: #1a5ea8 !important;
  color: #ffffff !important;
  border-color: #1a5ea8 !important;
  box-shadow: 0 2px 8px rgba(26, 94, 168, 0.4) !important;
}

.action-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none !important;
}

/* ── 編輯座標：頂點輸入列 ──────────────────────────── */
.vertex-edit-row {
  /* 移除 column 換行，使其與一般 vertex-item 相同（水平排列） */
  align-items: center !important;
  gap: 10px !important;
  padding: 5px 12px !important;
}

.vertex-inputs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  width: 100%;
  flex: 1;
  min-width: 0;
}

.vertex-input {
  flex: 1;
  min-width: 60px; /* 確保輸入框不要被擠到看不見 */
  padding: 4px 6px;
  border: 1px solid rgba(26, 94, 168, 0.3);
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.92);
  color: #1a3a6a;
  font-family: 'Courier New', Courier, monospace;
  font-size: 12px !important; /* 加回字體大小以免在大字體下撐爆版面 */
  font-weight: 600 !important;
  outline: none;
  transition: border-color 0.15s ease;
}

.vertex-input:focus {
  border-color: #1a5ea8;
  box-shadow: 0 0 0 2px rgba(26, 94, 168, 0.15);
}

/* 取消 Chrome number input 的上下箭頭 */
.vertex-input::-webkit-inner-spin-button,
.vertex-input::-webkit-outer-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

/* ── 地圖選點按鈕 ───────────────────────────────────── */
.vertex-pick-btn {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border: 1px solid rgba(26, 94, 168, 0.25);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.9);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px !important; /* 確保 emoji 顯示正常 */
  transition: all 0.15s ease;
}

.vertex-pick-btn:hover {
  background: rgba(37, 117, 209, 0.12);
  border-color: #1a5ea8;
  transform: scale(1.1);
}

.vertex-pick-btn.picking {
  background: #1a5ea8;
  border-color: #1a5ea8;
  animation: pick-pulse 1s ease-in-out infinite;
}

@keyframes pick-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(26, 94, 168, 0.5); }
  50%       { box-shadow: 0 0 0 6px rgba(26, 94, 168, 0); }
}

/* ── Teleported floating button ────────────────────── */
.finish-edit-float-btn {
  position: absolute;
  top: -35px;
  left: 10%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  border: none;
  border-radius: 20px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 800;
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
  cursor: pointer;
  white-space: nowrap;
  z-index: 100;
  transition: all 0.2s ease;
  pointer-events: auto;
}

.finish-edit-float-btn:hover {
  background: linear-gradient(135deg, #059669, #047857);
  transform: translateX(-50%) scale(1.05);
  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.6);
}

.robot-btn-pop-enter-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.robot-btn-pop-leave-active {
  transition: all 0.3s cubic-bezier(0.6, -0.28, 0.735, 0.045);
}
.robot-btn-pop-enter-from,
.robot-btn-pop-leave-to {
  opacity: 0;
  transform: translateX(-50%) scale(0.5) translateY(20px);
}
</style>
