import client, { getApiBaseUrl, getAuthToken } from './client';
import { encryptPassword } from './passwordEncryption';
import type {
  AgentSessionResult,
  CareerService,
  ChatPayload,
  JobPostingQuery,
  JobQuery,
  LoginPayload,
  ProfileHistoryQuery,
  ReportGeneratePayload,
  RegisterResult,
  RegisterPayload,
  ReportHistoryQuery,
  ReportPolishPayload,
  ReportUpdatePayload
} from '@/types/api';
import type { AgentMessage, AgentSessionSummary, AuthSession, JobGraph, JobPosting, JobProfile, JobRecommendation, JobSummary, ManualProfileEntry, ProfileHistoryItem, ReportDetail, ReportHistoryItem, ReportPolishResult, StudentProfileDetail } from '@/types/domain';

const AI_REQUEST_TIMEOUT = 90000;

interface AuthApiResponse {
  code: number;
  message: string;
  data: {
    token?: string;
    user_id?: string;
  } | null;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

interface JobCategoriesApiData {
  total: number;
  page: number;
  limit: number;
  items: Array<{
    category_id: string | number;
    category_name: string;
    salary_range: string;
    industry: string;
    active_postings_count: number;
    tags: string[];
  }>;
}

interface JobProfileApiData {
  job_id: string | number;
  job_name: string;
  description: string;
  ai_summary: string;
  radar_scores: {
    technical: number;
    certificate: number;
    innovation: number;
    learning: number;
    stress_tolerance: number;
    communication: number;
    internship: number;
  };
  details: {
    technical_skills: string[];
    certificates: string[];
    learning_requirements: string | string[];
  };
}

interface JobGraphApiData {
  nodes: Array<{
    id: string | number;
    name: string;
    type: string;
  }>;
  edges: Array<{
    source: string | number;
    target: string | number;
    relation_type: string;
    suggestions: string[] | string;
  }>;
}

interface JobPostingsApiData {
  total: number;
  page: number;
  limit: number;
  items: Array<{
    id: string | number;
    job_code: string;
    job_title: string;
    salary_range: string;
    company_name: string;
    location: string;
    industry: string;
    company_size: string;
    company_type: string | null;
    job_description: string | null;
    company_description: string | null;
  }>;
}

interface ProfileHistoryApiData {
  total: number;
  page: number;
  limit: number;
  items: Array<{
    profile_id: string | number;
    input_type: 'FILE' | 'MANUAL';
    title: string;
    score_completeness: number;
    score_competitiveness: number;
    created_at: string;
  }>;
}

interface ProfileGenerationApiData {
  profile_id: string | number;
}

interface ProfileDetailApiData {
  profile_id: string | number;
  input_type: 'FILE' | 'MANUAL';
  score_completeness: number;
  score_competitiveness: number;
  radar_scores: {
    technical: number;
    certificate: number;
    innovation: number;
    learning: number;
    stress_tolerance: number;
    communication: number;
    internship: number;
  };
  ai_evaluation: string;
  created_at: string;
}

interface ProfileRecommendationsApiData {
  recommendations: Array<{
    category_id: string | number;
    category_name: string;
    match_reason: string;
  }>;
}

interface ReportDimensionApiData {
  score: number;
  analysis: string;
  gap: string;
}

interface ReportDetailApiData {
  report_id: string | number;
  target_category_id?: string | number;
  match_analysis: {
    overall_score: number;
    dimensions: {
      basic_requirements: ReportDimensionApiData;
      professional_skills: ReportDimensionApiData;
      professional_quality: ReportDimensionApiData;
      development_potential: ReportDimensionApiData;
    };
  };
  career_path: Array<{
    stage_enum: 'ENTRY' | 'SENIOR' | 'EXPERT';
    stage_name: string;
    timeline: string;
    core_objective: string;
  }>;
  action_plan: {
    short_term: string[];
    mid_term: string[];
    evaluation_metrics: string[];
  };
}

interface ReportGenerateApiData {
  report_id: string | number;
}

interface ReportHistoryApiData {
  total: number;
  page: number;
  limit: number;
  items: Array<{
    report_id: string | number;
    report_name: string;
    target_category_name: string;
    overall_score: number;
    created_at: string;
  }>;
}

interface ReportPolishApiData {
  is_complete: boolean | number;
  'complete message'?: string;
  complete_message?: string;
  missing_feedback: string[];
  polished_content: Record<string, unknown>;
}

interface AgentSessionCreateApiData {
  session_id: string | number;
}

interface AgentSessionsApiData {
  sessions: Array<{
    id: string | number;
    title: string;
    created_at: string;
    updated_at: string;
  }>;
}

interface AgentSessionMessagesApiData {
  messages: Array<{
    id: string | number;
    session_id: string | number;
    role: 'user' | 'assistant' | string;
    content: string;
    created_at: string;
  }>;
}

export const realService: CareerService = {
  async register(payload: RegisterPayload) {
    const { data } = await client.post<AuthApiResponse>('/auth/register', {
      username: payload.username,
      encrypted_password: await encryptPassword(payload.password)
    });
    return normalizeRegisterResponse(data);
  },
  async login(payload: LoginPayload) {
    const { data } = await client.post<AuthApiResponse>('/auth/login', {
      username: payload.username,
      encrypted_password: await encryptPassword(payload.password)
    });
    return normalizeLoginResponse(data, payload.username);
  },
  async logout() {
    await client.post('/auth/logout');
  },
  async getProfileHistory(query: ProfileHistoryQuery) {
    const { data } = await client.get<ApiEnvelope<ProfileHistoryApiData>>('/profiles/list', {
      params: {
        page: query.page,
        limit: query.limit
      }
    });
    return normalizeProfileHistory(data.data);
  },
  async createManualProfile(payload: ManualProfileEntry) {
    const { data } = await client.post<ApiEnvelope<ProfileGenerationApiData>>('/profiles/manual-entry', {
      education: {
        university: payload.education.university,
        major: payload.education.major,
        grade: payload.education.grade,
        degree: payload.education.degree
      },
      skills: payload.skills,
      internships: payload.internships.map((item) => ({
        company: item.company,
        position: item.position,
        duration: item.duration,
        description: item.description
      })),
      projects: payload.projects.map((item) => ({
        project_name: item.projectName,
        role: item.role,
        duration: item.duration,
        description: item.description
      })),
      awards: payload.awards,
      self_evaluation: payload.selfEvaluation
    }, { timeout: AI_REQUEST_TIMEOUT });
    return normalizeProfileGeneration(data.data);
  },
  async createResumeProfile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await client.post<ApiEnvelope<ProfileGenerationApiData>>('/profiles/upload-resume', formData, { timeout: AI_REQUEST_TIMEOUT });
    return normalizeProfileGeneration(data.data);
  },
  async getProfileDetail(profileId: string) {
    const { data } = await client.get<ApiEnvelope<ProfileDetailApiData>>(`/profiles/${profileId}`);
    return normalizeProfileDetail(data.data);
  },
  async deleteProfile(profileId: string) {
    await client.delete(`/profiles/${profileId}`);
  },
  async getRecommendedJobs(profileId: string) {
    const { data } = await client.get<ApiEnvelope<ProfileRecommendationsApiData>>(`/profiles/recommend-job/${profileId}`, { timeout: AI_REQUEST_TIMEOUT });
    return normalizeJobRecommendations(data.data);
  },
  async getJobs(query: JobQuery) {
    const { data } = await client.get<ApiEnvelope<JobCategoriesApiData>>('/job-categories', {
      params: {
        keyword: query.keyword,
        page: query.page,
        limit: query.limit
      }
    });
    return normalizeJobListResponse(data.data);
  },
  async getJobProfile(categoryId: string) {
    const { data } = await client.get<ApiEnvelope<JobProfileApiData>>(`/job-categories/${categoryId}/profile`);
    return normalizeJobProfile(data.data);
  },
  async getJobGraph(categoryId: string) {
    const { data } = await client.get<ApiEnvelope<JobGraphApiData>>(`/job-categories/${categoryId}/graph`);
    return normalizeJobGraph(data.data);
  },
  async getJobPostings(query: JobPostingQuery) {
    const { data } = await client.get<ApiEnvelope<JobPostingsApiData>>('/job-postings', {
      params: {
        category_id: query.categoryId,
        page: query.page,
        limit: query.limit
      }
    });
    return normalizeJobPostings(data.data);
  },
  async generateReport(payload: ReportGeneratePayload) {
    const { data } = await client.post<ApiEnvelope<ReportGenerateApiData>>('/reports/generate', {
      profile_id: payload.profileId,
      target_category_id: payload.targetCategoryId
    }, { timeout: AI_REQUEST_TIMEOUT });
    return normalizeReportGenerate(data.data);
  },
  async getReport(reportId: string) {
    const { data } = await client.get<ApiEnvelope<ReportDetailApiData>>(`/reports/get/${reportId}`);
    return normalizeReportDetail(data.data);
  },
  async getReportHistory(query: ReportHistoryQuery) {
    const { data } = await client.get<ApiEnvelope<ReportHistoryApiData>>('/reports/history', {
      params: {
        page: query.page,
        limit: query.limit
      }
    });
    return normalizeReportHistory(data.data);
  },
  async updateReport(reportId: string, payload: ReportUpdatePayload) {
    await client.put(`/reports/edit/${reportId}`, {
      target_category_id: payload.targetCategoryId,
      match_analysis: {
        overall_score: payload.matchAnalysis.overallScore,
        dimensions: {
          basic_requirements: payload.matchAnalysis.dimensions.basicRequirements,
          professional_skills: payload.matchAnalysis.dimensions.professionalSkills,
          professional_quality: payload.matchAnalysis.dimensions.professionalQuality,
          development_potential: payload.matchAnalysis.dimensions.developmentPotential
        }
      },
      career_path: payload.careerPath.map((item) => ({
        stage_enum: item.stageEnum,
        stage_name: item.stageName,
        timeline: item.timeline,
        core_objective: item.coreObjective
      })),
      action_plan: {
        short_term: payload.actionPlan.shortTerm,
        mid_term: payload.actionPlan.midTerm,
        evaluation_metrics: payload.actionPlan.evaluationMetrics
      }
    });
  },
  async polishReportModule(reportId: string, payload: ReportPolishPayload) {
    const { data } = await client.post<ApiEnvelope<ReportPolishApiData>>(`/reports/${reportId}/polish`, {
      module_name: payload.moduleName,
      draft_content: payload.draftContent
    }, { timeout: AI_REQUEST_TIMEOUT });
    return normalizeReportPolish(data.data);
  },
  async createAgentSession(): Promise<AgentSessionResult> {
    const { data } = await client.post<AgentSessionCreateApiData>('/agent/session');
    return {
      sessionId: String(data.session_id)
    };
  },
  async getAgentSessions() {
    const { data } = await client.get<AgentSessionsApiData>('/agent/sessions');
    return normalizeAgentSessions(data);
  },
  async getAgentSessionMessages(sessionId: string) {
    const { data } = await client.get<AgentSessionMessagesApiData>(`/agent/sessions/${sessionId}/messages`);
    return normalizeAgentMessages(data);
  },
  async deleteAgentSession(sessionId: string) {
    await client.delete(`/agent/sessions/${sessionId}`);
  },
  async chatWithAgent(payload: ChatPayload) {
    await streamAgentChat(payload);
  }
};

