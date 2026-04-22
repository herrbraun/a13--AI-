<template>
  <transition name="overlay-fade">
    <div v-if="visible" class="overlay">
      <div class="overlay__card glass-panel">
        <div class="overlay__rings">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <span class="status-pill">AI 履历解析中</span>
        <h2>{{ title }}</h2>
        <p>{{ message }}</p>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean;
  title: string;
  message: string;
}>();
</script>

<style scoped lang="scss">
.overlay {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 24px;
  background: color-mix(in srgb, var(--bg-deep) 70%, transparent 30%);
  backdrop-filter: blur(14px);
}

.overlay__card {
  width: min(520px, 100%);
  padding: 30px;
  display: grid;
  gap: 16px;
  text-align: center;
}

.overlay__card h2,
.overlay__card p {
  margin: 0;
}

.overlay__card h2 {
  color: var(--text-strong);
  font-size: 30px;
  letter-spacing: -0.03em;
}

.overlay__card p {
  color: var(--muted);
  line-height: 1.8;
}

.overlay__rings {
  position: relative;
  width: 126px;
  height: 126px;
  margin: 6px auto 0;
}

.overlay__rings span {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--primary) 36%, transparent 64%);
  animation: ripple 2.4s ease-out infinite;
}

.overlay__rings span:nth-child(2) {
  animation-delay: 0.6s;
}

.overlay__rings span:nth-child(3) {
  animation-delay: 1.2s;
}

.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: opacity var(--transition-base);
}

.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}

@keyframes ripple {
  0% {
    transform: scale(0.42);
    opacity: 0.2;
  }

  60% {
    opacity: 0.78;
  }

  100% {
    transform: scale(1);
    opacity: 0;
  }
}
</style>
