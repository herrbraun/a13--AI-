import type { AgentSessionResult, CareerService, ChatPayload, JobPostingQuery, JobQuery, LoginPayload, ProfileHistoryQuery, RegisterPayload, ReportGeneratePayload, ReportHistoryQuery, ReportPolishPayload, ReportUpdatePayload } from '@/types/api';
import type { AgentMessage, AgentSessionSummary, ManualProfileEntry, ReportDetail, ReportHistoryItem, ReportPolishResult } from '@/types/domain';
import { buildMatchResult, seedJobGraphs, seedJobPostings, seedJobProfiles, seedJobs, seedProfileDetails, seedProfileHistory } from './data';

const wait = (ms = 400) => new Promise((resolve) => window.setTimeout(resolve, ms));

let currentProfileHistory = [...seedProfileHistory];
let latestProfileId = currentProfileHistory[0]?.profileId ?? '1025';
let reportCounter = 8002;
let currentReportHistory: ReportHistoryItem[] = [
  {
    reportId: '8001',
    reportName: '数据分析师匹配度报告',
    targetCategoryName: '数据分析师',
    overallScore: 86,
    createdAt: '2026-04-05 15:30:00'
  },
  {
    reportId: '8000',
    reportName: '前端开发工程师匹配度报告',
    targetCategoryName: '前端开发工程师',
    overallScore: 78,
    createdAt: '2026-04-04 10:15:00'
  }
];
const currentReportDetails: Record<string, ReportDetail> = {
  '8001': buildGeneratedReportDetail('8001', 'category-data-analyst'),
  '8000': buildGeneratedReportDetail('8000', 'category-frontend')
};
let currentAgentSessions: AgentSessionSummary[] = [
  {
    id: 'session-agent-1',
    title: '职业方向咨询',
    createdAt: '2026-04-09 09:30:00',
    updatedAt: '2026-04-09 09:45:00'
  },
  {
    id: 'session-agent-2',
    title: '简历优化建议',
    createdAt: '2026-04-08 16:10:00',
    updatedAt: '2026-04-08 16:18:00'
  }
];
let currentAgentMessages: Record<string, AgentMessage[]> = {
  'session-agent-1': [
    {
      id: 'msg-agent-1',
      sessionId: 'session-agent-1',
      role: 'user',
      content: '我适合做数据分析师还是 AI 产品经理？',
      timestamp: '2026-04-09T09:30:00.000Z',
      streamState: 'complete'
    },
    {
      id: 'msg-agent-2',
      sessionId: 'session-agent-1',
      role: 'assistant',
      content: '如果你对数据指标敏感，且愿意长期沉淀 SQL、Python 和业务分析能力，数据分析师会更合适；如果你更擅长沟通协同和场景抽象，可以考虑 AI 产品经理。',
      timestamp: '2026-04-09T09:30:20.000Z',
      streamState: 'complete'
    }
  ],
  'session-agent-2': [
    {
      id: 'msg-agent-3',
      sessionId: 'session-agent-2',
      role: 'user',
      content: '简历里最该补什么？',
      timestamp: '2026-04-08T16:10:00.000Z',
      streamState: 'complete'
    },
    {
      id: 'msg-agent-4',
      sessionId: 'session-agent-2',
      role: 'assistant',
      content: '优先补齐量化成果、项目角色和岗位关键词，这三项最直接影响简历的识别效率。',
      timestamp: '2026-04-08T16:10:18.000Z',
      streamState: 'complete'
    }
  ]
};

function makeId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function agentReply(text: string) {
  if (text.includes('数据分析师')) {
    return '如果你想成为数据分析师，优先补齐 SQL、Python 和业务指标拆解能力，再用 2 个完整案例验证结果表达能力。';
  }
  if (text.includes('简历')) {
    return '简历建议突出岗位关键词、量化项目成果，并把最能证明能力的经历前置展示。';
  }
  return '建议先确定目标岗位，再从技能、项目、实习三条线同步推进，形成可以证明能力的闭环。';
}

function cloneAgentMessage(message: AgentMessage): AgentMessage {
  return { ...message };
}

function cloneAgentSession(session: AgentSessionSummary): AgentSessionSummary {
  return { ...session };
}

function updateSessionTitle(sessionId: string, content: string) {
  currentAgentSessions = currentAgentSessions.map((session) =>
    session.id === sessionId
      ? {
          ...session,
          title: session.title === '新对话' ? content.slice(0, 18) || session.title : session.title,
          updatedAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
        }
      : session
  );
}