function normalizeLoginResponse(response: AuthApiResponse, fallbackUserName: string): AuthSession {
  const token = response.data?.token;
  if (!token) {
    throw new Error(response.message || '登录返回缺少 token');
  }

  return {
    token,
    userName: fallbackUserName,
    userId: response.data?.user_id
  };
}

function normalizeRegisterResponse(response: AuthApiResponse): RegisterResult {
  const userId = response.data?.user_id;
  if (!userId) {
    throw new Error(response.message || '注册返回缺少 user_id');
  }

  return {
    userId
  };
}

function normalizeProfileHistory(data: ProfileHistoryApiData) {
  return {
    list: data.items.map<ProfileHistoryItem>((item) => ({
      profileId: String(item.profile_id),
      inputType: item.input_type,
      title: item.title,
      completeness: item.score_completeness,
      competitiveness: item.score_competitiveness,
      createdAt: item.created_at
    })),
    total: data.total,
    page: data.page,
    limit: data.limit
  };
}

function normalizeProfileGeneration(data: ProfileGenerationApiData) {
  return {
    profileId: String(data.profile_id)
  };
}

function normalizeProfileDetail(data: ProfileDetailApiData): StudentProfileDetail {
  return {
    profileId: String(data.profile_id),
    inputType: data.input_type,
    completeness: data.score_completeness,
    competitiveness: data.score_competitiveness,
    radarScores: {
      technical: data.radar_scores.technical,
      certificate: data.radar_scores.certificate,
      innovation: data.radar_scores.innovation,
      learning: data.radar_scores.learning,
      stressTolerance: data.radar_scores.stress_tolerance,
      communication: data.radar_scores.communication,
      internship: data.radar_scores.internship
    },
    aiEvaluation: data.ai_evaluation,
    createdAt: data.created_at
  };
}

