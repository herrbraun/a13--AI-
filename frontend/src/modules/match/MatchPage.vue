<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">人岗匹配分析</h1>
        <p class="page-subtitle">可以让 AI 推荐岗位，也可以从岗位探索中选择任意岗位进行匹配分析</p>
      </div>
      <div class="status-pill">{{ hasProfileContext ? '可发起分析' : '请先生成能力画像' }}</div>
    </div>

    <div class="two-column">
      <section class="section-card">
        <h2 class="section-title">AI 推荐岗位</h2>
        <p class="section-copy">根据当前能力画像自动推荐 3 个适配岗位，适合还没有明确目标时使用</p>
        <div class="actions">
          <el-button
            type="primary"
            :disabled="!hasProfileContext"
            :loading="matchStore.state === 'loading'"
            @click="runRecommend"
          >
            开始推荐
          </el-button>
          <el-button @click="router.push('/jobs')">手动选择岗位</el-button>
          <el-button @click="router.push('/profile')">前往画像工作台</el-button>
        </div>
        <el-alert v-if="matchStore.errorMessage" :title="matchStore.errorMessage" type="error" :closable="false" />
      </section>

      <section class="section-card">
        <h2 class="section-title">报告生成前置条件检查</h2>
        <ul class="check-list">
          <li :class="{ ready: hasProfileContext }">已有可用于分析的学生能力画像</li>
          <li :class="{ ready: Boolean(currentProfileId) }">已确定本次报告使用的画像编号</li>
          <li :class="{ ready: Boolean(matchStore.selectedJobId) }">已选择本次报告的目标岗位</li>
        </ul>
      </section>
    </div>

    <section class="section-card selected-job-section">
      <div class="section-head">
        <div>
          <h2 class="section-title">当前分析岗位</h2>
          <p class="section-copy">可以直接对选中的岗位生成人岗匹配报告，不必先经过 AI 推荐</p>
        </div>
        <el-button @click="router.push('/jobs')">手动选择岗位</el-button>
      </div>

      <div v-if="matchStore.selectedJobId" class="selected-job-card">
        <div>
          <div class="selected-job-card__label">目标岗位</div>
          <h3>{{ selectedJobTitle }}</h3>
          <p>{{ selectedJobDescription }}</p>
        </div>
        <div class="selected-job-card__actions">
          <el-button text type="primary" @click="router.push(`/jobs/${matchStore.selectedJobId}/roadmap`)">查看岗位详情</el-button>
          <el-button
            type="primary"
            :disabled="!hasProfileContext"
            :loading="reportStore.reportState === 'loading'"
            @click="generateAndOpenReport"
          >
            生成匹配报告
          </el-button>
        </div>
      </div>

      <el-empty v-else description="还没有选择目标岗位">
        <el-button type="primary" @click="router.push('/jobs')">前往岗位探索选择</el-button>
      </el-empty>
    </section>

    <section v-if="matchStore.recommendations.length" class="section-card recommendation-section">
      <div class="section-head">
        <div>
          <h2 class="section-title">推荐结果</h2>
          <p class="section-copy">点击推荐卡片即可切换当前分析岗位</p>
        </div>
      </div>

      <div class="recommendation-grid">
        <article
          v-for="(item, index) in matchStore.recommendations"
          :key="item.categoryId"
          class="recommendation-card"
          :class="{ 'recommendation-card--active': matchStore.selectedJobId === item.categoryId }"
          tabindex="0"
          @click="selectTargetJob(item.categoryId)"
          @keydown.enter.prevent="selectTargetJob(item.categoryId)"
          @keydown.space.prevent="selectTargetJob(item.categoryId)"
        >
          <div class="recommendation-card__rank">TOP {{ index + 1 }}</div>
          <h3>{{ item.categoryName }}</h3>
          <p>{{ item.matchReason }}</p>
          <div class="recommendation-card__footer">
            <span>岗位编号 {{ item.categoryId }}</span>
            <el-button text type="primary" @click.stop="router.push(`/jobs/${item.categoryId}/roadmap`)">查看岗位详情</el-button>
          </div>
        </article>
      </div>
    </section>

    <el-empty
      v-else-if="matchStore.state !== 'loading' && !matchStore.selectedJobId"
      class="match-empty"
      description="还没有推荐结果。可以先让 AI 推荐，也可以从岗位探索中手动选择目标岗位"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { useJobsStore } from '@/stores/jobs';
import { useMatchStore } from '@/stores/match';
import { useProfileStore } from '@/stores/profile';
import { useReportStore } from '@/stores/report';

const route = useRoute();
const router = useRouter();
const jobsStore = useJobsStore();
const matchStore = useMatchStore();
const profileStore = useProfileStore();
const reportStore = useReportStore();

const latestHistoryItem = computed(() => profileStore.history[0] ?? null);
const currentProfileId = computed(() => profileStore.selectedProfileId || latestHistoryItem.value?.profileId || '');
const hasProfileContext = computed(() => Boolean(profileStore.detail || profileStore.historyTotal || currentProfileId.value));
const selectedRecommendation = computed(() => matchStore.recommendations.find((item) => item.categoryId === matchStore.selectedJobId) ?? null);
const selectedJobProfile = computed(() => jobsStore.currentCategoryId === matchStore.selectedJobId ? jobsStore.profile : null);
const selectedJobTitle = computed(() => selectedRecommendation.value?.categoryName || selectedJobProfile.value?.title || `岗位编号 ${matchStore.selectedJobId}`);
const selectedJobDescription = computed(() =>
  selectedJobProfile.value?.description || selectedRecommendation.value?.matchReason || '已选择该岗位，可直接生成匹配报告'
);

