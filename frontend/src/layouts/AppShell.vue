<template>
  <div class="app-shell">
    <el-container class="shell">
      <el-container class="main-shell">
        <el-header class="topbar">
          <div class="topbar__left">
            <el-button v-if="isMobile" text @click="drawerVisible = true">菜单</el-button>
            <div class="brand">
              <div class="brand__badge">
                <span class="brand__badge-ring"></span>
                <span class="brand__badge-core">A13</span>
              </div>
              <div>
                <div class="brand__title">职业规划智能体</div>
                <div class="brand__meta">职业规划控制台</div>
              </div>
            </div>
            <div class="topbar__mission">
              <div class="topbar__title">{{ currentLabel }}</div>
              <div class="topbar__operator">当前用户 / {{ authStore.userName }}</div>
            </div>
          </div>

          <div class="topbar__right">
            <div class="topbar__insight">
              <span class="topbar__insight-label">主题</span>
              <button class="theme-toggle" type="button" :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'" @click="toggleTheme">
                <span class="theme-toggle__track">
                  <span class="theme-toggle__label">浅色</span>
                  <span class="theme-toggle__thumb" :class="{ 'theme-toggle__thumb--dark': isDark }"></span>
                  <span class="theme-toggle__label">深色</span>
                </span>
              </button>
            </div>
            <el-button @click="handleLogout">退出登录</el-button>
          </div>
        </el-header>

        <nav v-if="!isMobile" class="orbital-nav" aria-label="主导航" @wheel.prevent="handleOrbitWheel">
          <button class="orbit-control orbit-control--prev" type="button" aria-label="切换到上一个模块" @click="rotateOrbit(-1)">
            <span></span>
          </button>
          <div class="orbital-nav__rail" :style="orbitalStyle">
            <span class="orbital-nav__ribbon"></span>
            <span class="orbital-nav__axis"></span>
            <span class="orbital-nav__sweep"></span>
            <span class="orbital-nav__scan orbital-nav__scan--primary"></span>
            <span class="orbital-nav__scan orbital-nav__scan--secondary"></span>
            <span class="orbital-nav__particles"></span>
            <span class="orbital-nav__craft" aria-hidden="true">
              <span class="orbital-nav__craft-body"></span>
              <span class="orbital-nav__craft-wing orbital-nav__craft-wing--left"></span>
              <span class="orbital-nav__craft-wing orbital-nav__craft-wing--right"></span>
              <span class="orbital-nav__craft-flame"></span>
            </span>
            <button
              v-for="item in orbitalItems"
              :key="item.path"
              type="button"
              class="orbit-node"
              :class="{ 'orbit-node--active': item.path === activeMenuPath }"
              :style="item.style"
              :aria-current="item.path === activeMenuPath ? 'page' : undefined"
              @click="router.push(item.path)"
            >
              <span class="orbit-node__index">{{ item.code }}</span>
              <span class="orbit-node__label">{{ item.label }}</span>
              <span class="orbit-node__hint">{{ item.hint }}</span>
            </button>
            <div class="orbital-nav__hub">
              <span>当前模块</span>
              <strong>{{ currentLabel }}</strong>
            </div>
          </div>
          <button class="orbit-control orbit-control--next" type="button" aria-label="切换到下一个模块" @click="rotateOrbit(1)">
            <span></span>
          </button>
        </nav>

        <el-main class="content">
          <RouterView />
        </el-main>
      </el-container>
    </el-container>

    <el-dialog v-model="welcomeVisible" width="min(520px, calc(100vw - 32px))" :show-close="false" class="welcome-dialog">
      <div class="welcome-card">
        <span class="status-pill">欢迎回来</span>
        <h2 class="welcome-card__title">{{ greeting }}，{{ welcomeUserName }}</h2>
        <p class="welcome-card__copy">继续校准目标。</p>
        <blockquote class="welcome-card__quote">“{{ welcomeQuote }}”</blockquote>
        <div class="welcome-card__actions">
          <el-button @click="refreshQuote">换一句鼓励</el-button>
          <el-button type="primary" @click="welcomeVisible = false">开始使用</el-button>
        </div>
      </div>
    </el-dialog>

    <el-drawer v-model="drawerVisible" direction="ltr" size="300px" :with-header="false">
      <div class="drawer">
        <div class="brand">
          <div class="brand__badge">
            <span class="brand__badge-ring"></span>
            <span class="brand__badge-core">A13</span>
          </div>
          <div>
            <div class="brand__title">职业规划智能体</div>
            <div class="brand__meta">职业规划控制台</div>
          </div>
        </div>
        <el-menu :default-active="activeMenuPath" class="menu" background-color="transparent" text-color="var(--text)" active-text-color="var(--text-strong)" router @select="drawerVisible = false">
          <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
            <span class="menu-item__marker"></span>
            <div class="menu-item__text">
              <strong>{{ item.label }}</strong>
              <small>{{ item.hint }}</small>
            </div>
          </el-menu-item>
        </el-menu>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { useTheme } from '@/composables/useTheme';