function normalizeJobRecommendations(data: ProfileRecommendationsApiData): JobRecommendation[] {
  return data.recommendations.map((item) => ({
    categoryId: String(item.category_id),
    categoryName: item.category_name,
    matchReason: item.match_reason
  }));
}

function normalizeJobListResponse(data: JobCategoriesApiData) {
  return {
    list: data.items.map<JobSummary>((item) => ({
      id: String(item.category_id),
      title: item.category_name,
      salaryRange: item.salary_range,
      industry: item.industry,
      activePostingsCount: item.active_postings_count,
      tags: [...item.tags]
    })),
    total: data.total,
    page: data.page,
    limit: data.limit
  };
}

function normalizeJobProfile(data: JobProfileApiData): JobProfile {
  return {
    jobId: String(data.job_id),
    title: data.job_name,
    description: data.description,
    aiSummary: data.ai_summary,
    radarScores: {
      technical: data.radar_scores.technical,
      certificate: data.radar_scores.certificate,
      innovation: data.radar_scores.innovation,
      learning: data.radar_scores.learning,
      stressTolerance: data.radar_scores.stress_tolerance,
      communication: data.radar_scores.communication,
      internship: data.radar_scores.internship
    },
    details: {
      technicalSkills: [...data.details.technical_skills],
      certificates: [...data.details.certificates],
      learningRequirements: Array.isArray(data.details.learning_requirements)
        ? [...data.details.learning_requirements]
        : data.details.learning_requirements
          ? [data.details.learning_requirements]
          : []
    }
  };
}

