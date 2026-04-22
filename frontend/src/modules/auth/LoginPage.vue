<template>
  <div class="auth-page">
    <PlanetRotation />
    <button class="auth-theme-switch" type="button" @click="toggleTheme">
      {{ isDark ? '切换到浅色模式' : '切换到深色模式' }}
    </button>
    <div class="auth-page__hero">
      <div class="status-pill">职业规划工作台</div>
      <h1>大学生职业规划智能体</h1>
      <p>简历解析、岗位匹配、成长报告。</p>
    </div>

    <div class="auth-card glass-panel">
      <h2>登录系统</h2>
      <el-alert
        v-if="loginNotice"
        class="auth-card__notice"
        :title="loginNotice"
        type="warning"
        :closable="false"
        show-icon
      />
      <el-form @submit.prevent>
        <el-form-item label="用户名">
          <el-input v-model="form.userName" placeholder="输入用户名，例如 demo" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" placeholder="输入密码" show-password />
        </el-form-item>
        <el-alert v-if="authStore.errorMessage" :title="authStore.errorMessage" type="error" :closable="false" />
        <el-button class="auth-card__submit" type="primary" :loading="authStore.state === 'loading'" @click="handleLogin">进入工作台</el-button>
        <el-button text @click="router.push('/auth/register')">没有账号？去注册</el-button>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useRoute, useRouter } from 'vue-router';
import { useTheme } from '@/composables/useTheme';
import { useAuthStore } from '@/stores/auth';
import { useProfileStore } from '@/stores/profile';
import PlanetRotation from './PlanetRotation.vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const profileStore = useProfileStore();
const { isDark, toggleTheme } = useTheme();
const loginNotice = computed(() => {
  const reason = route.query.reason;
  const value = Array.isArray(reason) ? reason[0] : reason;

  if (value === 'expired') {
    return '登录状态已失效，请重新登录';
  }

  if (value === 'idle') {
    return '长时间无操作，系统已自动退出，请重新登录';
  }

  return '';
});

const form = reactive({
  userName: '',
  password: ''
});

async function handleLogin() {
  try {
    await authStore.login(form.userName, form.password);
    void profileStore.fetchHistory().catch(() => null);
    ElMessage.success('登录成功');
    router.push('/dashboard');
  } catch {
    // handled in store
  }
}
</script>

<style scoped lang="scss">
@use './auth-page.scss';
</style>