import { getRandomWelcomeQuote } from '@/constants/welcomeQuotes';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const { isDark, toggleTheme } = useTheme();

const drawerVisible = ref(false);
const isMobile = ref(window.innerWidth < 1080);
const welcomeVisible = ref(false);
const welcomeUserName = ref('');
const welcomeQuote = ref('');

const menuItems = [
  { path: '/dashboard', label: '总览面板', hint: '总览' },
  { path: '/resume/upload', label: '简历上传', hint: '录入' },
  { path: '/profile', label: '能力画像', hint: '画像' },
  { path: '/jobs', label: '岗位探索', hint: '路径' },
  { path: '/match', label: '人岗匹配', hint: '匹配' },
  { path: '/report', label: '成长报告', hint: '报告' },
  { path: '/agent', label: 'AI 职业咨询', hint: '咨询' }
];

const currentLabel = computed(() => menuItems.find((item) => route.path.startsWith(item.path))?.label ?? '职业规划智能体');
const activeMenuPath = computed(() => menuItems.find((item) => route.path.startsWith(item.path))?.path ?? route.path);
const activeIndex = computed(() => Math.max(0, menuItems.findIndex((item) => item.path === activeMenuPath.value)));
const orbitalStyle = computed(() => ({
  '--orbit-rotation': `${activeIndex.value * -18}deg`
}));
const orbitalItems = computed(() => {
  const step = 360 / menuItems.length;
  const activeAngle = 90;

  return menuItems.map((item, index) => {
    const angle = activeAngle + (index - activeIndex.value) * step;
    const radians = (angle * Math.PI) / 180;
    const x = 50 + 44 * Math.cos(radians);
    const y = 50 + 38 * Math.sin(radians);
    const depth = Math.round(y);

    return {
      ...item,
      code: String(index + 1).padStart(2, '0'),
      style: {
        left: `${x}%`,
        top: `${y}%`,
        '--orbit-depth': depth
      }
    };
  });
});
let wheelLock = false;
const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return '早上好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

function syncViewport() {
  isMobile.value = window.innerWidth < 1080;
}

function consumeWelcomePayload() {
  const raw = window.sessionStorage.getItem('career-welcome-payload');
  if (!raw) {
    return;
  }
  try {
    const payload = JSON.parse(raw) as { userName?: string; quote?: string };
    welcomeUserName.value = payload.userName || authStore.userName;
    welcomeQuote.value = payload.quote || getRandomWelcomeQuote();
    welcomeVisible.value = true;
  } finally {
    window.sessionStorage.removeItem('career-welcome-payload');
  }
}

function refreshQuote() {
  let next = getRandomWelcomeQuote();
  if (next === welcomeQuote.value) {
    next = getRandomWelcomeQuote();
  }
  welcomeQuote.value = next;
}

async function handleLogout() {
  await authStore.logout();
  router.push('/auth/login');
}

