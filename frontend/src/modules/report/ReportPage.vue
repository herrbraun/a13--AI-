<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">职业规划报告中心</h1>
        <p class="page-subtitle">报告编辑、导出、AI 润色</p>
      </div>
      <div class="page-header__actions">
        <div class="status-pill">{{ pageDirty ? '报告待保存' : '报告已同步' }}</div>
        <div v-if="activeReportId" class="status-pill">报告编号 {{ activeReportId }}</div>
      </div>
    </div>

    <div class="report-layout">
      <aside class="section-card history-panel">
        <div class="history-panel__head">
          <div>
            <h2 class="section-title">历史报告</h2>
          </div>
          <el-button type="primary" plain @click="router.push('/match')">新建报告</el-button>
        </div>

        <el-alert
          v-if="reportStore.historyErrorMessage"
          class="history-panel__alert"
          :title="reportStore.historyErrorMessage"
          type="error"
          :closable="false"
          show-icon
        />

        <el-skeleton v-if="reportStore.historyState === 'loading' && !reportStore.history.length" :rows="6" animated />

        <el-empty
          v-else-if="!reportStore.history.length"
          description="暂无报告"
        >
          <el-button type="primary" @click="router.push('/match')">前往人岗匹配</el-button>
        </el-empty>

        <div v-else class="history-list">
          <button
            v-for="item in reportStore.history"
            :key="item.reportId"
            type="button"
            class="history-item"
            :class="{ 'history-item--active': item.reportId === activeReportId }"
            @click="openReport(item.reportId)"
          >
            <div class="history-item__head">
              <strong>{{ item.reportName }}</strong>
              <span class="history-item__score">{{ item.overallScore }} 分</span>
            </div>
            <div class="history-item__meta">{{ item.targetCategoryName }}</div>
            <div class="history-item__time">{{ item.createdAt }}</div>
          </button>
        </div>

        <div v-if="reportStore.historyTotal > reportStore.historyLimit" class="history-pagination">
          <el-pagination
            layout="prev, pager, next"
            :current-page="reportStore.historyPage"
            :page-size="reportStore.historyLimit"
            :total="reportStore.historyTotal"
            background
            small
            @current-change="handleHistoryPageChange"
          />
        </div>
      </aside>

      <section class="report-main">
        <el-empty v-if="!activeReportId && !editableReport" description="暂无报告">
          <el-button type="primary" @click="router.push('/match')">前往人岗匹配</el-button>
        </el-empty>

        <el-skeleton v-else-if="reportStore.reportState === 'loading' && !editableReport" :rows="10" animated />

        <template v-else-if="editableReport">
          <el-alert
            v-if="reportStore.reportErrorMessage"
            class="page-alert"
            :title="reportStore.reportErrorMessage"
            type="error"
            :closable="false"
            show-icon
          />

          <el-alert
            v-if="!editableReport.targetCategoryId"
            class="page-alert"
            title="当前报告缺少目标岗位编号"
            description="最终版详情接口未返回 target_category_id，保存接口又要求该字段。为避免发送空 ID，请重新从匹配页生成报告后再编辑保存。"
            type="warning"
            :closable="false"
            show-icon
          />

          <div class="actions">
            <el-button
              type="primary"
              :disabled="!editableReport.targetCategoryId"
              :loading="reportStore.reportState === 'loading'"
              @click="saveReport"
            >
              保存当前报告
            </el-button>
            <el-button :loading="reportStore.reportState === 'loading'" @click="reloadReport">重新拉取详情</el-button>
            <el-button :disabled="!editableReport" @click="exportReportPdf">导出 PDF</el-button>
            <el-button @click="router.push('/match')">返回匹配分析</el-button>
          </div>

          <section class="section-card completeness-card">
            <div class="section-head">
              <div>
                <h2 class="section-title">报告完整性检查</h2>
                
              </div>
              <div class="completeness-score">{{ completedChecklistCount }}/{{ reportCompletenessChecklist.length }}</div>
            </div>
            <div class="checklist-grid">
              <article
                v-for="item in reportCompletenessChecklist"
                :key="item.key"
                class="checklist-item"
                :class="{ 'checklist-item--done': item.done }"
              >
                <span class="checklist-item__mark">{{ item.done ? '✓' : '!' }}</span>
                <div>
                  <strong>{{ item.label }}</strong>
                  <p>{{ item.description }}</p>
                </div>
              </article>
            </div>
          </section>

          <div class="metric-grid report-metrics">
            <div class="metric-card">
              <div class="metric-card__label">综合匹配度</div>
              <div class="metric-card__value">{{ editableReport.matchAnalysis.overallScore }}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card__label">目标岗位编号</div>
              <div class="metric-card__value report-metrics__value">{{ editableReport.targetCategoryId || '待补充' }}</div>
            </div>
          </div>

          <section class="section-card report-job-graph">
            <div class="section-head">
              <div>
                <h2 class="section-title">岗位晋升与水平转岗图</h2>
                <p class="section-copy">基于目标岗位的晋升路径与可转岗方向</p>
              </div>
              <el-button
                text
                :disabled="!editableReport.targetCategoryId || reportJobGraphState === 'loading'"
                @click="loadReportJobGraph(editableReport.targetCategoryId)"
              >
                刷新图谱
              </el-button>
            </div>
            <el-alert
              v-if="reportJobGraphError"
              class="page-alert"
              :title="reportJobGraphError"
              type="warning"
              :closable="false"
              show-icon
            />
            <el-skeleton v-if="reportJobGraphState === 'loading'" :rows="6" animated />
            <JobGraphView
              v-else-if="reportJobGraph"
              :nodes="reportJobGraph.nodes"
              :edges="reportJobGraph.edges"
            />
            <el-empty v-else description="暂无岗位晋升与转岗图谱" />
          </section>

          <div class="two-column">
            <section class="section-card">
              <div class="section-head">
                <h2 class="section-title">四维匹配分析</h2>
                <el-button text @click="dimensionEditing = !dimensionEditing">
                  {{ dimensionEditing ? '完成编辑' : '编辑四维匹配' }}
                </el-button>
              </div>
              <div class="dimension-grid">
                <article v-for="item in dimensionCards" :key="item.key" class="dimension-card">
                  <div class="dimension-card__head">
                    <strong>{{ item.label }}</strong>
                    <el-input-number v-model="item.model.score" :min="0" :max="100" :disabled="!dimensionEditing" />
                  </div>
                  <el-input v-model="item.model.analysis" type="textarea" :rows="4" :readonly="!dimensionEditing" placeholder="填写该维度的优势与契合分析" />
                  <el-input v-model="item.model.gap" type="textarea" :rows="4" :readonly="!dimensionEditing" placeholder="填写该维度的差距与不足" />
                </article>
              </div>
            </section>

            <section class="section-card">
              <div class="section-head">
                <h2 class="section-title">职业路径</h2>
                <el-button text @click="appendCareerPath">新增阶段</el-button>
              </div>
              <div class="path-list">
                <article v-for="(item, index) in editableReport.careerPath" :key="`${item.stageEnum}-${index}`" class="path-card">
                  <div class="path-card__head">
                    <strong>阶段 {{ index + 1 }}</strong>
                    <el-button text type="danger" @click="editableReport.careerPath.splice(index, 1)">删除</el-button>
                  </div>
                  <div class="path-grid">
                    <el-select v-model="item.stageEnum" placeholder="阶段枚举">
                      <el-option v-for="option in stageOptions" :key="option" :label="option" :value="option" />
                    </el-select>
                    <el-input v-model="item.stageName" placeholder="阶段名称" />
                    <el-input v-model="item.timeline" placeholder="时间范围" />
                  </div>
                  <el-input v-model="item.coreObjective" type="textarea" :rows="4" placeholder="核心目标" />
                </article>
              </div>
            </section>
          </div>

          <div class="two-column">
            <section class="section-card">
              <div class="section-head">
                <h2 class="section-title">行动计划</h2>
                <el-button
                  type="primary"
                  plain
                  :loading="reportStore.reportState === 'loading'"
                  @click="polishActionPlan"
                >
                  AI 润色行动计划
                </el-button>
              </div>

              <el-alert
                v-if="polishAlert"
                class="page-alert"
                :title="polishAlert.title"
                :description="polishAlert.description"
                :type="polishAlert.type"
                :closable="false"
                show-icon
              />

              <h2 class="section-title">短期行动计划</h2>
              <EditableTagList
                :items="editableReport.actionPlan.shortTerm"
                placeholder="补充短期行动项"
                @add="editableReport.actionPlan.shortTerm.push($event)"
                @remove="editableReport.actionPlan.shortTerm.splice($event, 1)"
              />

              <h2 class="section-title">中期行动计划</h2>
              <EditableTagList
                :items="editableReport.actionPlan.midTerm"
                placeholder="补充中期行动项"
                @add="editableReport.actionPlan.midTerm.push($event)"
                @remove="editableReport.actionPlan.midTerm.splice($event, 1)"
              />
            </section>

            <section class="section-card">
              <h2 class="section-title">评估指标</h2>
              <EditableTagList
                :items="editableReport.actionPlan.evaluationMetrics"
                placeholder="补充评估指标"
                @add="editableReport.actionPlan.evaluationMetrics.push($event)"
                @remove="editableReport.actionPlan.evaluationMetrics.splice($event, 1)"
              />
            </section>
          </div>
        </template>
      </section>
    </div>

    <section v-if="editableReport" ref="printReportRef" class="print-report">
      <section class="print-cover">
        <p class="print-cover__eyebrow">职业规划报告</p>
        <h1>{{ reportPrintName }}</h1>
        <div class="print-cover__summary">
          <div>
            <span>目标岗位</span>
            <strong>{{ printTargetName }}</strong>
          </div>
          <div>
            <span>综合匹配度</span>
            <strong>{{ editableReport.matchAnalysis.overallScore }} 分</strong>
          </div>
          <div>
            <span>报告完整度</span>
            <strong>{{ completedChecklistCount }}/{{ reportCompletenessChecklist.length }}</strong>
          </div>
        </div>
        <div class="print-cover__grid">
          <article>
            <h2>核心优势</h2>
            <ul>
              <li v-for="item in printStrengths" :key="`print-strength-${item}`">{{ item }}</li>
            </ul>
          </article>
          <article>
            <h2>主要短板</h2>
            <ul>
              <li v-for="item in printGaps" :key="`print-gap-${item}`">{{ item }}</li>
            </ul>
          </article>
        </div>
        <article class="print-cover__path">
          <h2>推荐路径</h2>
          <p>{{ printCareerPathSummary }}</p>
        </article>
      </section>

      <header class="print-report__header">
        <p>职业规划报告</p>
        <h1>{{ reportPrintName }}</h1>
        <div class="print-report__meta">
          <span>报告编号：{{ editableReport.reportId }}</span>
          <span>目标岗位编号：{{ editableReport.targetCategoryId || '待补充' }}</span>
          <span>综合匹配度：{{ editableReport.matchAnalysis.overallScore }} 分</span>
        </div>
      </header>

      <section class="print-section">
        <h2>四维匹配分析</h2>
        <article v-for="item in printDimensionCards" :key="item.key" class="print-card">
          <div class="print-card__head">
            <strong>{{ item.label }}</strong>
            <span>{{ item.model.score }} 分</span>
          </div>
          <p><strong>分析：</strong>{{ item.model.analysis }}</p>
          <p><strong>差距：</strong>{{ item.model.gap }}</p>
        </article>
      </section>

      <section v-if="reportJobGraph" class="print-section">
        <h2>岗位晋升与水平转岗图</h2>
        <JobGraphView :nodes="reportJobGraph.nodes" :edges="reportJobGraph.edges" />
      </section>

      <section class="print-section">
        <h2>职业路径</h2>
        <article v-for="(item, index) in editableReport.careerPath" :key="`print-path-${index}`" class="print-card">
          <div class="print-card__head">
            <strong>阶段 {{ index + 1 }}：{{ item.stageName }}</strong>
            <span>{{ item.stageEnum }} / {{ item.timeline }}</span>
          </div>
          <p>{{ item.coreObjective }}</p>
        </article>
      </section>

      <section class="print-section">
        <h2>行动计划</h2>
        <div class="print-columns">
          <div>
            <h3>短期行动计划</h3>
            <ul>
              <li v-for="item in editableReport.actionPlan.shortTerm" :key="`print-short-${item}`">{{ item }}</li>
            </ul>
          </div>
          <div>
            <h3>中期行动计划</h3>
            <ul>
              <li v-for="item in editableReport.actionPlan.midTerm" :key="`print-mid-${item}`">{{ item }}</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="print-section">
        <h2>评估指标</h2>
        <ul>
          <li v-for="item in editableReport.actionPlan.evaluationMetrics" :key="`print-metric-${item}`">{{ item }}</li>
        </ul>
      </section>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import EditableTagList from '@/components/EditableTagList.vue';
