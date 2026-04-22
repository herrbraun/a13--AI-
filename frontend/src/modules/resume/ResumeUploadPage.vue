<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">简历上传与解析</h1>
        <p class="page-subtitle">上传后进入能力大屏</p>
      </div>
      <div class="status-pill">支持 PDF 简历</div>
    </div>

    <FileUploadCard :file="selectedFile" @select="handleFileSelect" />

    <div class="actions">
      <el-button type="primary" :disabled="!selectedFile" :loading="profileStore.generationState === 'loading'" @click="startUpload">上传并生成画像</el-button>
      <el-button @click="selectedFile = null">清空文件</el-button>
    </div>

    <el-alert
      v-if="profileStore.generationErrorMessage"
      :title="profileStore.generationErrorMessage"
      type="error"
      :closable="false"
      show-icon
    />

    <section class="section-card upload-tip">
      <h2 class="section-title">处理流程</h2>
      <div class="upload-tip__list">
        <div class="upload-tip__item">
          <strong>01 提取</strong>
          <span>经历 / 技能 / 项目</span>
        </div>
        <div class="upload-tip__item">
          <strong>02 评分</strong>
          <span>完整度 / 竞争力 / 七维雷达</span>
        </div>
        <div class="upload-tip__item">
          <strong>03 进入</strong>
          <span>能力大屏</span>
        </div>
      </div>
    </section>

    <AiLoadingOverlay
      :visible="profileStore.generationState === 'loading'"
      title="AI 正在解析你的简历"
      message="正在抽取履历关键信息，并生成新的学生画像记录与多维能力评分。"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import AiLoadingOverlay from '@/modules/profile/AiLoadingOverlay.vue';
import FileUploadCard from './FileUploadCard.vue';
import { useProfileStore } from '@/stores/profile';

const router = useRouter();
const profileStore = useProfileStore();

const selectedFile = ref<File | null>(null);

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

async function startUpload() {
  if (!selectedFile.value) {
    return;
  }
  const result = await profileStore.createProfileFromResume(selectedFile.value);
  selectedFile.value = null;
  ElMessage.success('简历解析完成，正在进入能力大屏');
  router.push(`/profile/${result.profileId}`);
}
</script>

<style scoped lang="scss">
.actions {
  display: flex;
  gap: 12px;
  margin: 20px 0;
}

.upload-tip {
  margin-top: 20px;
}

.upload-tip__list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.upload-tip__item {
  display: grid;
  gap: 6px;
  padding: 16px 18px;
  border-radius: 0;
  border: 0;
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
}

.upload-tip__item strong {
  color: var(--text-strong);
}

.upload-tip__item span {
  color: var(--muted);
  line-height: 1.75;
}

@media (max-width: 640px) {
  .actions {
    flex-direction: column;
  }

  .upload-tip__list {
    grid-template-columns: 1fr;
  }
}
</style>
