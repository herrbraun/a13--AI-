<template>
  <div class="fade-slide">
    <div class="page-header">
      <div>
        <h1 class="page-title">AI 职业咨询</h1>
        <p class="page-subtitle">会话、追问、策略</p>
      </div>
      <div class="status-pill">{{ agentStore.state === 'loading' ? '正在流式回复' : '会话在线' }}</div>
    </div>

    <section class="section-card profile-context-card" :class="{ 'profile-context-card--empty': !latestProfile }">
      <div class="profile-context-card__icon">AI</div>
      <div>
        <h2>{{ latestProfile ? `已接入当前能力画像：${latestProfile.title}` : '当前暂无能力画像' }}</h2>
        <p>
          {{
            latestProfile
              ? '咨询将结合你的七维能力、证书、项目经历和 AI 评语生成建议'
              : '咨询将基于通用职业规划建议回答。上传简历或手动录入后，可获得更个性化的职业建议'
          }}
        </p>
        <div v-if="latestProfile" class="profile-context-card__meta">
          <span>{{ latestProfile.inputType === 'FILE' ? '简历解析' : '手动录入' }}</span>
          <span>完整度 {{ latestProfile.completeness }}</span>
          <span>竞争力 {{ latestProfile.competitiveness }}</span>
          <span>{{ latestProfile.createdAt }}</span>
        </div>
      </div>
    </section>

    <div class="agent-layout">
      <aside class="section-card session-panel">
        <div class="session-panel__head">
          <div>
            <h2 class="section-title">历史会话</h2>
          </div>
          <el-button type="primary" plain :loading="agentStore.sessionsState === 'loading'" @click="handleCreateSession">新建对话</el-button>
        </div>

        <el-alert v-if="agentStore.errorMessage" :title="agentStore.errorMessage" type="error" :closable="false" show-icon />

        <el-skeleton v-if="agentStore.sessionsState === 'loading' && !agentStore.sessions.length" :rows="6" animated />

        <el-empty v-else-if="!agentStore.sessions.length" description="暂无会话" />

        <div v-else class="session-list">
          <button
            v-for="session in agentStore.sessions"
            :key="session.id"
            type="button"
            class="session-item"
            :class="{ 'session-item--active': session.id === agentStore.activeSessionId }"
            @click="handleOpenSession(session.id)"
          >
            <div class="session-item__head">
              <strong>{{ session.title || '未命名会话' }}</strong>
              <el-button
                text
                type="danger"
                class="session-item__delete"
                @click.stop="handleDeleteSession(session.id)"
              >
                删除
              </el-button>
            </div>
            <div class="session-item__time">更新于 {{ session.updatedAt }}</div>
          </button>
        </div>
      </aside>

      <div class="chat-stack">
        <section class="section-card chat-panel">
          <div class="chat-panel__status">
            <span class="chat-panel__pulse"></span>
            <span>{{ agentStore.state === 'loading' ? 'AI 正在整理回复' : '会话保持在线' }}</span>
          </div>

          <el-skeleton v-if="agentStore.messagesState === 'loading' && !agentStore.messages.length" :rows="8" animated />

          <div v-else-if="agentStore.messages.length" class="chat-list">
            <ChatBubble v-for="message in agentStore.messages" :key="message.id" :message="message" />
          </div>
          <el-empty v-else description="暂无消息" />
        </section>

        <section class="section-card composer-panel">
          <h2 class="section-title">发起咨询</h2>
          <el-input v-model="draft" type="textarea" :rows="6" placeholder="例如：我适合做数据分析师还是 AI 产品经理？接下来三个月应该如何准备？" />
          <div class="actions">
            <el-button type="primary" :loading="agentStore.state === 'loading'" @click="handleSend">发送问题</el-button>
            <el-button v-if="lastUserMessage" @click="draft = lastUserMessage">重发上一条问题</el-button>
          </div>
          <div class="section-title tips-title">推荐问题</div>
          <div class="tag-list">
            <span v-for="item in tips" :key="item" class="tag selectable" @click="draft = item">{{ item }}</span>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import ChatBubble from './ChatBubble.vue';
import { useAgentStore } from '@/stores/agent';
import { useProfileStore } from '@/stores/profile';

const agentStore = useAgentStore();
const profileStore = useProfileStore();
const draft = ref('');

const tips = [
  '我适合做数据分析师还是 AI 产品经理？',
  '如果目标是前端开发工程师，三个月准备计划怎么排？',
  '职业规划报告里最该补充哪些内容？'
];

const lastUserMessage = computed(() => [...agentStore.messages].reverse().find((item) => item.role === 'user')?.content ?? '');
const latestProfile = computed(() => profileStore.history[0] ?? null);

onMounted(async () => {
  try {
    await Promise.all([
      agentStore.bootstrap(),
      profileStore.history.length ? Promise.resolve() : profileStore.fetchHistory(1, 1).catch(() => null)
    ]);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '初始化 AI 会话失败');
  }
});

async function handleSend() {
  if (!draft.value.trim()) {
    return;
  }
  const question = draft.value.trim();
  draft.value = '';

  try {
    await agentStore.sendMessage(question);
  } catch {
    // Error state is already surfaced by the store and inline alert.
  }
}