import JobGraphView from '@/modules/jobs/JobGraphView.vue';
import { careerService } from '@/services';
import { useReportStore } from '@/stores/report';
import type { AsyncState, JobGraph, ReportDetail, ReportDimensionAnalysis, ReportPolishResult, ReportStageEnum } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const reportStore = useReportStore();
const syncing = ref(true);
const pageDirty = ref(false);
const editableReport = ref<ReportDetail | null>(null);
const dimensionEditing = ref(false);
const printReportRef = ref<HTMLElement | null>(null);
const reportJobGraph = ref<JobGraph | null>(null);
const reportJobGraphState = ref<AsyncState>('idle');
const reportJobGraphError = ref('');
const stageOptions: ReportStageEnum[] = ['ENTRY', 'SENIOR', 'EXPERT'];

const activeReportId = computed(() => {
  const routeReportId = route.query.reportId;
  if (typeof routeReportId === 'string' && routeReportId) {
    return routeReportId;
  }
  return reportStore.currentReportId || '';
});

const activeHistoryItem = computed(() =>
  reportStore.history.find((item) => item.reportId === activeReportId.value) ?? null
);

const reportPrintName = computed(() =>
  activeHistoryItem.value?.reportName || (activeReportId.value ? `职业规划报告-${activeReportId.value}` : '职业规划报告')
);

