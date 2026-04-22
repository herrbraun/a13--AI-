<template>
  <div ref="chartRef" class="chart"></div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTheme } from '@/composables/useTheme';
import type { MatchGap } from '@/types/domain';

const props = defineProps<{
  gaps: MatchGap[];
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chart: echarts.ECharts | null = null;
const { theme } = useTheme();

function renderChart() {
  if (!chartRef.value) {
    return;
  }
  const style = getComputedStyle(document.documentElement);
  const lineStrong = style.getPropertyValue('--line-strong').trim();
  const accent = style.getPropertyValue('--accent').trim();
  chart ??= echarts.init(chartRef.value);
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    grid: { top: 24, left: 12, right: 12, bottom: 12, containLabel: true },
    xAxis: {
      type: 'value',
      max: 100,
      axisLabel: { color: style.getPropertyValue('--muted').trim() },
      splitLine: { lineStyle: { color: style.getPropertyValue('--line').trim() } }
    },
    yAxis: {
      type: 'category',
      data: props.gaps.map((item) => item.category),
      axisLabel: { color: style.getPropertyValue('--text').trim() }
    },
    series: [
      {
        type: 'bar',
        data: props.gaps.map((item) => item.target),
        barWidth: 16,
        itemStyle: { color: lineStrong, borderRadius: 10 }
      },
      {
        type: 'bar',
        data: props.gaps.map((item) => item.current),
        barWidth: 16,
        itemStyle: { color: accent, borderRadius: 10 }
      }
    ]
  });
}

onMounted(renderChart);
watch(() => props.gaps, renderChart, { deep: true });
watch(theme, renderChart);
onBeforeUnmount(() => chart?.dispose());
</script>

<style scoped>
.chart {
  min-height: 320px;
}
</style>