function normalizeJobGraph(data: JobGraphApiData): JobGraph {
  return {
    nodes: data.nodes.map((item) => ({
      id: String(item.id),
      name: item.name,
      type: item.type
    })),
    edges: data.edges.map((item) => ({
      source: String(item.source),
      target: String(item.target),
      relationType: item.relation_type,
      suggestions: Array.isArray(item.suggestions) ? [...item.suggestions] : [item.suggestions]
    }))
  };
}

function normalizeJobPostings(data: JobPostingsApiData) {
  return {
    list: data.items.map<JobPosting>((item) => ({
      id: String(item.id),
      jobCode: item.job_code,
      title: item.job_title,
      salaryRange: item.salary_range,
      companyName: item.company_name,
      location: item.location,
      industry: item.industry,
      companySize: item.company_size,
      companyType: item.company_type,
      jobDescription: normalizePostingText(item.job_description),
      companyDescription: normalizePostingText(item.company_description)
    })),
    total: data.total,
    page: data.page,
    limit: data.limit
  };
}

function normalizePostingText(value: string | null | undefined) {
  return (value ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&nbsp;/gi, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeReportGenerate(data: ReportGenerateApiData) {
  return {
    reportId: String(data.report_id)
  };
}

function normalizeReportHistory(data: ReportHistoryApiData) {
  return {
    list: data.items.map<ReportHistoryItem>((item) => ({
      reportId: String(item.report_id),
      reportName: item.report_name,
      targetCategoryName: item.target_category_name,
      overallScore: item.overall_score,
      createdAt: item.created_at
    })),
    total: data.total,
    page: data.page,
    limit: data.limit
  };
}

function normalizeReportDetail(data: ReportDetailApiData): ReportDetail {
  return {
    reportId: String(data.report_id),
    targetCategoryId: String(data.target_category_id ?? ''),
    matchAnalysis: {
      overallScore: data.match_analysis.overall_score,
      dimensions: {
        basicRequirements: { ...data.match_analysis.dimensions.basic_requirements },
        professionalSkills: { ...data.match_analysis.dimensions.professional_skills },
        professionalQuality: { ...data.match_analysis.dimensions.professional_quality },
        developmentPotential: { ...data.match_analysis.dimensions.development_potential }
      }
    },
    careerPath: data.career_path.map((item) => ({
      stageEnum: item.stage_enum,
      stageName: item.stage_name,
      timeline: item.timeline,
      coreObjective: item.core_objective
    })),
    actionPlan: {
      shortTerm: [...data.action_plan.short_term],
      midTerm: [...data.action_plan.mid_term],
      evaluationMetrics: [...data.action_plan.evaluation_metrics]
    }
  };
}

function normalizeReportPolish(data: ReportPolishApiData): ReportPolishResult {
  const completeScore = typeof data.is_complete === 'number' ? data.is_complete : data.is_complete ? 100 : 0;
  return {
    isComplete: completeScore >= 80,
    completeScore,
    completeMessage: data['complete message'] ?? data.complete_message ?? '',
    missingFeedback: [...data.missing_feedback],
    polishedContent: JSON.parse(JSON.stringify(data.polished_content)) as Record<string, unknown>
  };
}

function normalizeAgentSessions(data: AgentSessionsApiData): AgentSessionSummary[] {
  return data.sessions.map((item) => ({
    id: String(item.id),
    title: item.title,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  }));
}

function normalizeAgentMessages(data: AgentSessionMessagesApiData): AgentMessage[] {
  return data.messages.map((item) => ({
    id: String(item.id),
    sessionId: String(item.session_id),
    role: item.role === 'assistant' ? 'assistant' : 'user',
    content: item.content,
    timestamp: item.created_at,
    streamState: 'complete'
  }));
}

async function streamAgentChat(payload: ChatPayload) {
  const response = await fetch(`${getApiBaseUrl().replace(/\/$/, '')}/agent/chat`, {
    method: 'POST',
    headers: {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
      ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {})
    },
    body: JSON.stringify({
      session_id: payload.sessionId,
      message: payload.message
    })
  });

  if (!response.ok) {
    throw await buildAgentChatError(response);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const data = await response.json();
    const text = extractChatChunk(data);
    if (text) {
      payload.onChunk?.(text);
    }
    return;
  }

  if (!response.body) {
    throw new Error('AI 回复流为空');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });

    while (buffer.includes('\n\n')) {
      const separatorIndex = buffer.indexOf('\n\n');
      const rawEvent = buffer.slice(0, separatorIndex);
      buffer = buffer.slice(separatorIndex + 2);
      consumeSseEvent(rawEvent, payload.onChunk);
    }
  }

  if (buffer.trim()) {
    consumeSseEvent(buffer, payload.onChunk);
  }
}