const dimensionCards = computed(() => {
  if (!editableReport.value) {
    return [];
  }

  return [
    {
      key: 'basicRequirements',
      label: '基础要求',
      model: editableReport.value.matchAnalysis.dimensions.basicRequirements
    },
    {
      key: 'professionalSkills',
      label: '职业技能',
      model: editableReport.value.matchAnalysis.dimensions.professionalSkills
    },
    {
      key: 'professionalQuality',
      label: '职业素养',
      model: editableReport.value.matchAnalysis.dimensions.professionalQuality
    },
    {
      key: 'developmentPotential',
      label: '发展潜力',
      model: editableReport.value.matchAnalysis.dimensions.developmentPotential
    }
  ] as Array<{
    key: string;
    label: string;
    model: ReportDimensionAnalysis;
  }>;
});

const printDimensionCards = computed(() => {
  if (!editableReport.value) {
    return [];
  }

  return [
    {
      key: 'basicRequirements',
      label: '基础要求',
      model: editableReport.value.matchAnalysis.dimensions.basicRequirements
    },
    {
      key: 'professionalSkills',
      label: '职业技能',
      model: editableReport.value.matchAnalysis.dimensions.professionalSkills
    },
    {
      key: 'professionalQuality',
      label: '职业素养',
      model: editableReport.value.matchAnalysis.dimensions.professionalQuality
    },
    {
      key: 'developmentPotential',
      label: '发展潜力',
      model: editableReport.value.matchAnalysis.dimensions.developmentPotential
    }
  ] as Array<{
    key: string;
    label: string;
    model: ReportDimensionAnalysis;
  }>;
});