watch(
  () => matchStore.selectedJobId,
  async (jobId) => {
    if (!jobId || jobsStore.currentCategoryId === jobId) {
      return;
    }
    jobsStore.currentCategoryId = jobId;
    await jobsStore.fetchJobProfile(jobId).catch(() => null);
  }
);

onMounted(async () => {
  if (!profileStore.history.length) {
    await profileStore.fetchHistory().catch(() => null);
  }

  const routeProfileId = route.query.profileId;
  if (typeof routeProfileId === 'string' && routeProfileId) {
    await profileStore.fetchProfileDetail(routeProfileId).catch(() => null);
  } else if (currentProfileId.value && profileStore.selectedProfileId !== currentProfileId.value) {
    await profileStore.fetchProfileDetail(currentProfileId.value).catch(() => null);
  }

  const routeJobId = route.query.jobId;
  if (typeof routeJobId === 'string' && routeJobId) {
    await selectTargetJob(routeJobId);
  }
});

async function selectTargetJob(categoryId: string) {
  matchStore.selectJob(categoryId);
  if (jobsStore.currentCategoryId !== categoryId) {
    jobsStore.currentCategoryId = categoryId;
    await jobsStore.fetchJobProfile(categoryId).catch(() => null);
  }
}

async function runRecommend() {
  if (!currentProfileId.value) {
    ElMessage.warning('请先生成学生能力画像');
    return;
  }

  if (!profileStore.detail) {
    await profileStore.fetchProfileDetail(currentProfileId.value).catch(() => null);
  }

  await matchStore.recommend(currentProfileId.value);
  if (matchStore.selectedJobId) {
    await selectTargetJob(matchStore.selectedJobId);
  }
  ElMessage.success('岗位推荐已更新');
}

async function generateAndOpenReport() {
  if (!matchStore.selectedJobId) {
    ElMessage.warning('请先选择一个目标岗位');
    return;
  }

  if (!currentProfileId.value) {
    ElMessage.warning('请先生成学生能力画像');
    return;
  }

  try {
    const result = await reportStore.generateReport(currentProfileId.value, matchStore.selectedJobId);
    await reportStore.fetchReport(result.reportId);
    ElMessage.success('报告已生成，正在进入详情页');
    router.push({
      path: '/report',
      query: {
        reportId: result.reportId
      }
    });
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '生成报告失败');
  }
}
</script>

<style scoped lang="scss">
.section-copy {
  color: var(--text-muted);
  line-height: 1.7;
  margin: 0 0 16px;
}

.actions {
  display: flex;
  gap: 12px;
  margin: 20px 0 14px;
  flex-wrap: wrap;
}

.check-list {
  margin: 0;
  padding: 0;
  display: grid;
  gap: 1px;
  line-height: 1.8;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
  list-style: none;
}

.check-list li {
  color: var(--muted);
  padding: 12px 14px 12px 34px;
  background: color-mix(in srgb, var(--bg-elevated) 76%, transparent 24%);
  position: relative;
}

.check-list li::before {
  content: "";
  position: absolute;
  left: 14px;
  top: 20px;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--line-strong);
}

.check-list li.ready {
  color: var(--primary);
}

.check-list li.ready::before {
  background: var(--accent);
  box-shadow: 0 0 12px color-mix(in srgb, var(--accent) 46%, transparent 54%);
}

.selected-job-section,
.recommendation-section,
.match-empty {
  margin-top: 24px;
}

.selected-job-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--primary) 34%, var(--line));
  border-radius: var(--radius-md);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--primary) 12%, transparent), transparent 60%),
    color-mix(in srgb, var(--bg-elevated) 84%, transparent 16%);
}

.selected-job-card__label {
  color: var(--primary);
  font-size: 12px;
  font-weight: 800;
}

.selected-job-card h3 {
  margin: 8px 0;
  color: var(--text-strong);
  font-size: 24px;
}

.selected-job-card p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.7;
}

.selected-job-card__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.recommendation-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.recommendation-card {
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  padding: 18px;
  display: grid;
  gap: 12px;
  cursor: pointer;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--primary) 12%, transparent), transparent 62%),
    color-mix(in srgb, var(--bg-elevated) 84%, transparent 16%);
  transition:
    transform var(--motion-base),
    border-color var(--motion-base),
    box-shadow var(--motion-base);
}

.recommendation-card:hover,
.recommendation-card:focus-visible {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--primary) 52%, var(--line));
  box-shadow: var(--shadow-soft);
  outline: none;
}

.recommendation-card--active {
  border-color: color-mix(in srgb, var(--accent) 66%, var(--line));
  box-shadow: 0 22px 56px color-mix(in srgb, var(--accent) 18%, transparent);
}

.recommendation-card__rank {
  width: fit-content;
  border-radius: var(--radius-sm);
  padding: 5px 10px;
  color: var(--primary);
  background: color-mix(in srgb, var(--primary) 14%, transparent);
  font-size: 12px;
  font-weight: 800;
}

.recommendation-card h3 {
  margin: 0;
  font-size: 20px;
}

.recommendation-card p {
  margin: 0;
  color: var(--text-muted);
  line-height: 1.8;
}

.recommendation-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--text-muted);
  font-size: 13px;
}

@media (max-width: 960px) {
  .recommendation-grid,
  .selected-job-card {
    grid-template-columns: 1fr;
  }

  .selected-job-card__actions {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .actions,
  .recommendation-card__footer,
  .selected-job-card__actions {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
