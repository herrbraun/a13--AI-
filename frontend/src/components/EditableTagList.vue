<template>
  <div class="editor">
    <div class="tag-list">
      <span v-for="(item, index) in items" :key="`${item}-${index}`" class="tag tag--editable">
        {{ item }}
        <button class="tag__remove" type="button" @click="$emit('remove', index)">x</button>
      </span>
    </div>
    <div class="editor__input">
      <el-input v-model="draft" :placeholder="placeholder" @keyup.enter="submit" />
      <el-button @click="submit">添加</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

defineProps<{
  items: string[];
  placeholder: string;
}>();

const emit = defineEmits<{
  remove: [index: number];
  add: [value: string];
}>();

const draft = ref('');

function submit() {
  const value = draft.value.trim();
  if (!value) {
    return;
  }
  draft.value = '';
  emit('add', value);
}
</script>

<style scoped lang="scss">
.editor {
  display: grid;
  gap: 12px;
}

.editor__input {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
}

.tag--editable {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.tag__remove {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
</style>