const reportCompletenessChecklist = computed(() => {
  if (!editableReport.value) {
    return [];
  }

  const dimensions = editableReport.value.matchAnalysis.dimensions;
  return [
    {
      key: 'match-analysis',
      label: '人岗匹配四维分析',
      description: '包含基础要求、职业技能、职业素养、发展潜力四个维度',
      done: printDimensionCards.value.every((item) => hasDimensionContent(item.model))
    },
    {
      key: 'job-graph',
      label: '岗位晋升与水平转岗图',
      description: '展示目标岗位的垂直晋升路径和水平转岗方向',
      done: Boolean(reportJobGraph.value?.nodes.length && reportJobGraph.value?.edges.length)
    },
    {
      key: 'career-path',
      label: '职业目标与路径规划',
      description: '包含分阶段目标、阶段名称、时间范围和核心目标',
      done: editableReport.value.careerPath.some((item) => Boolean(item.stageName.trim() && item.timeline.trim() && item.coreObjective.trim()))
    },
    {
      key: 'action-plan',
      label: '短期与中期行动计划',
      description: '包含学习路径、实践安排和阶段性成长建议',
      done: editableReport.value.actionPlan.shortTerm.length > 0 && editableReport.value.actionPlan.midTerm.length > 0
    },
    {
      key: 'evaluation-metrics',
      label: '评估周期与指标',
      description: '提供可追踪的评估指标，用于动态调整计划',
      done: editableReport.value.actionPlan.evaluationMetrics.length > 0
    },
    {
      key: 'editable-exportable',
      label: '可编辑与一键导出',
      description: '支持手动编辑、保存、AI 润色和导出 PDF',
      done: Boolean(activeReportId.value && dimensions)
    }
  ];
});

const completedChecklistCount = computed(() => reportCompletenessChecklist.value.filter((item) => item.done).length);

const printTargetName = computed(() => activeHistoryItem.value?.targetCategoryName || editableReport.value?.targetCategoryId || '待补充');

const printStrengths = computed(() => {
  const cards = [...printDimensionCards.value].sort((a, b) => b.model.score - a.model.score);
  const strengths = cards
    .filter((item) => item.model.score >= 70)
    .slice(0, 3)
    .map((item) => `${item.label}：${summarizeText(item.model.analysis)}`);
  return strengths.length ? strengths : ['已形成完整的人岗匹配分析，可结合目标岗位继续补充优势证据'];
});

const printGaps = computed(() => {
  const cards = [...printDimensionCards.value].sort((a, b) => a.model.score - b.model.score);
  const gaps = cards
    .filter((item) => item.model.score < 85 || item.model.gap.trim())
    .slice(0, 3)
    .map((item) => `${item.label}：${summarizeText(item.model.gap || item.model.analysis)}`);
  return gaps.length ? gaps : ['当前主要模块已较完整，可结合最新岗位要求持续迭代'];
});

const printCareerPathSummary = computed(() => {
  const names = editableReport.value?.careerPath.map((item) => item.stageName.trim()).filter(Boolean) ?? [];
  return names.length ? names.join(' → ') : '待补充职业阶段路径';
});

const polishAlert = computed(() => {
  const result = reportStore.modulePolishResult;
  if (!result) {
    return null;
  }

  if (result.isComplete) {
    return {
      title: `AI 已完成行动计划润色，完整度 ${result.completeScore}`,
      description: result.completeMessage || '润色结果已应用到当前编辑区，可继续校对后保存到服务端。',
      type: 'success' as const
    };
  }

  return {
    title: `AI 已完成润色并给出补充建议，完整度 ${result.completeScore}`,
    description: [result.completeMessage, ...result.missingFeedback].filter(Boolean).join('；') || '当前内容仍可继续补充细节。',
    type: 'warning' as const
  };
});

watch(
  () => reportStore.reportDetail,
  (detail) => {
    syncing.value = true;
    editableReport.value = detail ? cloneReport(detail) : null;
    dimensionEditing.value = false;
    pageDirty.value = false;
    queueMicrotask(() => {
      syncing.value = false;
    });
  },
  { immediate: true, deep: true }
);

watch(
  editableReport,
  () => {
    if (syncing.value || !editableReport.value) {
      return;
    }
    pageDirty.value = true;
  },
  { deep: true }
);

