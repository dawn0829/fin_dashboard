<template>
  <div class="realtime-page">
    <StockRealtimeChart class="realtime-chart" />
  </div>
</template>

<script setup>
import StockRealtimeChart from '@/components/StockRealtimeChart.vue'
</script>

<style scoped>
.realtime-page {
  height: 100%;
  overflow: hidden;
  background: #f8fafc;
}

.realtime-chart {
  width: 100%;
  height: 100%;
}
</style>