async function handleCreateSession() {
  try {
    await agentStore.createSession();
    draft.value = '';
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '创建会话失败');
  }
}

async function handleOpenSession(sessionId: string) {
  try {
    await agentStore.openSession(sessionId);
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '切换会话失败');
  }
}

async function handleDeleteSession(sessionId: string) {
  try {
    await ElMessageBox.confirm('删除后将无法继续查看这条 AI 会话记录，是否继续？', '删除会话', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await agentStore.deleteSession(sessionId);
    ElMessage.success('会话已删除');
  } catch (error) {
    if (error === 'cancel') {
      return;
    }
    if (error && typeof error === 'object' && 'message' in error) {
      ElMessage.error(String(error.message));
      return;
    }
    if (error !== 'cancel') {
      ElMessage.error('删除会话失败');
    }
  }
}
</script>

<style scoped lang="scss">
.profile-context-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  margin-bottom: 20px;
  border-color: color-mix(in srgb, var(--accent) 42%, var(--line));
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--accent) 10%, transparent), transparent 56%),
    color-mix(in srgb, var(--bg-elevated) 86%, transparent 14%);
}

.profile-context-card--empty {
  border-color: color-mix(in srgb, var(--line-strong) 72%, var(--line));
  background: color-mix(in srgb, var(--bg-elevated) 84%, transparent 16%);
}

.profile-context-card__icon {
  width: 42px;
  height: 42px;
  border: 1px solid color-mix(in srgb, var(--accent) 52%, var(--line));
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  color: var(--accent);
  font-weight: 800;
  background: color-mix(in srgb, var(--accent) 12%, transparent 88%);
}

.profile-context-card h2 {
  margin: 0;
  color: var(--text-primary);
  font-size: 18px;
  line-height: 1.45;
}

.profile-context-card p {
  margin: 8px 0 0;
  color: var(--text-muted);
  line-height: 1.7;
}

.profile-context-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.profile-context-card__meta span {
  padding: 5px 8px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  color: var(--muted-strong);
  background: color-mix(in srgb, var(--bg-muted) 64%, transparent 36%);
  font-size: 12px;
}

.agent-layout {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 1px;
  align-items: start;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.agent-layout > .section-card,
.agent-layout > .chat-stack {
  border: 0;
  border-radius: 0;
}

.session-panel {
  position: sticky;
  top: 20px;
  display: grid;
  gap: 16px;
}

.session-panel__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.session-panel__subtitle {
  margin: 6px 0 0;
  color: var(--text-muted);
  line-height: 1.6;
}

.session-list {
  display: grid;
  gap: 1px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--line);
  overflow: hidden;
}

.session-item {
  width: 100%;
  border: 0;
  border-radius: 0;
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent 14%);
  padding: 16px;
  display: grid;
  gap: 8px;
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;
  transition:
    transform var(--motion-base),
    border-color var(--motion-base),
    box-shadow var(--motion-base),
    background-color var(--motion-base);
}

.session-item:hover,
.session-item:focus-visible {
  border-color: color-mix(in srgb, var(--primary) 50%, var(--line));
  box-shadow: inset 2px 0 0 var(--primary);
  outline: none;
}

.session-item--active {
  border-color: color-mix(in srgb, var(--primary) 56%, var(--line));
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--primary) 18%, transparent), transparent 58%),
    color-mix(in srgb, var(--bg-elevated) 90%, transparent 10%);
  box-shadow: inset 2px 0 0 var(--primary);
}

.session-item__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.session-item__delete {
  flex: 0 0 auto;
}

.session-item__time {
  color: var(--text-muted);
  font-size: 13px;
}

.chat-stack {
  display: grid;
  gap: 1px;
  background: var(--line);
}

.chat-stack > .section-card {
  border: 0;
  border-radius: 0;
}

.chat-panel {
  min-height: 52vh;
}

.chat-panel__status {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--bg-elevated) 72%, transparent 28%);
  border: 1px solid var(--line-soft);
  color: var(--muted-strong);
  font-size: 13px;
}

.chat-panel__pulse {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, var(--accent), var(--primary));
  box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 30%, transparent 70%);
  animation: pulse-ring 2.4s infinite;
}

.chat-list {
  display: grid;
  gap: 14px;
}

.actions {
  display: flex;
  gap: 12px;
  margin: 16px 0;
  flex-wrap: wrap;
}

.tips-title {
  margin-top: 18px;
}

.selectable {
  cursor: pointer;
}

@keyframes pulse-ring {
  0% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 32%, transparent 68%);
  }

  70% {
    box-shadow: 0 0 0 12px color-mix(in srgb, var(--accent) 0%, transparent 100%);
  }

  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 0%, transparent 100%);
  }
}

@media (max-width: 1100px) {
  .agent-layout {
    grid-template-columns: 1fr;
  }

  .session-panel {
    position: static;
  }
}

@media (max-width: 640px) {
  .actions,
  .session-panel__head,
  .session-item__head {
    flex-direction: column;
  }
}
</style>
