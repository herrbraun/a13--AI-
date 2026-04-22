<template>
  <div class="auth-page">
    <PlanetRotation />
    <button class="auth-theme-switch" type="button" @click="toggleTheme">
      {{ isDark ? '切换到浅色模式' : '切换到深色模式' }}
    </button>
    <div class="auth-page__hero">
      <div class="status-pill">创建账号</div>
      <h1>建立职业规划入口</h1>
      <p>创建账号，进入工作台。</p>
    </div>

    <div class="auth-card glass-panel">
      <h2>注册账号</h2>
      <el-form @submit.prevent>
        <el-form-item label="用户名">
          <el-input v-model="form.userName" placeholder="输入用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password />
        </el-form-item>
        <el-form-item label="确认密码">
          <el-input v-model="form.confirmPassword" type="password" show-password />
        </el-form-item>
        <el-alert v-if="authStore.errorMessage" :title="authStore.errorMessage" type="error" :closable="false" />
        <el-button class="auth-card__submit" type="primary" :loading="authStore.state === 'loading'" @click="handleRegister">注册并返回登录</el-button>
        <el-button text @click="router.push('/auth/login')">已有账号？去登录</el-button>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { useTheme } from '@/composables/useTheme';
import { useAuthStore } from '@/stores/auth';
import PlanetRotation from './PlanetRotation.vue';

const router = useRouter();
const authStore = useAuthStore();
const { isDark, toggleTheme } = useTheme();

const form = reactive({
  userName: '',
  password: '',
  confirmPassword: ''
});

async function handleRegister() {
  try {
    await authStore.register(form.userName, form.password, form.confirmPassword);
    ElMessage.success('注册成功，请登录');
    router.push('/auth/login');
  } catch {
    // handled in store
  }
}
</script>

<style scoped lang="scss">
@use './auth-page.scss';
</style>
