<template>
  <div class="bubble" :class="`bubble--${message.role}`">
    <div class="bubble__meta">
      <span>{{ message.role === 'user' ? '你' : 'AI 职业顾问' }}</span>
      <span>{{ time }}</span>
    </div>
    <div
      v-if="message.role === 'assistant'"
      class="bubble__content bubble__content--markdown"
      v-html="renderedContent"
    ></div>
    <div v-else class="bubble__content">
      {{ displayContent }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MarkdownIt from 'markdown-it';
import type { AgentMessage } from '@/types/domain';

const props = defineProps<{
  message: AgentMessage;
}>();

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true
});

const markdownLineBreakToken = 'A13_MARKDOWN_LINE_BREAK_TOKEN';

const displayContent = computed(() => normalizeMarkdownContent(props.message.content || (props.message.streamState === 'streaming' ? '正在生成回复...' : '')));
const renderedContent = computed(() => md.render(displayContent.value).split(markdownLineBreakToken).join('<br>'));
const time = computed(() => new Date(props.message.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));

function normalizeMarkdownContent(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, markdownLineBreakToken)
    .replace(/&nbsp;/gi, ' ')
    .replace(/\n{3,}/g, '\n\n');
}
</script>

<style scoped lang="scss">
.bubble {
  position: relative;
  max-width: 82%;
  padding: 18px;
  border-radius: var(--radius-md);
  display: grid;
  gap: 10px;
  border: 1px solid transparent;
  transition:
    transform var(--transition-base),
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.bubble--user {
  justify-self: end;
  background: linear-gradient(135deg, color-mix(in srgb, var(--primary-strong) 80%, white 20%), color-mix(in srgb, var(--secondary) 70%, transparent 30%));
  color: white;
  box-shadow: 0 20px 40px color-mix(in srgb, var(--primary-strong) 18%, transparent 82%);
}

.bubble--assistant {
  background: color-mix(in srgb, var(--bg-elevated) 84%, transparent 16%);
  border-color: var(--line);
  box-shadow: var(--shadow-soft);
}

.bubble:hover {
  transform: translateY(-2px);
}

.bubble--assistant:hover {
  border-color: var(--line-strong);
}

.bubble__meta {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  font-size: 12px;
  opacity: 0.86;
}

.bubble__content {
  white-space: pre-wrap;
  line-height: 1.8;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.bubble__content--markdown {
  white-space: normal;
}

.bubble__content--markdown :deep(*) {
  margin-top: 0;
}

.bubble__content--markdown :deep(h1),
.bubble__content--markdown :deep(h2),
.bubble__content--markdown :deep(h3),
.bubble__content--markdown :deep(h4) {
  margin: 14px 0 8px;
  font-size: 16px;
  line-height: 1.5;
  color: var(--text-primary);
}

.bubble__content--markdown :deep(p) {
  margin: 0 0 10px;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.bubble__content--markdown :deep(ul),
.bubble__content--markdown :deep(ol) {
  margin: 8px 0 12px;
  padding-left: 22px;
}

.bubble__content--markdown :deep(li) {
  margin: 4px 0;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.bubble__content--markdown :deep(table) {
  display: block;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  margin: 10px 0 14px;
}

.bubble__content--markdown :deep(th),
.bubble__content--markdown :deep(td) {
  min-width: 96px;
  padding: 8px 10px;
  border: 1px solid var(--line);
  vertical-align: top;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.bubble__content--markdown :deep(th) {
  background: color-mix(in srgb, var(--bg-muted) 72%, transparent 28%);
  color: var(--text-primary);
}

.bubble__content--markdown :deep(hr) {
  height: 1px;
  border: 0;
  margin: 14px 0;
  background: var(--line);
}

.bubble__content--markdown :deep(strong) {
  color: var(--text-primary);
  font-weight: 700;
}

.bubble__content--markdown :deep(code) {
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-muted) 76%, transparent 24%);
  color: var(--accent);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.bubble__content--markdown :deep(pre) {
  overflow: auto;
  padding: 12px;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--bg-muted) 72%, transparent 28%);
  border: 1px solid var(--line-soft);
}

.bubble__content--markdown :deep(pre code) {
  padding: 0;
  background: transparent;
}

.bubble__content--markdown :deep(a) {
  color: var(--primary);
}
</style>
