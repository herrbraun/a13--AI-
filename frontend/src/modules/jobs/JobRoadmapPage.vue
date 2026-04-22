<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ jobsStore.profile?.title ?? jobsStore.currentCategory?.title ?? '岗位详情看板' }}</h1>
        <p class="page-subtitle">{{ jobsStore.profile?.description ?? '加载中...' }}</p>
      </div>
      <div class="page-header__actions">
        <div class="status-pill">在招岗位 {{ jobsStore.currentCategory?.activePostingsCount ?? jobsStore.postingsTotal }}</div>
        <el-button @click="router.push('/jobs')">返回岗位大厅</el-button>
      </div>
    </div>

    <div class="job-board">
      <div class="job-board__main">
        <section class="section-card">
          <div class="card-head">
            <div>
              <h2 class="section-title">岗位画像</h2>
            </div>
            <div class="tag-list">
              <span v-for="tag in jobsStore.currentCategory?.tags ?? []" :key="tag" class="tag">{{ tag }}</span>
            </div>
          </div>

          <template v-if="jobsStore.profile">
            <div class="profile-layout">
              <JobProfileRadar :scores="jobsStore.profile.radarScores" />
              <div class="profile-insight">
                <div class="profile-callout">
                  <span class="status-pill">AI 摘要</span>
                  <p>{{ jobsStore.profile.aiSummary }}</p>
                </div>

                <div class="detail-group">
                  <h3>核心技术</h3>
                  <div class="tag-list">
                    <span v-for="item in jobsStore.profile.details.technicalSkills" :key="item" class="tag">{{ item }}</span>
                  </div>
                </div>

                <div class="detail-group detail-group--columns">
                  <div>
                    <h3>证书建议</h3>
                    <ul class="detail-list">
                      <li v-for="item in jobsStore.profile.details.certificates" :key="item">{{ item }}</li>
                    </ul>
                  </div>
                  <div>
                    <h3>学习重点</h3>
                    <ul class="detail-list">
                      <li v-for="item in jobsStore.profile.details.learningRequirements" :key="item">{{ item }}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </template>
          <el-skeleton v-else :rows="8" animated />
        </section>

        <section class="section-card">
          <div class="card-head">
            <div>
              <h2 class="section-title">职业图谱</h2>
            </div>
          </div>

          <JobGraphView v-if="jobsStore.graph" :nodes="jobsStore.graph.nodes" :edges="jobsStore.graph.edges" />
          <el-skeleton v-else :rows="6" animated />
        </section>
      </div>

      <section class="section-card postings-panel">
        <div class="card-head">
          <div>
            <h2 class="section-title">招聘列表</h2>
          </div>
          <div class="status-pill">共 {{ jobsStore.postingsTotal }} 条</div>
        </div>

        <div v-if="jobsStore.postings.length" class="posting-list">
          <article v-for="posting in jobsStore.postings" :key="posting.id" class="posting-card">
            <div class="posting-card__head">
              <div>
                <h3>{{ posting.title }}</h3>
                <div class="soft-text">{{ posting.companyName }} · {{ posting.location }}</div>
              </div>
              <strong>{{ posting.salaryRange }}</strong>
            </div>
            <div class="posting-card__meta">
              <span>{{ posting.industry }}</span>
              <span>{{ posting.companyType ?? '企业性质待补充' }}</span>
              <span>{{ posting.companySize }}</span>
            </div>
            <p>{{ posting.jobDescription }}</p>
            <div class="posting-card__company">
              <div class="soft-text">公司简介</div>
              <p>{{ posting.companyDescription }}</p>
            </div>
            <div class="posting-card__foot">
              <span class="soft-text">岗位编号 {{ posting.jobCode }}</span>
              <el-button text type="primary" @click="router.push({ path: '/match', query: { jobId: jobsStore.currentCategoryId } })">用于匹配</el-button>
            </div>
          </article>
        </div>
        <el-empty v-else description="暂无招聘列表" />

        <div class="pagination">
          <el-pagination
            v-model:current-page="jobsStore.postingsPage"
            background
            layout="prev, pager, next"
            :page-size="jobsStore.postingsLimit"
            :total="jobsStore.postingsTotal"
            @current-change="refreshPostings"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import JobGraphView from './JobGraphView.vue';
