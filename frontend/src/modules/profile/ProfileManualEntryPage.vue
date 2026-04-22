<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">手动录入履历</h1>
        <p class="page-subtitle">教育、技能、项目、经历</p>
      </div>
      <el-button @click="router.push('/profile')">返回工作台</el-button>
    </div>

    <div class="manual-layout">
      <section class="section-card">
        <h2 class="section-title">教育背景</h2>
        <div class="form-grid">
          <el-input v-model="form.education.university" placeholder="学校名称" />
          <el-input v-model="form.education.major" placeholder="专业" />
          <el-select v-model="form.education.grade" placeholder="年级">
            <el-option v-for="item in gradeOptions" :key="item" :label="item" :value="item" />
          </el-select>
          <el-select v-model="form.education.degree" placeholder="学历">
            <el-option v-for="item in degreeOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <h2 class="section-title">专业技能</h2>
        <EditableTagList :items="form.skills" placeholder="输入技能描述后回车" @add="form.skills.push($event)" @remove="form.skills.splice($event, 1)" />

        <h2 class="section-title">奖项与证书</h2>
        <EditableTagList :items="form.awards" placeholder="输入奖项或证书后回车" @add="form.awards.push($event)" @remove="form.awards.splice($event, 1)" />

        <h2 class="section-title">自我评价</h2>
        <el-input v-model="form.selfEvaluation" type="textarea" :rows="6" placeholder="请简述你的个人优势、职业兴趣与综合评价" />
      </section>

      <section class="section-card">
        <div class="section-head">
          <h2 class="section-title">实习经历</h2>
          <el-button text @click="addInternship">+ 添加一段经历</el-button>
        </div>
        <div v-if="form.internships.length" class="entry-list">
          <article v-for="(item, index) in form.internships" :key="`internship-${index}`" class="entry-card">
            <div class="entry-card__head">
              <strong>实习 {{ index + 1 }}</strong>
              <el-button text type="danger" @click="form.internships.splice(index, 1)">删除</el-button>
            </div>
            <div class="form-grid">
              <el-input v-model="item.company" placeholder="公司" />
              <el-input v-model="item.position" placeholder="岗位" />
              <el-input v-model="item.duration" placeholder="起止时间，例如 2025.07 - 2025.10" />
            </div>
            <el-input v-model="item.description" type="textarea" :rows="4" placeholder="描述你在这段实习中的职责与成果" />
          </article>
        </div>
        <el-empty v-else description="还没有添加实习经历" />

        <div class="section-head section-head--spaced">
          <h2 class="section-title">项目经历</h2>
          <el-button text @click="addProject">+ 添加一段经历</el-button>
        </div>
        <div v-if="form.projects.length" class="entry-list">
          <article v-for="(item, index) in form.projects" :key="`project-${index}`" class="entry-card">
            <div class="entry-card__head">
              <strong>项目 {{ index + 1 }}</strong>
              <el-button text type="danger" @click="form.projects.splice(index, 1)">删除</el-button>
            </div>
            <div class="form-grid">
              <el-input v-model="item.projectName" placeholder="项目名称" />
              <el-input v-model="item.role" placeholder="承担角色" />
              <el-input v-model="item.duration" placeholder="起止时间，例如 2025.09 - 2026.01" />
            </div>
            <el-input v-model="item.description" type="textarea" :rows="4" placeholder="描述项目背景、你的职责与结果" />
          </article>
        </div>
        <el-empty v-else description="还没有添加项目经历" />
      </section>
    </div>

    <el-alert
      v-if="profileStore.generationErrorMessage"
      class="form-error"
      :title="profileStore.generationErrorMessage"
      type="error"
      :closable="false"
      show-icon
    />

    <div class="actions">
      <el-button @click="router.push('/profile')">取消</el-button>
      <el-button type="primary" :loading="profileStore.generationState === 'loading'" @click="submit">提交并生成画像</el-button>
    </div>

    <AiLoadingOverlay
      :visible="profileStore.generationState === 'loading'"
      title="AI 正在理解你的经历"
      message="正在整理教育背景、技能强项、项目与实习信息，并生成画像评分与导师评语。"
    />
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import AiLoadingOverlay from './AiLoadingOverlay.vue';
import EditableTagList from '@/components/EditableTagList.vue';
import { useProfileStore } from '@/stores/profile';
import type { ManualProfileEntry, ProfileDegree, ProfileGrade } from '@/types/domain';

const router = useRouter();
const profileStore = useProfileStore();

const gradeOptions: ProfileGrade[] = ['大一', '大二', '大三', '大四', '研一', '研二', '研三'];
const degreeOptions: ProfileDegree[] = ['专科', '本科', '硕士', '博士'];

const form = reactive<ManualProfileEntry>({
  education: {
    university: '',
    major: '',
    grade: '大三',
    degree: '本科'
  },
  skills: [],
  internships: [],
  projects: [],
  awards: [],
  selfEvaluation: ''
});

function addInternship() {
  form.internships.push({
    company: '',
    position: '',
    duration: '',
    description: ''
  });
}

function addProject() {
  form.projects.push({
    projectName: '',
    role: '',
    duration: '',
    description: ''
  });
}

async function submit() {
  if (!form.education.university.trim() || !form.education.major.trim() || !form.skills.length) {
    ElMessage.error('教育背景和专业技能不能为空');
    return;
  }
  try {
    const result = await profileStore.createManualEntry(form);
    ElMessage.success('画像生成完成，正在进入能力大屏');
    router.push(`/profile/${result.profileId}`);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : 'AI 解析失败，请稍后重试');
  }
}
</script>

<style scoped lang="scss">
.manual-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.section-head--spaced {
  margin-top: 24px;
}

.entry-list {
  display: grid;
  gap: 14px;
}

.entry-card {
  padding: 18px;
  border-radius: var(--radius-md);
  border: 1px solid var(--line);
  background: color-mix(in srgb, var(--bg-elevated) 82%, transparent 18%);
  display: grid;
  gap: 14px;
}

.entry-card__head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.form-error {
  margin-top: 20px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 22px;
}

@media (max-width: 1100px) {
  .manual-layout,
  .form-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .actions {
    flex-direction: column;
  }
}
</style>
