<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">个人档案工作台</h1>
        <p class="page-subtitle">管理你的能力画像历史并创建新的档案</p>
      </div>
      <div class="status-pill">历史画像 {{ profileStore.historyTotal }}</div>
    </div>

    <div class="profile-workbench">
      <aside class="section-card history-panel">
        <div class="history-panel__head">
          <div>
            <h2 class="section-title">历史记录区</h2>
          </div>
          <el-button text @click="refreshHistory">刷新</el-button>
        </div>

        <div v-if="profileStore.history.length" class="history-list">
          <article
            v-for="item in profileStore.history"
            :key="item.profileId"
            class="history-card"
            role="button"
            tabindex="0"
            @click="openDetail(item.profileId)"
            @keydown.enter.prevent="openDetail(item.profileId)"
            @keydown.space.prevent="openDetail(item.profileId)"
          >
            <div class="history-card__head">
              <span class="history-card__type" :class="`history-card__type--${item.inputType.toLowerCase()}`">
                {{ item.inputType === 'FILE' ? 'PDF' : '表单' }}
              </span>
              <span class="soft-text">{{ item.createdAt }}</span>
            </div>
            <strong>{{ item.title }}</strong>
            <div class="history-card__scores">
              <span>完整度 {{ item.completeness }}</span>
              <span>竞争力 {{ item.competitiveness }}</span>
            </div>
            <div class="history-card__actions">
              <el-button text type="danger" @click.stop="deleteProfile(item.profileId, item.title)">删除画像</el-button>
            </div>
          </article>
        </div>
        <el-empty v-else description="暂无历史记录" />

        <div class="pagination">
          <el-pagination
            v-model:current-page="profileStore.historyPage"
            background
            layout="prev, pager, next"
            :page-size="profileStore.historyLimit"
            :total="profileStore.historyTotal"
            @current-change="refreshHistory"
          />
        </div>
      </aside>

      <section class="create-panel">
        <div class="section-card create-panel__hero">
          <span class="status-pill">创建新画像</span>
          <h2>请选择你的输入方式</h2>
        </div>

        <div class="create-grid">
          <button type="button" class="create-card" @click="uploadDialogVisible = true">
            <span class="create-card__icon">PDF</span>
            <strong>上传简历</strong>
            <p>AI 解析</p>
          </button>

          <button type="button" class="create-card create-card--manual" @click="router.push('/profile/manual-entry')">
            <span class="create-card__icon">表单</span>
            <strong>手动录入</strong>
            <p>结构化履历</p>
          </button>
        </div>
      </section>
    </div>

    <el-dialog v-model="uploadDialogVisible" width="min(820px, calc(100vw - 32px))" class="upload-dialog">
      <template #header>
        <div class="dialog-title">上传简历 PDF 智能解析</div>
      </template>
      <FileUploadCard :file="selectedFile" @select="handleFileSelect" />
      <el-alert
        v-if="profileStore.generationErrorMessage"
        class="dialog-error"
        :title="profileStore.generationErrorMessage"
        type="error"
        :closable="false"
        show-icon
      />
      <div class="dialog-actions">
        <el-button @click="uploadDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!selectedFile" :loading="profileStore.generationState === 'loading'" @click="submitResume">
          上传并生成画像
        </el-button>
      </div>
    </el-dialog>

    <AiLoadingOverlay
      :visible="profileStore.generationState === 'loading'"
      title="AI 正在解析你的履历"
      message="正在抽取教育背景、技能标签、项目与实习经历，并生成 7 大维度画像数据。"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useRouter } from 'vue-router';
import AiLoadingOverlay from './AiLoadingOverlay.vue';
import FileUploadCard from '@/modules/resume/FileUploadCard.vue';
import { useProfileStore } from '@/stores/profile';

const router = useRouter();
const profileStore = useProfileStore();
const selectedFile = ref<File | null>(null);
const uploadDialogVisible = ref(false);

async function refreshHistory() {
  await profileStore.fetchHistory(profileStore.historyPage, profileStore.historyLimit);
}

function openDetail(profileId: string) {
  router.push(`/profile/${profileId}`);
}