async function buildAgentChatError(response: Response) {
  const contentType = response.headers.get('content-type') ?? '';

  try {
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as { message?: string };
      return new Error(data.message || `AI 对话请求失败（${response.status}）`);
    }

    const text = await response.text();
    return new Error(text || `AI 对话请求失败（${response.status}）`);
  } catch {
    return new Error(`AI 对话请求失败（${response.status}）`);
  }
}

function consumeSseEvent(rawEvent: string, onChunk?: (chunk: string) => void) {
  const dataLines = rawEvent
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim());

  if (!dataLines.length) {
    return;
  }

  const payload = dataLines.join('\n');
  if (payload === '[DONE]') {
    return;
  }

  const text = extractChatChunk(payload);
  if (text) {
    onChunk?.(text);
  }
}

function extractChatChunk(payload: unknown): string {
  if (typeof payload === 'string') {
    try {
      return extractChatChunk(JSON.parse(payload));
    } catch {
      return payload;
    }
  }

  if (!payload || typeof payload !== 'object') {
    return '';
  }

  const record = payload as Record<string, unknown>;
  const candidates = [
    record.content,
    record.message,
    record.answer,
    record.text,
    record.delta,
    record.chunk,
    typeof record.data === 'object' && record.data ? (record.data as Record<string, unknown>).content : undefined,
    typeof record.data === 'object' && record.data ? (record.data as Record<string, unknown>).message : undefined,
    typeof record.data === 'object' && record.data ? (record.data as Record<string, unknown>).text : undefined
  ];

  for (const item of candidates) {
    if (typeof item === 'string' && item) {
      return item;
    }
  }

  return '';
}
