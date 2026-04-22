<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">职业规划总览</h1>
        <p class="page-subtitle">能力、岗位、报告、咨询的实时状态</p>
      </div>
      <div class="status-pill">{{ profileStore.historyTotal ? '已生成能力画像' : '等待创建画像' }}</div>
    </div>

    <div class="metric-grid">
      <div class="metric-card">
        <div class="metric-card__label">画像完整度</div>
        <div class="metric-card__value">{{ latestCompleteness }}%</div>
      </div>
      <div class="metric-card">
        <div class="metric-card__label">竞争力评分</div>
        <div class="metric-card__value">{{ latestCompetitiveness }}</div>
      </div>
      <div class="metric-card">
        <div class="metric-card__label">历史画像数</div>
        <div class="metric-card__value">{{ profileStore.historyTotal }}</div>
      </div>
      <div class="metric-card">
        <div class="metric-card__label">岗位样本数</div>
        <div class="metric-card__value">{{ jobsStore.total }}</div>
      </div>
    </div>

    <section class="section-card hero-panel">
      <div>
        <span class="status-pill">控制台</span>
        <h2 class="hero-panel__title">校准目标，推进下一次匹配。</h2>
      </div>
      <div class="trajectory" aria-hidden="true">
        <span class="trajectory__line"></span>
        <span class="trajectory__burn"></span>
      </div>
    </section>

    <div class="two-column dashboard-grid">
      <section class="section-card">
        <h2 class="section-title">快捷入口</h2>
        <div class="quick-grid">
          <button v-for="item in quickActions" :key="item.path" class="quick-card" type="button" @click="router.push(item.path)">
            <strong>{{ item.title }}</strong>
            <span>{{ item.desc }}</span>
          </button>
        </div>
      </section>

      <section class="section-card">
        <h2 class="section-title">当前准备度</h2>
        <div v-if="latestProfileDetail" class="tag-list">
          <span v-for="item in readinessTags" :key="item.label" class="tag">{{ item.label }} {{ item.score }}</span>
        </div>
        <el-empty v-else description="还没有生成能力画像，请先上传简历或手动录入履历" />
      </section>
    </div>

    <div class="two-column">
      <section class="section-card">
        <h2 class="section-title">核心流程</h2>
        <el-steps direction="vertical" :active="activeStep">
          <el-step title="创建画像" description="简历录入" />
          <el-step title="能力画像" description="画像建模" />
          <el-step title="岗位路径" description="岗位路径" />
          <el-step title="匹配分析" description="匹配评分" />
          <el-step title="报告咨询" description="成长报告" />
        </el-steps>
      </section>

      <section class="section-card">
        <h2 class="section-title">最近画像</h2>
        <div v-if="latestHistoryItem" class="recent-task">
          <div class="soft-text">记录编号</div>
          <strong>{{ latestHistoryItem.profileId }}</strong>
          <div class="soft-text">生成方式</div>
          <strong>{{ latestHistoryItem.inputType === 'FILE' ? 'PDF 解析' : '手动录入' }}</strong>
          <div class="soft-text">生成时间</div>
          <strong>{{ latestHistoryItem.createdAt }}</strong>
          <div class="soft-text">综合概览</div>
          <strong>完整度 {{ latestHistoryItem.completeness }} / 竞争力 {{ latestHistoryItem.competitiveness }}</strong>
          <el-button type="primary" plain @click="router.push(`/profile/${latestHistoryItem.profileId}`)">查看能力大屏</el-button>
        </div>
        <el-empty v-else description="还没有生成画像记录" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useJobsStore } from '@/stores/jobs';
import { useMatchStore } from '@/stores/match';
import { useProfileStore } from '@/stores/profile';

const router = useRouter();
const profileStore = useProfileStore();
const jobsStore = useJobsStore();
const matchStore = useMatchStore();

const quickActions = [
  { path: '/resume/upload', title: '上传简历', desc: '录入' },
  { path: '/profile', title: '画像工作台', desc: '画像' },
  { path: '/jobs', title: '岗位探索', desc: '路径' },
  { path: '/report', title: '查看报告', desc: '报告' }
];