function rotateOrbit(direction: -1 | 1) {
  const nextIndex = (activeIndex.value + direction + menuItems.length) % menuItems.length;
  router.push(menuItems[nextIndex].path);
}

function handleOrbitWheel(event: WheelEvent) {
  if (wheelLock || Math.abs(event.deltaY) < 8) {
    return;
  }
  wheelLock = true;
  rotateOrbit(event.deltaY > 0 ? 1 : -1);
  window.setTimeout(() => {
    wheelLock = false;
  }, 420);
}

onMounted(() => {
  window.addEventListener('resize', syncViewport);
  consumeWelcomePayload();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncViewport);
});
</script>

<style scoped lang="scss">
.shell {
  position: relative;
  z-index: 1;
  min-height: 100vh;
}

.main-shell {
  min-width: 0;
}

.orbital-nav {
  position: relative;
  height: clamp(248px, 24vw, 326px);
  margin: 8px 18px 0;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.orbital-nav__rail {
  position: relative;
  width: min(1120px, calc(100vw - 164px));
  height: clamp(220px, 22vw, 286px);
  --craft-orbit-x: min(492px, 39vw);
  --craft-orbit-x-mid: min(344px, 27vw);
  --craft-orbit-y: clamp(84px, 8.4vw, 108px);
  --craft-orbit-y-mid: clamp(59px, 5.9vw, 76px);
}

.orbital-nav__rail::before,
.orbital-nav__rail::after {
  content: "";
  position: absolute;
  inset: 10% 2%;
  border: 1px solid color-mix(in srgb, var(--line-strong) 46%, transparent 54%);
  border-radius: 50%;
  transform: perspective(820px) rotateX(58deg);
  pointer-events: none;
}

.orbital-nav__rail::after {
  inset: 23% 14%;
  border-color: color-mix(in srgb, var(--bg-deep) 84%, transparent 16%);
  background:
    radial-gradient(ellipse at center, color-mix(in srgb, var(--bg-deep) 52%, transparent 48%), transparent 68%),
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 36%, transparent 64%), transparent);
  opacity: 0.86;
}

.orbital-nav__ribbon {
  position: absolute;
  inset: 10% 2%;
  border-radius: 50%;
  transform: perspective(820px) rotateX(58deg);
  background:
    conic-gradient(
      from 210deg,
      transparent 0deg,
      color-mix(in srgb, var(--primary) 18%, transparent 82%) 38deg,
      color-mix(in srgb, var(--accent-warm) 38%, transparent 62%) 82deg,
      color-mix(in srgb, var(--primary-strong) 34%, transparent 66%) 132deg,
      color-mix(in srgb, var(--secondary) 24%, transparent 76%) 190deg,
      color-mix(in srgb, var(--accent) 22%, transparent 78%) 248deg,
      color-mix(in srgb, var(--primary) 18%, transparent 82%) 312deg,
      transparent 360deg
    );
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, white 18%, transparent 82%),
    inset 0 0 0 24px color-mix(in srgb, var(--bg-deep) 82%, transparent 18%),
    0 20px 80px rgba(0, 0, 0, 0.32);
  filter: saturate(118%);
  opacity: 0.92;
  pointer-events: none;
}

.orbital-nav__scan {
  position: absolute;
  inset: 10% 2%;
  border-radius: 50%;
  transform: perspective(820px) rotateX(58deg);
  pointer-events: none;
  opacity: 0.72;
  mix-blend-mode: screen;
}

.orbital-nav__scan::before {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background:
    conic-gradient(
      from 0deg,
      transparent 0deg,
      transparent 304deg,
      color-mix(in srgb, var(--accent) 7%, transparent 93%) 315deg,
      color-mix(in srgb, var(--primary) 82%, transparent 18%) 332deg,
      color-mix(in srgb, white 86%, transparent 14%) 338deg,
      transparent 350deg,
      transparent 360deg
    );
  mask: radial-gradient(ellipse at center, transparent 0 66%, black 67% 74%, transparent 75%);
  -webkit-mask: radial-gradient(ellipse at center, transparent 0 66%, black 67% 74%, transparent 75%);
  animation: orbital-scan 6.8s linear infinite;
}

