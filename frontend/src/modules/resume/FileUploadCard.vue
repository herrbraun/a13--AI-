<template>
  <div class="glass-panel upload-card fade-slide">
    <div class="upload-card__copy">
      <h3>简历输入</h3>
      <p>支持简历文件</p>
    </div>

    <label class="upload-card__dropzone">
      <input class="upload-card__input" type="file" accept=".pdf,.doc,.docx" @change="handleChange" />
      <div class="upload-card__title">{{ file ? file.name : '拖拽或点击选择简历文件' }}</div>
      <div class="soft-text">{{ file ? formatSize(file.size) : '最新求职版本' }}</div>
    </label>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  file: File | null;
}>();

const emit = defineEmits<{
  select: [file: File | null];
}>();

function handleChange(event: Event) {
  const target = event.target as HTMLInputElement;
  emit('select', target.files?.[0] ?? null);
}

function formatSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}
</script>

<style scoped lang="scss">
.upload-card {
  padding: 32px;
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 24px;
  align-items: stretch;
}

.upload-card__copy h3 {
  margin: 0 0 12px;
  font-size: 36px;
  line-height: 1;
  text-transform: uppercase;
  color: var(--text-strong);
}

.upload-card__copy p {
  margin: 0;
  color: var(--muted);
  line-height: 1.8;
}

.upload-card__dropzone {
  display: grid;
  gap: 14px;
  padding: 28px;
  border-radius: var(--radius-md);
  border: 1px dashed color-mix(in srgb, var(--primary) 36%, transparent 64%);
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--bg-elevated) 76%, transparent 24%), color-mix(in srgb, var(--bg-panel-strong) 88%, transparent 12%)),
    linear-gradient(90deg, color-mix(in srgb, var(--primary) 12%, transparent 88%), transparent 36%);
  cursor: pointer;
  transition: transform var(--transition-base), border-color var(--transition-base), box-shadow var(--transition-base);
}

.upload-card__dropzone:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--primary) 56%, transparent 44%);
  box-shadow: var(--shadow-glow);
}

.upload-card__title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-strong);
}

.upload-card__input {
  display: none;
}

@media (max-width: 760px) {
  .upload-card {
    grid-template-columns: 1fr;
  }
}
</style>