const latestHistoryItem = computed(() => profileStore.history[0] ?? null);
const latestProfileDetail = computed(() => profileStore.detail);
const latestCompleteness = computed(() => latestProfileDetail.value?.completeness ?? latestHistoryItem.value?.completeness ?? 0);
const latestCompetitiveness = computed(() => latestProfileDetail.value?.competitiveness ?? latestHistoryItem.value?.competitiveness ?? 0);
const readinessTags = computed(() => {
  if (!latestProfileDetail.value) {
    return [];
  }

  const labels = [
    { label: '技术能力', score: latestProfileDetail.value.radarScores.technical },
    { label: '证书储备', score: latestProfileDetail.value.radarScores.certificate },
    { label: '创新表达', score: latestProfileDetail.value.radarScores.innovation },
    { label: '学习敏捷', score: latestProfileDetail.value.radarScores.learning },
    { label: '抗压韧性', score: latestProfileDetail.value.radarScores.stressTolerance },
    { label: '沟通协作', score: latestProfileDetail.value.radarScores.communication },
    { label: '实习经验', score: latestProfileDetail.value.radarScores.internship }
  ];

  return labels.sort((left, right) => right.score - left.score).slice(0, 4);
});

const activeStep = computed(() => {
  if (matchStore.recommendations.length || matchStore.selectedJobId) return 4;
  if (profileStore.historyTotal) return 2;
  return 0;
});

onMounted(async () => {
  await Promise.allSettled([
    profileStore.history.length ? Promise.resolve(profileStore.history) : profileStore.fetchHistory(),
    jobsStore.list.length ? Promise.resolve(jobsStore.list) : jobsStore.fetchJobs()
  ]);

  if (latestHistoryItem.value && profileStore.selectedProfileId !== latestHistoryItem.value.profileId) {
    await profileStore.fetchProfileDetail(latestHistoryItem.value.profileId).catch(() => null);
  }
});
</script>

<style scoped lang="scss">
.dashboard-grid {
  margin-top: 20px;
}

.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) 220px;
  gap: 20px;
  align-items: center;
  margin-top: 24px;
  min-height: 220px;
}

.hero-panel__title {
  margin: 18px 0 12px;
  max-width: 720px;
  color: var(--text-strong);
  font-size: clamp(34px, 4.6vw, 72px);
  line-height: 0.98;
  letter-spacing: 0;
  text-transform: uppercase;
}

.trajectory {
  position: relative;
  min-height: 180px;
  overflow: hidden;
}

.trajectory::before {
  content: "";
  position: absolute;
  inset: 20px 0 0;
  border: 1px solid color-mix(in srgb, var(--line-strong) 68%, transparent 32%);
  border-left-color: transparent;
  border-bottom-color: transparent;
  border-radius: 50%;
  transform: rotate(-18deg);
}

.trajectory__line {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 34px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--line-strong), transparent);
}

.trajectory__burn {
  position: absolute;
  right: 34px;
  top: 48px;
  width: 78px;
  height: 2px;
  background: linear-gradient(90deg, transparent, white, var(--accent-warm));
  transform: rotate(-34deg);
  animation: burn-pass 4.8s ease-in-out infinite;
}

.trajectory__burn::after {
  content: "";
  position: absolute;
  right: -6px;
  top: -3px;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: white;
  box-shadow: 0 0 18px var(--primary);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.quick-card {
  text-align: left;
  padding: 18px;
  border-radius: 0;
  border: 0;
  background: color-mix(in srgb, var(--bg-elevated) 80%, transparent 20%);
  color: inherit;
  cursor: pointer;
  display: grid;
  gap: 8px;
  transition: background var(--transition-base), color var(--transition-base);
}

.quick-card:hover {
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 14%, transparent 86%), transparent 72%),
    color-mix(in srgb, var(--bg-elevated) 88%, transparent 12%);
}

.quick-card span {
  color: var(--muted);
  line-height: 1.7;
}

.recent-task {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 1px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
}

.recent-task > * {
  margin: 0;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--bg-elevated) 76%, transparent 24%);
}

.recent-task .el-button {
  grid-column: 1 / -1;
}

@keyframes burn-pass {
  0%,
  100% {
    opacity: 0.34;
    transform: translate(-16px, 12px) rotate(-34deg);
  }

  50% {
    opacity: 1;
    transform: translate(8px, -6px) rotate(-34deg);
  }
}

@media (max-width: 920px) {
  .hero-panel {
    grid-template-columns: 1fr;
  }

  .trajectory {
    min-height: 120px;
  }
}
</style>