.orbital-nav__scan--secondary {
  inset: 15% 8%;
  opacity: 0.38;
}

.orbital-nav__scan--secondary::before {
  animation-duration: 10.5s;
  animation-direction: reverse;
  background:
    conic-gradient(
      from 90deg,
      transparent 0deg,
      transparent 282deg,
      color-mix(in srgb, var(--accent-warm) 66%, transparent 34%) 318deg,
      color-mix(in srgb, var(--primary-strong) 42%, transparent 58%) 334deg,
      transparent 350deg,
      transparent 360deg
    );
  mask: radial-gradient(ellipse at center, transparent 0 58%, black 59% 68%, transparent 69%);
  -webkit-mask: radial-gradient(ellipse at center, transparent 0 58%, black 59% 68%, transparent 69%);
}

.orbital-nav__particles {
  position: absolute;
  inset: 7% 0%;
  border-radius: 50%;
  transform: perspective(820px) rotateX(58deg);
  pointer-events: none;
  opacity: 0.84;
  background-image:
    radial-gradient(circle, color-mix(in srgb, white 92%, transparent 8%) 0 1px, transparent 1.7px),
    radial-gradient(circle, color-mix(in srgb, var(--primary-strong) 86%, transparent 14%) 0 1.2px, transparent 2px),
    radial-gradient(circle, color-mix(in srgb, var(--accent-warm) 72%, transparent 28%) 0 1px, transparent 1.8px);
  background-size: 96px 42px, 138px 58px, 172px 76px;
  mask:
    radial-gradient(ellipse at center, transparent 0 60%, black 61% 73%, transparent 74%);
  -webkit-mask:
    radial-gradient(ellipse at center, transparent 0 60%, black 61% 73%, transparent 74%);
  animation: orbital-particles 13s linear infinite;
}

.orbital-nav__craft {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 3;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  pointer-events: none;
  transform-origin: 13px 13px;
  animation: orbital-craft-path 14s linear infinite;
}

.orbital-nav__craft-body {
  position: absolute;
  left: 9px;
  top: 3px;
  width: 8px;
  height: 20px;
  border-radius: 8px 8px 3px 3px;
  background:
    linear-gradient(180deg, white 0 18%, color-mix(in srgb, var(--primary) 82%, white 18%) 19% 64%, color-mix(in srgb, var(--primary-strong) 72%, transparent 28%) 65% 100%);
  box-shadow:
    0 0 0 1px color-mix(in srgb, white 34%, transparent 66%),
    0 0 18px color-mix(in srgb, var(--primary-strong) 46%, transparent 54%);
}

.orbital-nav__craft-wing {
  position: absolute;
  top: 12px;
  width: 8px;
  height: 9px;
  background: color-mix(in srgb, var(--primary-strong) 72%, transparent 28%);
  clip-path: polygon(50% 0, 100% 100%, 0 72%);
}

.orbital-nav__craft-wing--left {
  left: 2px;
  transform: rotate(-24deg);
}

.orbital-nav__craft-wing--right {
  right: 2px;
  transform: scaleX(-1) rotate(-24deg);
}

.orbital-nav__craft-flame {
  position: absolute;
  left: 10px;
  top: 21px;
  width: 6px;
  height: 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--accent-warm) 94%, white 6%), transparent);
  filter: blur(0.4px);
  opacity: 0.88;
  animation: craft-burn 520ms ease-in-out infinite alternate;
}

.orbital-nav__axis {
  position: absolute;
  left: 4%;
  right: 4%;
  top: 50%;
  height: 1px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--line-strong) 80%, transparent 20%), transparent);
  pointer-events: none;
}

