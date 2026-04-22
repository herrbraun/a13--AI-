import { createPinia, setActivePinia } from 'pinia';

const serviceMocks = vi.hoisted(() => ({
  generateReport: vi.fn(async () => ({ reportId: 'r-1001' })),
  getReportHistory: vi.fn(async () => ({
    list: [
      {
        reportId: 'r-1001',
        reportName: '数据分析师匹配度报告',
        targetCategoryName: '数据分析师',
        overallScore: 86,
        createdAt: '2026-04-08 12:00:00'
      }
    ],
    total: 1,
    page: 1,
    limit: 10
  })),
  polishReportModule: vi.fn(async () => ({
    isComplete: false,
    completeScore: 86,
    completeMessage: '已完成大部分内容，建议继续补充。',
    missingFeedback: ['建议补充量化指标'],
    polishedContent: {
      short_term: ['补齐核心技能案例'],
      mid_term: ['完成相关实习经历'],
      evaluation_metrics: ['每月新增 1 个项目成果']
    }
  }))
}));

vi.mock('@/services', () => ({
  careerService: {
    generateReport: serviceMocks.generateReport,
    getReport: vi.fn(),
    getReportHistory: serviceMocks.getReportHistory,
    updateReport: vi.fn(),
    polishReportModule: serviceMocks.polishReportModule
  }
}));

import { useReportStore } from '@/stores/report';

describe('report store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('refreshes history after generating a report', async () => {
    const store = useReportStore();

    await store.generateReport('profile-1', 'category-data-analyst');

    expect(serviceMocks.generateReport).toHaveBeenCalledWith({
      profileId: 'profile-1',
      targetCategoryId: 'category-data-analyst'
    });
    expect(serviceMocks.getReportHistory).toHaveBeenCalledWith({
      page: 1,
      limit: 10
    });
    expect(store.currentReportId).toBe('r-1001');
    expect(store.history[0]?.reportId).toBe('r-1001');
  });

  it('stores module polish result for the current report', async () => {
    const store = useReportStore();

    await store.polishModule('r-1001', 'action_plan', {
      short_term: ['旧短期计划'],
      mid_term: ['旧中期计划'],
      evaluation_metrics: ['旧评估指标']
    });

    expect(serviceMocks.polishReportModule).toHaveBeenCalledWith('r-1001', {
      moduleName: 'action_plan',
      draftContent: {
        short_term: ['旧短期计划'],
        mid_term: ['旧中期计划'],
        evaluation_metrics: ['旧评估指标']
      }
    });
    expect(store.modulePolishResult?.missingFeedback).toEqual(['建议补充量化指标']);
    expect(store.reportState).toBe('success');
  });
});