watch(
  () => editableReport.value?.targetCategoryId,
  async (targetCategoryId) => {
    if (!targetCategoryId) {
      reportJobGraph.value = null;
      reportJobGraphState.value = 'idle';
      reportJobGraphError.value = '';
      return;
    }

    await loadReportJobGraph(targetCategoryId);
  },
  { immediate: true }
);

watch(
  () => route.query.reportId,
  async (reportId, previous) => {
    if (typeof reportId === 'string' && reportId && reportId !== previous) {
      await loadReport(reportId);
    }
  }
);

onMounted(async () => {
  await loadHistory();

  if (activeReportId.value) {
    await loadReport(activeReportId.value);
    return;
  }

  const latestReportId = reportStore.history[0]?.reportId;
  if (latestReportId) {
    await router.replace({
      path: '/report',
      query: {
        reportId: latestReportId
      }
    });
  }
});

function cloneReport(report: ReportDetail) {
  return JSON.parse(JSON.stringify(report)) as ReportDetail;
}

function normalizeStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return [value.trim()];
  }
  return [];
}

function applyPolishedActionPlan(result: ReportPolishResult) {
  if (!editableReport.value) {
    return false;
  }

  const polished = result.polishedContent;
  const shortTerm = normalizeStringArray(polished.short_term ?? polished.shortTerm);
  const midTerm = normalizeStringArray(polished.mid_term ?? polished.midTerm);
  const evaluationMetrics = normalizeStringArray(polished.evaluation_metrics ?? polished.evaluationMetrics);

  const hasAnyUpdate = shortTerm.length || midTerm.length || evaluationMetrics.length;
  if (!hasAnyUpdate) {
    return false;
  }

  editableReport.value.actionPlan = {
    shortTerm: shortTerm.length ? shortTerm : editableReport.value.actionPlan.shortTerm,
    midTerm: midTerm.length ? midTerm : editableReport.value.actionPlan.midTerm,
    evaluationMetrics: evaluationMetrics.length ? evaluationMetrics : editableReport.value.actionPlan.evaluationMetrics
  };
  return true;
}

async function loadHistory(page = reportStore.historyPage) {
  try {
    await reportStore.fetchReportHistory(page, reportStore.historyLimit);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '获取报告历史失败');
  }
}

async function loadReport(reportId: string) {
  try {
    await reportStore.fetchReport(reportId);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '获取报告详情失败');
  }
}

async function loadReportJobGraph(targetCategoryId: string) {
  reportJobGraphState.value = 'loading';
  reportJobGraphError.value = '';
  try {
    reportJobGraph.value = await careerService.getJobGraph(targetCategoryId);
    reportJobGraphState.value = 'success';
  } catch (error) {
    reportJobGraph.value = null;
    reportJobGraphState.value = 'error';
    reportJobGraphError.value = error instanceof Error ? error.message : '获取岗位晋升与转岗图失败';
  }
}

async function openReport(reportId: string) {
  if (reportId === activeReportId.value) {
    return;
  }

  await router.push({
    path: '/report',
    query: {
      reportId
    }
  });
}

async function handleHistoryPageChange(page: number) {
  await loadHistory(page);
}

async function reloadReport() {
  if (!activeReportId.value) {
    return;
  }
  await loadReport(activeReportId.value);
  await loadHistory(reportStore.historyPage);
  ElMessage.success('报告详情已刷新');
}

async function saveReport() {
  if (!editableReport.value) {
    return;
  }
  try {
    await reportStore.updateReportDetail(editableReport.value);
    pageDirty.value = false;
    ElMessage.success('报告已保存到服务端');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存报告失败');
  }
}

function exportReportPdf() {
  if (!editableReport.value || !printReportRef.value) {
    return;
  }

  const title = sanitizeFilename(reportPrintName.value);
  const documentHtml = buildPrintDocument(title, printReportRef.value.innerHTML);
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed';
  frame.style.right = '0';
  frame.style.bottom = '0';
  frame.style.width = '0';
  frame.style.height = '0';
  frame.style.border = '0';
  frame.style.opacity = '0';
  frame.setAttribute('aria-hidden', 'true');
  document.body.appendChild(frame);

  const frameWindow = frame.contentWindow;
  if (!frameWindow) {
    frame.remove();
    window.print();
    return;
  }

  frameWindow.document.open();
  frameWindow.document.write(documentHtml);
  frameWindow.document.close();

  const cleanup = () => {
    window.setTimeout(() => {
      frame.remove();
    }, 300);
  };

  frame.onload = () => {
    window.setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
      cleanup();
    }, 150);
  };
}