.orbital-nav__sweep {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 44%;
  height: 2px;
  transform-origin: 0 50%;
  transform: rotate(var(--orbit-rotation));
  background: linear-gradient(90deg, color-mix(in srgb, var(--accent-warm) 72%, white 28%), transparent);
  box-shadow: 0 0 18px color-mix(in srgb, var(--accent-warm) 34%, transparent 66%);
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}

.orbital-nav__hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 250px;
  min-height: 86px;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  gap: 6px;
  padding: 18px 24px;
  text-align: center;
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 90%, transparent 10%), color-mix(in srgb, var(--bg-elevated) 74%, transparent 26%)),
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 9%, transparent 91%), transparent);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  box-shadow: 0 18px 54px rgba(0, 0, 0, 0.32);
  pointer-events: none;
}

.orbit-control {
  position: absolute;
  z-index: 5;
  top: 50%;
  width: 48px;
  height: 86px;
  transform: translateY(-50%);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 88%, transparent 12%), color-mix(in srgb, var(--bg-elevated) 72%, transparent 28%)),
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 10%, transparent 90%), transparent);
  color: var(--text-strong);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition:
    transform var(--transition-base),
    border-color var(--transition-base),
    background var(--transition-base);
}

.orbit-control:hover,
.orbit-control:focus-visible {
  transform: translateY(-50%) scale(1.04);
  border-color: var(--line-strong);
  outline: none;
}

.orbit-control:active {
  transform: translateY(-50%) scale(0.98);
}

.orbit-control span {
  width: 12px;
  height: 12px;
  border-top: 2px solid currentColor;
  border-left: 2px solid currentColor;
}

.orbit-control--prev {
  left: 20px;
}

.orbit-control--prev span {
  transform: rotate(-45deg);
}

.orbit-control--next {
  right: 20px;
}

.orbit-control--next span {
  transform: rotate(135deg);
}

.orbital-nav__hub span {
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.14em;
}

.orbital-nav__hub strong {
  color: var(--text-strong);
  font-size: 22px;
  letter-spacing: 0.04em;
}

.orbit-node {
  position: absolute;
  z-index: 2;
  min-width: 128px;
  min-height: 56px;
  padding: 9px 12px;
  transform: translate(-50%, -50%) scale(0.92);
  border: 1px solid color-mix(in srgb, var(--line) 76%, transparent 24%);
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-panel-strong) 78%, transparent 22%);
  color: var(--text);
  cursor: pointer;
  display: grid;
  gap: 2px;
  text-align: left;
  backdrop-filter: blur(18px);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.22);
  transition:
    left 520ms cubic-bezier(0.22, 1, 0.36, 1),
    top 520ms cubic-bezier(0.22, 1, 0.36, 1),
    transform var(--transition-base),
    border-color var(--transition-base),
    background var(--transition-base),
    opacity var(--transition-base);
}

.orbit-node:hover,
.orbit-node:focus-visible {
  transform: translate(-50%, -50%) scale(1);
  border-color: var(--line-strong);
  background: color-mix(in srgb, var(--bg-elevated) 90%, transparent 10%);
  outline: none;
}

.orbit-node--active {
  z-index: 4;
  transform: translate(-50%, -50%) scale(1.08);
  border-color: color-mix(in srgb, var(--primary) 72%, transparent 28%);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--primary) 18%, transparent 82%), transparent 62%),
    color-mix(in srgb, var(--bg-elevated) 94%, transparent 6%);
  box-shadow: var(--shadow-glow);
}

.orbit-node__index {
  color: var(--accent-warm);
  font-size: 11px;
  letter-spacing: 0.12em;
}

.orbit-node__label {
  color: var(--text-strong);
  font-size: 14px;
  font-weight: 760;
  line-height: 1.2;
}