function ensureAgentSession(sessionId: string) {
  const exists = currentAgentSessions.some((item) => item.id === sessionId);
  if (!exists) {
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    currentAgentSessions = [
      {
        id: sessionId,
        title: '新对话',
        createdAt,
        updatedAt: createdAt
      },
      ...currentAgentSessions
    ];
    currentAgentMessages[sessionId] = [];
  }
}

function buildGeneratedReportDetail(reportId: string, targetCategoryId: string, profileId = latestProfileId): ReportDetail {
  const profile = seedProfileDetails[profileId] ?? seedProfileDetails['1025'];
  const match = buildMatchResult(targetCategoryId, profile);
  return {
    reportId,
    targetCategoryId,
    matchAnalysis: {
      overallScore: match.overallScore,
      dimensions: {
        basicRequirements: {
          score: match.dimensions[0]?.score ?? 0,
          analysis: '基础条件与目标岗位较为贴合，具备继续深入准备的现实基础。',
          gap: '建议继续校准目标岗位要求，保持画像信息完整。'
        },
        professionalSkills: {
          score: match.dimensions[1]?.score ?? 0,
          analysis: '专业技能已具备一定相关性，但仍需通过项目和作品强化证明材料。',
          gap: match.gaps[0]?.category ? `当前主要短板集中在${match.gaps[0].category}` : '建议继续补齐核心技能缺口。'
        },
        professionalQuality: {
          score: match.dimensions[2]?.score ?? 0,
          analysis: '画像显示具备较好的沟通协作和执行潜力，适合进入岗位准备阶段。',
          gap: match.gaps[1]?.category ? `还需补充${match.gaps[1].category}方面的真实案例` : '建议继续补充协作与表达证明。'
        },
        developmentPotential: {
          score: match.dimensions[3]?.score ?? 0,
          analysis: '长期发展潜力较好，具备持续迭代技能栈和岗位认知的空间。',
          gap: match.gaps[2]?.category ? `后续可重点提升${match.gaps[2].category}` : '建议持续跟踪行业变化。'
        }
      }
    },
    careerPath: [
      {
        stageEnum: 'ENTRY',
        stageName: `${match.jobTitle}`,
        timeline: '毕业后 1-3 年',
        coreObjective: '夯实核心技能，形成可独立交付的项目与岗位实践能力。'
      },
      {
        stageEnum: 'SENIOR',
        stageName: `高级${match.jobTitle}`,
        timeline: '毕业后 3-5 年',
        coreObjective: '进入复杂场景与核心模块，积累方法论与跨团队协作能力。'
      }
    ],
    actionPlan: {
      shortTerm: [
        '围绕目标岗位补齐关键技能缺口，完成至少 1 个对标案例。',
        '每周拆解 2 份岗位 JD，持续更新求职材料。'
      ],
      midTerm: [
        '争取 1 段与目标岗位高度相关的实习或项目经历。',
        '沉淀 2 个可展示成果，并形成结构化复盘。'
      ],
      evaluationMetrics: [
        '每月新增 1 个可展示成果',
        '每两周复盘 1 次岗位差距',
        '维持稳定的学习与投递节奏'
      ]
    }
  };
}

function buildReportHistoryItem(detail: ReportDetail): ReportHistoryItem {
  const targetJob = seedJobs.find((item) => item.id === detail.targetCategoryId)?.title ?? '目标岗位';
  return {
    reportId: detail.reportId,
    reportName: `${targetJob}匹配度报告`,
    targetCategoryName: targetJob,
    overallScore: detail.matchAnalysis.overallScore,
    createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19)
  };
}