import JobProfileRadar from './JobProfileRadar.vue';
import { useJobsStore } from '@/stores/jobs';

const route = useRoute();
const router = useRouter();
const jobsStore = useJobsStore();

async function loadDashboard(categoryId: string) {
  if (!jobsStore.list.length) {
    await jobsStore.fetchJobs();
  }
  await jobsStore.fetchJobDashboard(categoryId);
}

async function refreshPostings() {
  if (jobsStore.currentCategoryId) {
    await jobsStore.fetchJobPostings(jobsStore.currentCategoryId);
  }
}

onMounted(async () => {
  jobsStore.resetJobDashboard();
  await loadDashboard(String(route.params.jobId));
});

watch(
  () => route.params.jobId,
  async (jobId, previousJobId) => {
    if (typeof jobId === 'string' && jobId !== previousJobId) {
      jobsStore.resetJobDashboard();
      await loadDashboard(jobId);
    }
  }
);
</script>

<style scoped lang="scss">
.job-board {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(320px, 0.9fr);
  align-items: start;
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.job-board > .section-card,
.job-board__main > .section-card {
  border: 0;
  border-radius: 0;
}

.job-board__main {
  display: grid;
  gap: 1px;
  background: var(--line);
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 18px;
}

.profile-layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.9fr) minmax(0, 1.1fr);
  gap: 1px;
  align-items: start;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.profile-layout > * {
  min-height: 100%;
  padding: 16px;
  background: color-mix(in srgb, var(--bg-elevated) 72%, transparent 28%);
}

.profile-insight {
  display: grid;
  gap: 16px;
}

.profile-callout {
  padding: 18px 20px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: linear-gradient(180deg, color-mix(in srgb, var(--bg-elevated) 84%, transparent 16%), color-mix(in srgb, var(--primary) 8%, transparent 92%));
  box-shadow: none;
}

.profile-callout p {
  margin: 14px 0 0;
  color: var(--muted);
  line-height: 1.8;
}

.detail-group h3 {
  margin: 0 0 12px;
  font-size: 15px;
  color: var(--text-strong);
}

.detail-group--columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.detail-group--columns > div {
  padding: 16px;
  background: color-mix(in srgb, var(--bg-elevated) 76%, transparent 24%);
}

.detail-list {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
  display: grid;
  gap: 10px;
  line-height: 1.7;
}

.postings-panel {
  display: grid;
  grid-template-rows: auto 1fr auto;
  align-self: start;
}

.posting-list {
  display: grid;
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.posting-card {
  padding: 18px;
  border-radius: 0;
  border: 0;
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
  transition: background var(--transition-base), box-shadow var(--transition-base);
}

.posting-card:hover {
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 10%, transparent 90%), transparent 62%),
    color-mix(in srgb, var(--bg-elevated) 88%, transparent 12%);
  box-shadow: inset 2px 0 0 var(--primary);
}

.posting-card__head,
.posting-card__meta,
.posting-card__foot {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.posting-card__head h3,
.posting-card p {
  margin: 0;
}

.posting-card__head h3 {
  font-size: 18px;
  color: var(--text-strong);
}

.posting-card__meta {
  margin: 12px 0;
  color: var(--muted);
  font-size: 13px;
}

.posting-card p {
  color: var(--muted);
  line-height: 1.8;
  white-space: pre-line;
}

.posting-card__company {
  margin-top: 12px;
}

.posting-card__company .soft-text {
  margin-bottom: 6px;
}

.posting-card__foot {
  margin-top: 14px;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 18px;
}

@media (max-width: 1100px) {
  .job-board,
  .profile-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .card-head,
  .detail-group--columns {
    grid-template-columns: 1fr;
    display: grid;
  }

  .pagination {
    justify-content: center;
  }
}
</style>
