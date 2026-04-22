import { adaptMatchResult } from '@/services/adapters';

describe('adapters', () => {
  it('clones match result collections', () => {
    const source = {
      jobId: 'job-1',
      jobTitle: '数据分析师',
      overallScore: 82,
      dimensions: [{ name: '职业技能', score: 84, weight: 0.4 }],
      gaps: [{ category: '项目经验', current: 60, target: 85 }],
      strengths: ['学习快'],
      suggestions: ['补一个实习']
    };

    const result = adaptMatchResult(source);

    result.dimensions[0].score = 100;
    result.gaps[0].current = 10;
    result.strengths.push('沟通好');

    expect(source.dimensions[0].score).toBe(84);
    expect(source.gaps[0].current).toBe(60);
    expect(source.strengths).toEqual(['学习快']);
  });
});
