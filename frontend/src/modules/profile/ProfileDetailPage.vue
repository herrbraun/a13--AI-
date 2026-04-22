<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">AI 能力大屏</h1>
        <p class="page-subtitle">评分、雷达、AI 评语</p>
      </div>
      <div class="page-header__actions">
        <div class="status-pill">画像编号 {{ route.params.profileId }}</div>
        <el-button @click="router.push('/profile')">返回工作台</el-button>
      </div>
    </div>

    <template v-if="profileStore.detail">
      <div class="detail-grid">
        <div class="detail-grid__left">
          <section class="section-card">
            <h2 class="section-title">评分仪表盘</h2>
            <div class="gauge-grid">
              <div class="gauge-card">
                <span class="soft-text">完整度评分</span>
                <el-progress
                  type="circle"
                  :percentage="profileStore.detail.completeness"
                  :stroke-width="10"
                  :width="164"
                  :format="formatGaugeScore"
                />
              </div>
              <div class="gauge-card">
                <span class="soft-text">竞争力评分</span>
                <el-progress
                  type="circle"
                  :percentage="profileStore.detail.competitiveness"
                  :stroke-width="10"
                  :width="164"
                  color="#32d17c"
                  :format="formatGaugeScore"
                />
              </div>
            </div>
            <div class="detail-meta">
              <span class="tag">{{ profileStore.detail.inputType === 'FILE' ? '简历解析' : '手动录入' }}</span>
              <span class="soft-text">生成时间 {{ profileStore.detail.createdAt }}</span>
            </div>
          </section>

          <section class="section-card">
            <h2 class="section-title">七维雷达图</h2>
            <ProfileRadarChart :scores="profileStore.detail.radarScores" />
            <div class="score-guide">
              <div class="score-guide__title">评分说明</div>
              <ul class="score-guide__list">
                <li v-for="item in scoreGuidelines" :key="item.label">
                  <span class="score-guide__label">{{ item.label }}</span>
                  <span class="score-guide__text">{{ item.text }}</span>
                </li>
              </ul>
            </div>
          </section>
        </div>

        <section class="section-card evaluation-card">
          <div class="evaluation-card__avatar">AI</div>
          <div>
            <h2 class="section-title">AI 导师评语</h2>
          </div>
          <div class="evaluation-card__typing">{{ typedEvaluation }}</div>
        </section>
      </div>
    </template>

    <el-skeleton v-else :rows="10" animated />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ProfileRadarChart from './ProfileRadarChart.vue';
import { useProfileStore } from '@/stores/profile';

const route = useRoute();
const router = useRouter();
const profileStore = useProfileStore();
const typedEvaluation = ref('');
let typeTimer: number | null = null;

const scoreGuidelines = [
  { label: '90-100', text: '证据充分，能力表现非常强' },
  { label: '80-89', text: '能力较强，但仍有少量短板' },
  { label: '70-79', text: '具备基础能力，仍有明显提升空间' },
  { label: '60-69', text: '有一定接触，但证据较少' },
  { label: '60 以下', text: '材料支持不足或明显偏弱' }
];

async function loadDetail(profileId: string) {
  await profileStore.fetchProfileDetail(profileId);
  startTyping(profileStore.detail?.aiEvaluation ?? '');
}

function startTyping(content: string) {
  stopTyping();
  typedEvaluation.value = '';
  if (!content) {
    return;
  }
  let index = 0;
  typeTimer = window.setInterval(() => {
    index += 1;
    typedEvaluation.value = content.slice(0, index);
    if (index >= content.length) {
      stopTyping();
    }
  }, 22);
}

function stopTyping() {
  if (typeTimer) {
    window.clearInterval(typeTimer);
    typeTimer = null;
  }
}

function formatGaugeScore(percentage: number) {
  return String(percentage);
}

onMounted(async () => {
  await loadDetail(String(route.params.profileId));
});

watch(
  () => route.params.profileId,
  async (profileId, previous) => {
    if (typeof profileId === 'string' && profileId !== previous) {
      await loadDetail(profileId);
    }
  }
);

onBeforeUnmount(() => {
  stopTyping();
  profileStore.clearDetail();
});
</script>

<style scoped lang="scss">
.page-header__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(320px, 0.85fr);
  gap: 20px;
}

.detail-grid__left {
  display: grid;
  gap: 20px;
}

.gauge-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.gauge-card {
  padding: 20px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
  display: grid;
  justify-items: center;
  gap: 14px;
}

.detail-meta {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.score-guide {
  margin-top: 18px;
  padding: 16px 18px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg-elevated) 78%, transparent 22%);
}

.score-guide__title {
  color: var(--text-strong);
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 12px;
}

.score-guide__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.score-guide__list li {
  display: grid;
  grid-template-columns: 88px 1fr;
  gap: 12px;
  align-items: start;
  color: var(--muted-strong);
  line-height: 1.7;
}

.score-guide__label {
  color: var(--primary);
  font-weight: 700;
}

.score-guide__text {
  color: var(--muted);
}

.evaluation-card {
  display: grid;
  align-content: start;
  gap: 18px;
}

.evaluation-card__avatar {
  width: 74px;
  height: 74px;
  border-radius: var(--radius-md);
  display: grid;
  place-items: center;
  color: var(--text-strong);
  font-size: 24px;
  font-weight: 800;
  background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 28%, transparent 72%), color-mix(in srgb, var(--secondary) 30%, transparent 70%));
  border: 1px solid color-mix(in srgb, var(--line-strong) 70%, transparent 30%);
}

.evaluation-card__typing {
  min-height: 320px;
  padding: 20px 22px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--bg-elevated) 80%, transparent 20%), color-mix(in srgb, var(--bg-panel-strong) 90%, transparent 10%));
  color: var(--muted-strong);
  line-height: 1.95;
  white-space: pre-wrap;
}

@media (max-width: 1100px) {
  .detail-grid,
  .gauge-grid {
    grid-template-columns: 1fr;
  }
}
</style>
