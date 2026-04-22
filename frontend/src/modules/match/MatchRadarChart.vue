<template>
  <div ref="chartRef" class="chart"></div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTheme } from '@/composables/useTheme';
import type { MatchDimensionScore } from '@/types/domain';

const props = defineProps<{
  dimensions: MatchDimensionScore[];
}>();

const chartRef = ref<HTMLDivElement | null>(null);
let chart: echarts.ECharts | null = null;
const { theme } = useTheme();

function renderChart() {
  if (!chartRef.value) {
    return;
  }
  const style = getComputedStyle(document.documentElement);
  const accent = style.getPropertyValue('--accent').trim();
  chart ??= echarts.init(chartRef.value);
  chart.setOption({
    backgroundColor: 'transparent',
    radar: {
      indicator: props.dimensions.map((item) => ({ name: item.name, max: 100 })),
      splitArea: {
        areaStyle: { color: [style.getPropertyValue('--bg-muted').trim()] }
      },
      axisLine: { lineStyle: { color: style.getPropertyValue('--line-strong').trim() } },
      splitLine: { lineStyle: { color: style.getPropertyValue('--line').trim() } },
      name: { color: style.getPropertyValue('--text').trim() }
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: props.dimensions.map((item) => item.score),
            areaStyle: { color: withAlpha(accent, 0.18) },
            lineStyle: { color: accent, width: 2 },
            itemStyle: { color: accent }
          }
        ]
      }
    ]
  });
}

onMounted(renderChart);
watch(() => props.dimensions, renderChart, { deep: true });
watch(theme, renderChart);
onBeforeUnmount(() => chart?.dispose());

function withAlpha(color: string, alpha: number) {
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const size = hex.length === 3 ? 1 : 2;
    const values = hex.length === 3
      ? hex.split('').map((item) => Number.parseInt(item.repeat(2), 16))
      : [hex.slice(0, size), hex.slice(size, size * 2), hex.slice(size * 2, size * 3)].map((item) => Number.parseInt(item, 16));
    return `rgba(${values.join(', ')}, ${alpha})`;
  }

  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
  }

  return color;
}
</script>

<style scoped>
.chart {
  min-height: 320px;
}
</style>