export const mockService: CareerService = {
  async register(payload: RegisterPayload) {
    await wait(350);
    return {
      userId: makeId('user')
    };
  },
  async login(payload: LoginPayload) {
    await wait(380);
    return {
      token: `mock-token-${payload.username}`,
      userName: payload.username,
      userId: makeId('user')
    };
  },
  async logout() {
    await wait(120);
  },
  async getProfileHistory(query: ProfileHistoryQuery) {
    await wait(220);
    const start = (query.page - 1) * query.limit;
    return {
      list: currentProfileHistory.slice(start, start + query.limit),
      total: currentProfileHistory.length,
      page: query.page,
      limit: query.limit
    };
  },
  async createManualProfile(payload: ManualProfileEntry) {
    await wait(900);
    const profileId = String(1026 + currentProfileHistory.length);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    currentProfileHistory = [
      {
        profileId,
        inputType: 'MANUAL',
        title: `${payload.education.university}_${payload.education.major}_手动录入`,
        completeness: 86,
        competitiveness: 80,
        createdAt
      },
      ...currentProfileHistory
    ];
    seedProfileDetails[profileId] = {
      profileId,
      inputType: 'MANUAL',
      completeness: 86,
      competitiveness: 80,
      radarScores: {
        technical: 82,
        certificate: 64,
        innovation: 84,
        learning: 88,
        stressTolerance: 78,
        communication: 81,
        internship: 69
      },
      aiEvaluation: `${payload.education.major} 方向基础较好，具备一定项目与技能沉淀。建议围绕目标岗位继续强化证书储备、真实业务项目和实习经历，进一步提升竞争力。`,
      createdAt
    };
    latestProfileId = profileId;
    return { profileId };
  },
  async createResumeProfile(file: File) {
    await wait(1100);
    const profileId = String(1026 + currentProfileHistory.length);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    currentProfileHistory = [
      {
        profileId,
        inputType: 'FILE',
        title: file.name,
        completeness: 91,
        competitiveness: 84,
        createdAt
      },
      ...currentProfileHistory
    ];
    seedProfileDetails[profileId] = {
      profileId,
      inputType: 'FILE',
      completeness: 91,
      competitiveness: 84,
      radarScores: {
        technical: 84,
        certificate: 66,
        innovation: 78,
        learning: 87,
        stressTolerance: 80,
        communication: 79,
        internship: 73
      },
      aiEvaluation: '系统已基于上传简历完成智能解析。当前画像完整度较高，建议在简历版本稳定后继续补充针对目标岗位的项目成果与量化表达。',
      createdAt
    };
    latestProfileId = profileId;
    return { profileId };
  },
  async getProfileDetail(profileId: string) {
    await wait(260);
    return seedProfileDetails[profileId] ?? seedProfileDetails['1025'];
  },
  async deleteProfile(profileId: string) {
    await wait(180);
    currentProfileHistory = currentProfileHistory.filter((item) => item.profileId !== profileId);
    delete seedProfileDetails[profileId];
    if (latestProfileId === profileId) {
      latestProfileId = currentProfileHistory[0]?.profileId ?? '';
    }
  },
  async getRecommendedJobs(profileId: string) {
    await wait(520);
    const profile = seedProfileDetails[profileId] ?? seedProfileDetails[latestProfileId] ?? seedProfileDetails['1025'];
    const candidates = seedJobs.slice(0, 3);
    return candidates.map((job, index) => ({
      categoryId: job.id,
      categoryName: job.title,
      matchReason: `该方向与当前画像的学习能力、专业技能和项目沉淀较为契合，推荐优先级第 ${index + 1}。当前画像完整度 ${profile.completeness}，竞争力 ${profile.competitiveness}，适合继续围绕${job.title}补充证明材料。`
    }));
  },
  async getJobs(query: JobQuery) {
    await wait(260);
    const filtered = seedJobs.filter((item) => {
      const keyword = query.keyword.trim().toLowerCase();
      if (!keyword) {
        return true;
      }
      return [item.title, item.industry, ...item.tags]
        .join(' ')
        .toLowerCase()
        .includes(keyword);
    });
    const start = (query.page - 1) * query.limit;
    const list = filtered.slice(start, start + query.limit);
    return {
      list,
      total: filtered.length,
      page: query.page,
      limit: query.limit
    };
  },
  async getJobProfile(categoryId: string) {
    await wait(280);
    return seedJobProfiles[categoryId] ?? seedJobProfiles['category-data-analyst'];
  },
  async getJobGraph(categoryId: string) {
    await wait(240);
    return seedJobGraphs[categoryId] ?? seedJobGraphs['category-data-analyst'];
  },
  async getJobPostings(query: JobPostingQuery) {
    await wait(300);
    const source = seedJobPostings[query.categoryId] ?? seedJobPostings['category-data-analyst'];
    const start = (query.page - 1) * query.limit;
    const list = source.slice(start, start + query.limit);
    return {
      list,
      total: source.length,
      page: query.page,
      limit: query.limit
    };
  },
  async generateReport(payload: ReportGeneratePayload) {
    await wait(420);
    const reportId = String(reportCounter++);
    const detail = buildGeneratedReportDetail(reportId, payload.targetCategoryId, payload.profileId);
    currentReportDetails[reportId] = detail;
    currentReportHistory = [buildReportHistoryItem(detail), ...currentReportHistory];
    return { reportId };
  },
  async getReport(reportId: string) {
    await wait(260);
    return currentReportDetails[reportId] ?? currentReportDetails['8001'];
  },
  async getReportHistory(query: ReportHistoryQuery) {
    await wait(240);
    const start = (query.page - 1) * query.limit;
    return {
      list: currentReportHistory.slice(start, start + query.limit),
      total: currentReportHistory.length,
      page: query.page,
      limit: query.limit
    };
  },
  async updateReport(reportId: string, payload: ReportUpdatePayload) {
    await wait(260);
    currentReportDetails[reportId] = {
      reportId,
      targetCategoryId: payload.targetCategoryId,
      matchAnalysis: {
        overallScore: payload.matchAnalysis.overallScore,
        dimensions: {
          basicRequirements: { ...payload.matchAnalysis.dimensions.basicRequirements },
          professionalSkills: { ...payload.matchAnalysis.dimensions.professionalSkills },
          professionalQuality: { ...payload.matchAnalysis.dimensions.professionalQuality },
          developmentPotential: { ...payload.matchAnalysis.dimensions.developmentPotential }
        }
      },
      careerPath: payload.careerPath.map((item) => ({ ...item })),
      actionPlan: {
        shortTerm: [...payload.actionPlan.shortTerm],
        midTerm: [...payload.actionPlan.midTerm],
        evaluationMetrics: [...payload.actionPlan.evaluationMetrics]
      }
    };
    currentReportHistory = currentReportHistory.map((item) =>
      item.reportId === reportId ? buildReportHistoryItem(currentReportDetails[reportId]) : item
    );
  },
  async polishReportModule(reportId: string, payload: ReportPolishPayload): Promise<ReportPolishResult> {
    await wait(360);
    const polishedContent = JSON.parse(JSON.stringify(payload.draftContent)) as Record<string, unknown>;
    const missingFeedback =
      payload.moduleName === 'action_plan'
        ? ['建议补充更明确的量化评估指标', '中期计划可以加入更具体的项目或实习目标']
        : [];

    if (payload.moduleName === 'action_plan') {
      const shortTerm = Array.isArray(polishedContent.short_term) ? polishedContent.short_term.map(String) : [];
      const midTerm = Array.isArray(polishedContent.mid_term) ? polishedContent.mid_term.map(String) : [];
      const evaluationMetrics = Array.isArray(polishedContent.evaluation_metrics)
        ? polishedContent.evaluation_metrics.map(String)
        : [];

      polishedContent.short_term = [
        ...shortTerm,
        '将每周学习安排拆解为可执行清单，并记录完成率与复盘结论。'
      ];
      polishedContent.mid_term = [
        ...midTerm,
        '围绕目标岗位完成 1 段真实业务项目或高相关实习经历。'
      ];
      polishedContent.evaluation_metrics = [
        ...evaluationMetrics,
        '每月新增 1 份可展示的项目成果或案例复盘'
      ];
    }

    return {
      isComplete: missingFeedback.length === 0,
      completeScore: missingFeedback.length === 0 ? 96 : 86,
      completeMessage: missingFeedback.length === 0 ? '行动计划内容完整，可继续保存。' : '已完成大部分报告内容，建议继续补充计划细节。',
      missingFeedback,
      polishedContent
    };
  },
  async createAgentSession(): Promise<AgentSessionResult> {
    await wait(180);
    const sessionId = makeId('session');
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    currentAgentSessions = [
      {
        id: sessionId,
        title: '新对话',
        createdAt,
        updatedAt: createdAt
      },
      ...currentAgentSessions
    ];
    currentAgentMessages[sessionId] = [];
    return { sessionId };
  },
  async getAgentSessions() {
    await wait(220);
    return currentAgentSessions.map(cloneAgentSession);
  },
  async getAgentSessionMessages(sessionId: string) {
    await wait(220);
    return (currentAgentMessages[sessionId] ?? []).map(cloneAgentMessage);
  },
  async deleteAgentSession(sessionId: string) {
    await wait(160);
    currentAgentSessions = currentAgentSessions.filter((item) => item.id !== sessionId);
    delete currentAgentMessages[sessionId];
  },
  async chatWithAgent(payload: ChatPayload) {
    ensureAgentSession(payload.sessionId);
    const reply = agentReply(payload.message);
    const createdAt = new Date().toISOString();
    const userMessage: AgentMessage = {
      id: makeId('msg'),
      sessionId: payload.sessionId,
      role: 'user',
      content: payload.message,
      timestamp: createdAt,
      streamState: 'complete'
    };
    const assistantMessage: AgentMessage = {
      id: makeId('msg'),
      sessionId: payload.sessionId,
      role: 'assistant',
      content: reply,
      timestamp: new Date().toISOString(),
      streamState: 'complete'
    };

    currentAgentMessages[payload.sessionId] = [
      ...(currentAgentMessages[payload.sessionId] ?? []),
      userMessage,
      assistantMessage
    ];
    updateSessionTitle(payload.sessionId, payload.message);

    for (const chunk of reply.split(/(?<=。|，|；|\s)/)) {
      if (chunk) {
        payload.onChunk?.(chunk);
        await wait(40);
      }
    }
  }
};
