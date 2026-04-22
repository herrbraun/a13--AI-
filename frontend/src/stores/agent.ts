import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { careerService } from '@/services';
import type { AgentMessage, AgentSessionSummary, AsyncState } from '@/types/domain';

function messageId() {
  return Math.random().toString(36).slice(2, 10);
}

export const useAgentStore = defineStore('agent', () => {
  const sessions = ref<AgentSessionSummary[]>([]);
  const activeSessionId = ref('');
  const messages = ref<AgentMessage[]>([]);
  const state = ref<AsyncState>('idle');
  const sessionsState = ref<AsyncState>('idle');
  const messagesState = ref<AsyncState>('idle');
  const errorMessage = ref('');

  const activeSession = computed(() => sessions.value.find((item) => item.id === activeSessionId.value) ?? null);

  async function bootstrap() {
    await fetchSessions();

    if (!sessions.value.length) {
      await createSession();
      return;
    }

    if (!activeSessionId.value) {
      await openSession(sessions.value[0].id);
    }
  }

  async function fetchSessions() {
    sessionsState.value = 'loading';
    errorMessage.value = '';
    try {
      sessions.value = await careerService.getAgentSessions();
      sessionsState.value = 'success';
      return sessions.value;
    } catch (error) {
      sessionsState.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '获取会话列表失败';
      throw error;
    }
  }

  async function createSession() {
    sessionsState.value = 'loading';
    errorMessage.value = '';
    try {
      const result = await careerService.createAgentSession();
      await fetchSessions();
      await openSession(result.sessionId);
      sessionsState.value = 'success';
      return result.sessionId;
    } catch (error) {
      sessionsState.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '创建会话失败';
      throw error;
    }
  }

  async function openSession(sessionId: string) {
    activeSessionId.value = sessionId;
    messagesState.value = 'loading';
    errorMessage.value = '';
    try {
      messages.value = await careerService.getAgentSessionMessages(sessionId);
      messagesState.value = 'success';
      return messages.value;
    } catch (error) {
      messagesState.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '获取会话消息失败';
      throw error;
    }
  }

  async function deleteSession(sessionId: string) {
    sessionsState.value = 'loading';
    errorMessage.value = '';
    try {
      await careerService.deleteAgentSession(sessionId);
      sessions.value = sessions.value.filter((item) => item.id !== sessionId);

      if (activeSessionId.value === sessionId) {
        activeSessionId.value = '';
        messages.value = [];
        const nextSession = sessions.value[0];
        if (nextSession) {
          await openSession(nextSession.id);
        } else {
          await createSession();
        }
      }

      sessionsState.value = 'success';
    } catch (error) {
      sessionsState.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : '删除会话失败';
      throw error;
    }
  }

  async function sendMessage(content: string) {
    if (!activeSessionId.value) {
      await createSession();
    }

    const sessionId = activeSessionId.value;
    if (!sessionId) {
      throw new Error('当前没有可用会话');
    }

    const userMessage: AgentMessage = {
      id: messageId(),
      sessionId,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
      streamState: 'complete'
    };
    const assistantMessage: AgentMessage = {
      id: messageId(),
      sessionId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      streamState: 'streaming'
    };

    messages.value.push(userMessage, assistantMessage);
    const assistantIndex = messages.value.length - 1;
    state.value = 'loading';
    errorMessage.value = '';

    try {
      await careerService.chatWithAgent({
        sessionId,
        message: content,
        onChunk: (chunk) => {
          const current = messages.value[assistantIndex];
          if (!current) {
            return;
          }
          messages.value[assistantIndex] = {
            ...current,
            content: current.content + chunk
          };
        }
      });
      const current = messages.value[assistantIndex];
      if (current) {
        messages.value[assistantIndex] = {
          ...current,
          streamState: 'complete'
        };
      }
      state.value = 'success';
      try {
        await openSession(sessionId);
        await fetchSessions();
      } catch {
        // Keep the active chat usable even if the sidebar refresh fails.
      }
    } catch (error) {
      const current = messages.value[assistantIndex];
      if (current) {
        messages.value[assistantIndex] = {
          ...current,
          content: current.content || '连接中断，请重试刚才的问题。',
          streamState: 'error'
        };
      }
      state.value = 'error';
      errorMessage.value = error instanceof Error ? error.message : 'AI 回复失败';
      throw error;
    }
  }

  return {
    sessions,
    activeSessionId,
    activeSession,
    messages,
    state,
    sessionsState,
    messagesState,
    errorMessage,
    bootstrap,
    fetchSessions,
    createSession,
    openSession,
    deleteSession,
    sendMessage
  };
});