.orbit-node__hint {
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

@keyframes orbital-scan {
  to {
    transform: rotate(360deg);
  }
}

@keyframes orbital-particles {
  from {
    background-position: 0 0, 0 0, 0 0;
  }

  to {
    background-position: 192px 84px, -276px 116px, 344px -152px;
  }
}

@keyframes orbital-craft-path {
  0% {
    transform: translate(var(--craft-orbit-x), 0) rotate(90deg) scale(0.92);
  }

  12.5% {
    transform: translate(var(--craft-orbit-x-mid), var(--craft-orbit-y-mid)) rotate(132deg) scale(1);
  }

  25% {
    transform: translate(0, var(--craft-orbit-y)) rotate(180deg) scale(1.06);
  }

  37.5% {
    transform: translate(calc(0px - var(--craft-orbit-x-mid)), var(--craft-orbit-y-mid)) rotate(228deg) scale(0.98);
  }

  50% {
    transform: translate(calc(0px - var(--craft-orbit-x)), 0) rotate(270deg) scale(0.86);
  }

  62.5% {
    transform: translate(calc(0px - var(--craft-orbit-x-mid)), calc(0px - var(--craft-orbit-y-mid))) rotate(312deg) scale(0.82);
  }

  75% {
    transform: translate(0, calc(0px - var(--craft-orbit-y))) rotate(360deg) scale(0.88);
  }

  87.5% {
    transform: translate(var(--craft-orbit-x-mid), calc(0px - var(--craft-orbit-y-mid))) rotate(408deg) scale(0.92);
  }

  100% {
    transform: translate(var(--craft-orbit-x), 0) rotate(450deg) scale(0.92);
  }
}

@keyframes craft-burn {
  from {
    transform: scaleY(0.62);
    opacity: 0.52;
  }

  to {
    transform: scaleY(1.08);
    opacity: 0.96;
  }
}

.sidebar {
  margin: 18px;
  padding: 22px 16px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.brand {
  display: flex;
  gap: 14px;
  align-items: center;
}

.brand__badge {
  position: relative;
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
}

.brand__badge-ring,
.brand__badge-core {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-md);
}

.brand__badge-ring {
  background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 72%, white 28%), color-mix(in srgb, var(--accent-warm) 70%, transparent 30%));
  box-shadow: 0 0 0 1px color-mix(in srgb, white 16%, transparent 84%), 0 20px 40px color-mix(in srgb, var(--primary-strong) 20%, transparent 80%);
  opacity: 0.9;
}

.brand__badge-core {
  inset: 1px;
  display: grid;
  place-items: center;
  background: color-mix(in srgb, var(--bg-panel-strong) 90%, white 10%);
  color: var(--text-strong);
  font-weight: 800;
  letter-spacing: 0.06em;
}

.brand__title {
  font-size: 20px;
  font-weight: 750;
  color: var(--text-strong);
  letter-spacing: 0.02em;
}

.brand__meta {
  margin-top: 5px;
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.sidebar__card,
.sidebar__hint {
  position: relative;
  padding: 16px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-elevated) 74%, transparent 26%);
  border: 1px solid var(--line);
  line-height: 1.7;
}

.menu {
  flex: 1;
  padding: 6px 0;
}

.menu-item__marker {
  flex: 0 0 auto;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--primary), var(--secondary));
  box-shadow: 0 0 14px color-mix(in srgb, var(--primary) 46%, transparent 54%);
}

.menu-item__text {
  min-width: 0;
  flex: 1;
  display: grid;
  gap: 4px;
}

.menu-item__text strong {
  display: block;
  font-size: 14px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--text-strong);
}

.menu-item__text small {
  display: block;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.03em;
  line-height: 1.45;
  white-space: normal;
}

.sidebar__foot {
  display: grid;
  gap: 12px;
}

.topbar {
  height: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  margin: 18px 18px 0;
  padding: 16px 20px;
  border-radius: var(--radius-md);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-panel-strong) 92%, white 8%), var(--bg-panel)),
    linear-gradient(90deg, color-mix(in srgb, var(--accent-warm) 10%, transparent 90%), transparent 44%);
  border: 1px solid var(--line);
  backdrop-filter: blur(20px);
  box-shadow: var(--shadow-soft);
}

