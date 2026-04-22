import { createPinia, setActivePinia } from 'pinia';

const serviceMocks = vi.hoisted(() => ({
  createAgentSession: vi.fn(async () => ({ sessionId: 'session-1' })),
  getAgentSessions: vi.fn(async () => [
    {
      id: 'session-1',
      title: '新对话',
      createdAt: '2026-04-11 10:00:00',
      updatedAt: '2026-04-11 10:00:00'
    }
  ]),
  getAgentSessionMessages: vi.fn(async () => []),
  deleteAgentSession: vi.fn(async () => undefined),
  chatWithAgent: vi.fn(async ({ onChunk }: { onChunk?: (chunk: string) => void }) => {
    onChunk?.('第一段回复');
    onChunk?.('第二段回复');
  })
}));

vi.mock('@/services', () => ({
  careerService: {
    createAgentSession: serviceMocks.createAgentSession,
    getAgentSessions: serviceMocks.getAgentSessions,
    getAgentSessionMessages: serviceMocks.getAgentSessionMessages,
    deleteAgentSession: serviceMocks.deleteAgentSession,
    chatWithAgent: serviceMocks.chatWithAgent
  }
}));

import { useAgentStore } from '@/stores/agent';

describe('agent store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('bootstraps with a fresh session when there is no current one', async () => {
    const store = useAgentStore();

    await store.bootstrap();

    expect(serviceMocks.getAgentSessions).toHaveBeenCalled();
    expect(serviceMocks.getAgentSessionMessages).toHaveBeenCalledWith('session-1');
    expect(store.activeSessionId).toBe('session-1');
  });

  it('streams assistant reply into the active conversation', async () => {
    const store = useAgentStore();
    await store.bootstrap();

    await store.sendMessage('你好');

    expect(serviceMocks.chatWithAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: 'session-1',
        message: '你好'
      })
    );
    expect(store.messages).toHaveLength(2);
    expect(store.messages[1]?.content).toBe('第一段回复第二段回复');
    expect(store.messages[1]?.streamState).toBe('complete');
  });
});
