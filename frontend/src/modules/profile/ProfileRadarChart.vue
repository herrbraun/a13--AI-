<template>
  <div ref="chartRef" class="chart"></div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useTheme } from '@/composables/useTheme';
import type { ProfileRadarScores } from '@/types/domain';

const props = defineProps<{
  scores: ProfileRadarScores;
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
  const primary = style.getPropertyValue('--primary').trim();
  const text = style.getPropertyValue('--text').trim();
  const line = style.getPropertyValue('--line').trim();
  const lineStrong = style.getPropertyValue('--line-strong').trim();
  const values = [
    ['专业技能', props.scores.technical],
    ['证书储备', props.scores.certificate],
    ['创新能力', props.scores.innovation],
    ['学习能力', props.scores.learning],
    ['抗压能力', props.scores.stressTolerance],
    ['沟通能力', props.scores.communication],
    ['实习经历', props.scores.internship]
  ] as const;

  chart ??= echarts.init(chartRef.value);
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: () => values.map(([name, score]) => `${name}: ${score}分`).join('<br />')
    },
    radar: {
      radius: '68%',
      indicator: values.map(([name]) => ({ name, max: 100 })),
      splitNumber: 4,
      splitArea: {
        areaStyle: {
          color: [withAlpha(primary, 0.02), withAlpha(accent, 0.03)]
        }
      },
      axisLine: { lineStyle: { color: lineStrong } },
      splitLine: { lineStyle: { color: line } },
      name: { color: text, fontSize: 13 }
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: values.map(([, score]) => score),
            areaStyle: { color: withAlpha(accent, 0.16) },
            lineStyle: {
              color: accent,
              width: 2
            },
            itemStyle: { color: primary },
            symbolSize: 7
          }
        ]
      }
    ]
  });
}

onMounted(renderChart);
watch(() => props.scores, renderChart, { deep: true });
watch(theme, renderChart);
onBeforeUnmount(() => chart?.dispose());

function withAlpha(color: string, alpha: number) {
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    const values = hex.length === 3
      ? hex.split('').map((item) => Number.parseInt(item.repeat(2), 16))
      : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)].map((item) => Number.parseInt(item, 16));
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