.topbar__left,
.topbar__right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.topbar__left {
  min-width: 0;
}

.topbar__mission {
  min-width: 0;
  padding-left: 18px;
  border-left: 1px solid var(--line);
}

.topbar__title {
  color: var(--text-strong);
  font-size: 21px;
  font-weight: 760;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.topbar__operator {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.topbar__meta {
  margin-top: 6px;
  color: var(--muted);
  line-height: 1.7;
}

.topbar__right {
  flex-wrap: wrap;
  justify-content: flex-end;
}

.topbar__insight {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-elevated) 70%, transparent 30%);
  border: 1px solid var(--line-soft);
}

.topbar__insight-label {
  color: var(--muted);
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.theme-toggle {
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.theme-toggle__track {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 116px;
  padding: 6px 10px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent 14%);
  border: 1px solid var(--line);
  box-shadow: inset 0 1px 0 color-mix(in srgb, white 18%, transparent 82%);
}

.theme-toggle__label {
  position: relative;
  z-index: 1;
  width: 34px;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  font-weight: 650;
}

.theme-toggle__thumb {
  position: absolute;
  left: 6px;
  width: 48px;
  height: calc(100% - 12px);
  border-radius: var(--radius-xs);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent-warm) 68%, white 32%), color-mix(in srgb, var(--primary) 54%, white 46%));
  box-shadow: 0 12px 24px color-mix(in srgb, var(--primary-strong) 18%, transparent 82%);
  transition: transform var(--transition-base), background var(--transition-base);
}

.theme-toggle__thumb--dark {
  transform: translateX(52px);
  background: linear-gradient(135deg, color-mix(in srgb, var(--primary) 72%, white 28%), color-mix(in srgb, var(--secondary) 70%, transparent 30%));
}

.content {
  padding: 18px;
  width: 100%;
  max-width: 1680px;
}

.drawer {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.welcome-card {
  display: grid;
  gap: 16px;
}

.welcome-card__title {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(26px, 2.2vw, 32px);
  letter-spacing: -0.03em;
}

.welcome-card__copy {
  margin: 0;
  color: var(--muted);
  line-height: 1.8;
}

.welcome-card__quote {
  margin: 0;
  padding: 18px 20px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--primary) 10%, transparent 90%);
  border: 1px solid color-mix(in srgb, var(--primary) 18%, transparent 82%);
  color: var(--text-strong);
  line-height: 1.9;
  font-size: 15px;
}

.welcome-card__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

:deep(.welcome-dialog .el-dialog) {
  border-radius: var(--radius-md);
}

:deep(.el-menu-item) {
  margin-bottom: 8px;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  height: auto;
  min-height: 72px;
  padding: 14px 16px !important;
  line-height: 1.4 !important;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  transition: transform var(--transition-fast), background var(--transition-base), border-color var(--transition-base);
}

:deep(.el-menu-item:hover) {
  transform: translateX(4px);
  background: color-mix(in srgb, var(--primary) 10%, transparent 90%) !important;
  border-color: var(--line-soft);
}

:deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, color-mix(in srgb, var(--primary) 16%, transparent 84%), color-mix(in srgb, var(--secondary) 8%, transparent 92%)) !important;
  border-color: var(--line);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, white 3%, transparent 97%);
}

@media (max-width: 1080px) {
  .topbar {
    margin: 14px 14px 0;
    padding: 16px 18px;
    flex-direction: column;
    align-items: stretch;
  }

  .topbar__left,
  .topbar__right {
    justify-content: space-between;
  }

  .topbar__search {
    min-width: 0;
    flex: 1;
  }

  .content {
    padding: 14px;
  }
}

@media (max-width: 720px) {
  .topbar__right {
    flex-direction: column;
    align-items: stretch;
  }

  .topbar__insight {
    justify-content: space-between;
  }
}
</style>