function buildPrintDocument(title: string, content: string) {
  const styles = `
    @page {
      size: A4;
      margin: 14mm;
    }

    * {
      box-sizing: border-box;
    }

    html,
    body {
      margin: 0;
      padding: 0;
      background: #fff;
      color: #000;
      font-family: "Microsoft YaHei", "PingFang SC", "Helvetica Neue", Arial, sans-serif;
      font-weight: 500;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      padding: 0;
    }

    .print-report,
    .print-report * {
      color: #000 !important;
      -webkit-text-fill-color: #000 !important;
      opacity: 1 !important;
      filter: none !important;
      text-shadow: none !important;
      box-shadow: none !important;
      background-image: none !important;
      scrollbar-width: none !important;
      overflow: visible !important;
    }

    .print-report *::-webkit-scrollbar {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
    }

    .print-report {
      display: block !important;
      font-size: 13px;
      line-height: 1.65;
      background: #fff !important;
    }

    .print-cover,
    .print-report__header,
    .print-section,
    .print-card,
    .print-cover__summary > div,
    .print-cover__grid article,
    .print-cover__path,
    .map-section,
    .relation-card,
    .job-node {
      background: #fff !important;
    }

    .print-report__header,
    .print-section,
    .print-card,
    .relation-card,
    .map-section,
    .job-node,
    .print-cover__summary > div,
    .print-cover__grid article,
    .print-cover__path {
      border: 1px solid #d1d5db !important;
      border-radius: 8px;
    }

    .print-cover {
      min-height: 250mm;
      display: grid;
      align-content: center;
      gap: 24px;
      border: 0 !important;
      page-break-after: always;
      break-after: page;
    }

    .print-cover__eyebrow,
    .print-report__header p,
    .print-cover__summary span,
    .print-report__meta,
    .map-section__title,
    .relation-card__head span {
      color: #000 !important;
      font-weight: 700;
    }

    .print-cover h1,
    .print-report__header h1,
    .print-section h2,
    .print-section h3,
    .print-card__head,
    .relation-card__head,
    .job-node,
    strong {
      color: #000 !important;
    }

    .print-cover h1 {
      margin: 0;
      font-size: 34px;
      line-height: 1.2;
    }

    .print-report__header {
      border: 0 !important;
      border-bottom: 2px solid #000 !important;
      border-radius: 0;
      padding: 0 0 18px;
      margin-bottom: 22px;
    }

    .print-report__meta {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 18px;
      margin-top: 14px;
      font-size: 13px;
    }

    .print-cover__summary,
    .print-cover__grid,
    .print-columns {
      display: grid;
      gap: 14px;
    }

    .print-cover__summary {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .print-cover__grid,
    .print-columns {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .print-cover__summary > div,
    .print-cover__grid article,
    .print-cover__path,
    .print-card,
    .relation-card,
    .map-section {
      padding: 14px 16px;
      margin-bottom: 12px;
    }

    .print-section {
      border: 0 !important;
      padding: 0;
      margin: 0 0 22px;
    }

    .print-card__head,
    .relation-card__head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }

    .print-card p,
    .print-section li,
    .relation-card ul,
    .relation-card li,
    .print-cover li,
    .print-cover__path p {
      color: #000 !important;
      line-height: 1.7;
      font-weight: 500;
    }

    .print-cover ul,
    .relation-card ul,
    .print-section ul {
      margin: 8px 0 0;
      padding-left: 18px;
    }

    .relation-map {
      display: grid;
      gap: 18px;
    }

    .vertical-list,
    .horizontal-list,
    .relation-grid {
      display: grid;
      gap: 14px;
    }

    .horizontal-list {
      justify-items: center;
    }

    .vertical-path {
      display: grid;
      justify-items: center;
      gap: 0;
    }

    .horizontal-path {
      display: grid;
      grid-template-columns: minmax(120px, 180px) 96px minmax(120px, 180px);
      justify-content: center;
      align-items: center;
      gap: 0;
      width: fit-content;
      max-width: 100%;
      justify-self: center;
    }

    .job-node {
      width: min(100%, 180px);
      min-height: 46px;
      padding: 10px 14px;
      display: grid;
      place-items: center;
      text-align: center;
      line-height: 1.45;
      overflow-wrap: anywhere;
      justify-self: center;
    }

    .vertical-connector {
      min-height: 58px;
      width: 2px;
      background: #9ca3af !important;
      position: relative;
      display: grid;
      place-items: center;
    }

    .vertical-connector::after {
      content: "";
      position: absolute;
      top: -1px;
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-bottom: 8px solid #9ca3af;
    }

    .horizontal-connector {
      height: 2px;
      width: 96px;
      background: #9ca3af !important;
      position: relative;
      display: grid;
      place-items: center;
      justify-self: center;
    }

    .horizontal-connector::after {
      content: "";
      position: absolute;
      right: -1px;
      width: 0;
      height: 0;
      border-top: 6px solid transparent;
      border-bottom: 6px solid transparent;
      border-left: 8px solid #9ca3af;
    }

    .vertical-connector span,
    .horizontal-connector span {
      padding: 4px 8px;
      border: 1px solid #d1d5db !important;
      border-radius: 6px;
      background: #fff !important;
      white-space: nowrap;
    }

    @media (max-width: 900px) {
      .print-cover__summary,
      .print-cover__grid,
      .print-columns {
        grid-template-columns: 1fr;
      }
    }
  `;

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <style>${styles}</style>
  </head>
  <body>
    <main class="print-root">
      <section class="print-report">${content}</section>
    </main>
  </body>
</html>`;
}

async function polishActionPlan() {
  if (!editableReport.value || !activeReportId.value) {
    return;
  }

  try {
    const result = await reportStore.polishModule(activeReportId.value, 'action_plan', {
      short_term: editableReport.value.actionPlan.shortTerm,
      mid_term: editableReport.value.actionPlan.midTerm,
      evaluation_metrics: editableReport.value.actionPlan.evaluationMetrics
    });
    const applied = applyPolishedActionPlan(result);
    ElMessage.success(applied ? 'AI 润色结果已应用到行动计划' : 'AI 已完成检查，请查看补充建议');
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : 'AI 润色失败');
  }
}

function appendCareerPath() {
  if (!editableReport.value) {
    return;
  }
  editableReport.value.careerPath.push({
    stageEnum: 'ENTRY',
    stageName: '',
    timeline: '',
    coreObjective: ''
  });
}

function hasDimensionContent(item: ReportDimensionAnalysis) {
  return item.score > 0 && Boolean(item.analysis.trim() || item.gap.trim());
}

function summarizeText(value: string, maxLength = 42) {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return '建议继续补充具体证据和行动说明';
  }
  return normalized.length > maxLength ? `${normalized.slice(0, maxLength)}...` : normalized;
}

function sanitizeFilename(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, '-').trim() || '职业规划报告';
}
</script>

<style scoped lang="scss">
.page-header__actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.report-layout {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 1px;
  align-items: start;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.report-layout > .section-card,
.report-layout > .report-main {
  border: 0;
  border-radius: 0;
}

.history-panel {
  position: sticky;
  top: 20px;
  display: grid;
  gap: 16px;
}

.history-panel__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.history-panel__subtitle {
  margin: 6px 0 0;
  color: var(--text-muted);
  line-height: 1.6;
}

.history-panel__alert,
.page-alert {
  margin-bottom: 18px;
}

.history-list {
  display: grid;
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.history-item {
  width: 100%;
  border: 0;
  border-radius: 0;
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent 14%);
  padding: 16px;
  display: grid;
  gap: 8px;
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;
  transition:
    transform var(--motion-base),
    border-color var(--motion-base),
    box-shadow var(--motion-base),
    background-color var(--motion-base);
}

.history-item:hover,
.history-item:focus-visible {
  border-color: color-mix(in srgb, var(--primary) 50%, var(--line));
  box-shadow: inset 2px 0 0 var(--primary);
  outline: none;
}

.history-item--active {
  border-color: color-mix(in srgb, var(--primary) 56%, var(--line));
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--primary) 18%, transparent), transparent 58%),
    color-mix(in srgb, var(--bg-elevated) 90%, transparent 10%);
  box-shadow: inset 2px 0 0 var(--primary);
}

.history-item__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.history-item__score {
  color: var(--primary);
  font-weight: 700;
  white-space: nowrap;
}

.history-item__meta,
.history-item__time {
  color: var(--text-muted);
  font-size: 14px;
}

.history-pagination {
  padding-top: 8px;
}

.report-main {
  display: grid;
  gap: 20px;
  min-width: 0;
  padding: 22px;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 76%, transparent 24%), color-mix(in srgb, var(--bg-panel) 72%, transparent 28%)),
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 6%, transparent 94%), transparent 42%);
}

.actions {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.section-copy {
  margin: 6px 0 0;
  color: var(--text-muted);
  line-height: 1.7;
}

.report-metrics {
  margin-bottom: 24px;
}

.report-job-graph {
  margin-bottom: 24px;
}

.report-metrics__value {
  font-size: 18px;
}

.completeness-card {
  margin-bottom: 24px;
}

.completeness-score {
  min-width: 64px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--primary) 42%, var(--line));
  border-radius: var(--radius-sm);
  text-align: center;
  color: var(--primary);
  font-weight: 800;
  background: color-mix(in srgb, var(--primary) 10%, transparent 90%);
}

.checklist-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  margin-top: 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.checklist-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  padding: 14px;
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
}

.checklist-item__mark {
  width: 24px;
  height: 24px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  display: inline-grid;
  place-items: center;
  color: var(--text-muted);
  font-weight: 800;
}

.checklist-item--done .checklist-item__mark {
  border-color: color-mix(in srgb, var(--accent) 64%, var(--line));
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, transparent 88%);
}

.checklist-item strong {
  display: block;
  color: var(--text-primary);
}

.checklist-item p {
  margin: 6px 0 0;
  color: var(--text-muted);
  line-height: 1.6;
}

.dimension-grid,
.path-list {
  display: grid;
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.dimension-card,
.path-card {
  padding: 18px;
  border-radius: 0;
  border: 0;
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
  display: grid;
  gap: 12px;
}

.dimension-card__head,
.path-card__head,
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.path-grid {
  display: grid;
  grid-template-columns: 180px repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.print-report {
  display: none;
}

.print-report__header,
.print-section,
.print-card {
  break-inside: avoid;
  page-break-inside: avoid;
}

.print-cover {
  min-height: 250mm;
  display: grid;
  align-content: center;
  gap: 24px;
  color: #111827;
  background: #fff;
  break-after: page;
  page-break-after: always;
}

.print-cover__eyebrow {
  margin: 0;
  color: #2563eb;
  font-weight: 800;
  letter-spacing: 0;
}

.print-cover h1 {
  margin: 0;
  color: #111827;
  font-size: 34px;
  line-height: 1.2;
}

.print-cover__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.print-cover__summary div,
.print-cover__grid article,
.print-cover__path {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 16px;
  background: #fff;
}

.print-cover__summary span {
  display: block;
  margin-bottom: 8px;
  color: #6b7280;
  font-size: 12px;
}

.print-cover__summary strong {
  color: #111827;
  font-size: 18px;
}

.print-cover__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.print-cover h2 {
  margin: 0 0 10px;
  color: #111827;
  font-size: 17px;
}

.print-cover ul {
  margin: 0;
  padding-left: 18px;
}

.print-cover li,
.print-cover__path p {
  color: #1f2937;
  line-height: 1.75;
}

.print-cover__path p {
  margin: 0;
  font-weight: 700;
}

.print-report__header {
  border-bottom: 2px solid #111827;
  padding-bottom: 18px;
  margin-bottom: 22px;
}

.print-report__header p {
  margin: 0 0 8px;
  color: #4b5563;
  font-weight: 700;
}

.print-report__header h1 {
  margin: 0;
  color: #111827;
  font-size: 30px;
  line-height: 1.25;
}

.print-report__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
  margin-top: 14px;
  color: #374151;
  font-size: 13px;
}

.print-section {
  margin: 0 0 22px;
}

.print-section h2 {
  margin: 0 0 12px;
  color: #111827;
  font-size: 20px;
}

.print-section h3 {
  margin: 0 0 8px;
  color: #111827;
  font-size: 15px;
}

.print-card {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 10px;
  color: #111827;
  background: #fff;
}

.print-card__head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
  color: #111827;
}

.print-card p,
.print-section li {
  color: #1f2937;
  line-height: 1.75;
}

.print-card p {
  margin: 6px 0 0;
}

.print-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

@media (max-width: 1200px) {
  .report-layout {
    grid-template-columns: 1fr;
  }

  .history-panel {
    position: static;
  }
}

@media (max-width: 960px) {
  .path-grid {
    grid-template-columns: 1fr;
  }

  .checklist-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .actions,
  .history-panel__head,
  .history-item__head {
    flex-direction: column;
  }
}

@media print {
  :global(html),
  :global(body),
  :global(#app),
  :global(.app-shell),
  :global(.shell),
  :global(.main-shell),
  :global(.content),
  :global(.route-stage) {
    background: #fff !important;
    color: #111827 !important;
    overflow: visible !important;
  }

  :global(.topbar),
  :global(.orbital-nav),
  .page-header,
  .report-layout {
    display: none !important;
  }

  .fade-slide {
    background: #fff !important;
  }

  .print-report {
    --bg-elevated: #fff;
    --bg-panel: #fff;
    --bg-panel-strong: #fff;
    --line: #d1d5db;
    --line-strong: #6b7280;
    --primary: #2563eb;
    --accent: #059669;
    --muted: #374151;
    --text-strong: #111827;
    display: block !important;
    background: #fff !important;
    color: #000 !important;
    padding: 0;
    font-size: 13px;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .print-report,
  .print-report * {
    color: #000 !important;
    -webkit-text-fill-color: #000 !important;
    text-shadow: none !important;
    filter: none !important;
    opacity: 1 !important;
    scrollbar-width: none !important;
    background-image: none !important;
    box-shadow: none !important;
  }

  .print-report :deep(*::-webkit-scrollbar) {
    display: none !important;
    width: 0 !important;
    height: 0 !important;
  }

  .print-report :deep(*) {
    overflow: visible !important;
  }

  .print-cover,
  .print-cover *,
  .print-report__header,
  .print-report__header *,
  .print-section,
  .print-section *,
  .print-card,
  .print-card * {
    color: #000 !important;
    -webkit-text-fill-color: #000 !important;
  }

  .print-report :deep(.relation-card),
  .print-report :deep(.map-section),
  .print-report :deep(.job-node) {
    background: #fff !important;
    color: #000 !important;
    box-shadow: none !important;
  }

  .print-report :deep(.relation-card),
  .print-report :deep(.map-section),
  .print-report :deep(.job-node),
  .print-report :deep(.vertical-connector span),
  .print-report :deep(.horizontal-connector span) {
    border-color: #d1d5db !important;
  }

  .print-report :deep(.vertical-connector),
  .print-report :deep(.horizontal-connector) {
    background: #9ca3af !important;
  }

  .print-report :deep(.vertical-connector::after) {
    border-bottom-color: #9ca3af !important;
  }

  .print-report :deep(.horizontal-connector::after) {
    border-left-color: #9ca3af !important;
  }

  .print-report :deep(.vertical-connector span),
  .print-report :deep(.horizontal-connector span),
  .print-report :deep(.relation-card__head span),
  .print-report :deep(.relation-card ul),
  .print-report :deep(.map-section__title) {
    color: #000 !important;
    background: #fff !important;
  }

  @page {
    size: A4;
    margin: 14mm;
  }
}
</style>