async function deleteProfile(profileId: string, title: string) {
  try {
    await ElMessageBox.confirm(
      `确认删除画像「${title}」吗？删除后，基于该画像生成的历史报告也会一并删除。`,
      '删除历史画像',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    await profileStore.deleteProfile(profileId);
    ElMessage.success('画像已删除');
  } catch (error) {
    if (error === 'cancel') {
      return;
    }
    ElMessage.error(error instanceof Error ? error.message : '删除画像失败');
  }
}

function handleFileSelect(file: File | null) {
  if (!file) {
    selectedFile.value = null;
    return;
  }
  if (!/\.pdf$/i.test(file.name)) {
    ElMessage.error('仅支持 PDF 简历');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('文件大小请控制在 5MB 以内');
    return;
  }
  selectedFile.value = file;
}

async function submitResume() {
  if (!selectedFile.value) {
    return;
  }
  try {
    const result = await profileStore.createProfileFromResume(selectedFile.value);
    uploadDialogVisible.value = false;
    selectedFile.value = null;
    ElMessage.success('简历解析完成，正在进入能力大屏');
    router.push(`/profile/${result.profileId}`);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : 'AI 简历解析失败，请稍后重试');
  }
}

onMounted(refreshHistory);
</script>

<style scoped lang="scss">
.profile-workbench {
  display: grid;
  grid-template-columns: minmax(300px, 0.92fr) minmax(0, 1.28fr);
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.profile-workbench > .section-card,
.profile-workbench > .create-panel {
  border: 0;
  border-radius: 0;
}

.history-panel {
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 620px;
}

.history-panel__head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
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

.history-card {
  padding: 18px;
  border: 0;
  border-radius: 0;
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
  cursor: pointer;
  text-align: left;
  color: inherit;
  display: grid;
  gap: 12px;
  transition: background var(--transition-base), box-shadow var(--transition-base);
}

.history-card:hover {
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 10%, transparent 90%), transparent 64%),
    color-mix(in srgb, var(--bg-elevated) 88%, transparent 12%);
  box-shadow: inset 2px 0 0 var(--primary);
}

.history-card__head,
.history-card__scores {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.history-card__type {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  font-size: 12px;
  font-weight: 700;
}

.history-card__type--file {
  color: var(--primary);
  background: color-mix(in srgb, var(--primary) 16%, transparent 84%);
}

.history-card__type--manual {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 16%, transparent 84%);
}

.history-card strong {
  color: var(--text-strong);
  font-size: 16px;
}

.history-card__scores {
  color: var(--muted);
  font-size: 13px;
}

.history-card__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 2px;
}

.create-panel {
  display: grid;
  gap: 1px;
  background: var(--line);
}

.create-panel > .section-card {
  border: 0;
  border-radius: 0;
}

.create-panel__hero {
  min-height: 220px;
  align-content: start;
}

.create-panel__hero h2,
.create-panel__hero p {
  margin: 0;
}

.create-panel__hero h2 {
  margin-top: 18px;
  color: var(--text-strong);
  font-size: clamp(42px, 5vw, 76px);
  line-height: 0.96;
  letter-spacing: 0;
  text-transform: uppercase;
}

.create-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.create-card {
  padding: 28px;
  min-height: 260px;
  border: 0;
  border-radius: 0;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 84%, transparent 16%), color-mix(in srgb, var(--bg-elevated) 94%, transparent 6%)),
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 18%, transparent 82%), transparent 34%);
  text-align: left;
  color: inherit;
  cursor: pointer;
  display: grid;
  align-content: start;
  gap: 16px;
  transition: background var(--transition-base), box-shadow var(--transition-base);
}

.create-card--manual {
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 84%, transparent 16%), color-mix(in srgb, var(--bg-elevated) 94%, transparent 6%)),
    linear-gradient(90deg, color-mix(in srgb, var(--secondary) 18%, transparent 82%), transparent 34%);
}

.create-card:hover {
  box-shadow: inset 2px 0 0 var(--primary);
}

.create-card__icon {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-md);
  display: inline-grid;
  place-items: center;
  color: var(--text-strong);
  font-weight: 800;
  letter-spacing: 0.08em;
  background: color-mix(in srgb, var(--primary) 18%, transparent 82%);
  border: 1px solid color-mix(in srgb, var(--primary) 24%, transparent 76%);
}

.create-card strong {
  color: var(--text-strong);
  font-size: 26px;
  line-height: 1.35;
}

.create-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.8;
}

.dialog-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-strong);
}

.dialog-error {
  margin-top: 16px;
}

.dialog-actions,
.pagination {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 18px;
}

@media (max-width: 1100px) {
  .profile-workbench,
  .create-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .dialog-actions,
  .pagination {
    justify-content: center;
    flex-direction: column;
  }
}
</style>
