import { adaptAgentMessage, adaptAgentSessionSummary, adaptJobGraph, adaptJobPosting, adaptJobProfile, adaptJobRecommendation, adaptJobSummary, adaptManualProfileEntry, adaptProfileDetail, adaptProfileHistoryItem, adaptReportDetail, adaptReportHistoryItem, adaptReportPolishResult } from './adapters';
import { realService } from './http';
import { mockService } from './mock';
import type { AgentSessionResult, CareerService, ChatPayload, JobPostingQuery, JobQuery, LoginPayload, ProfileHistoryQuery, RegisterPayload, ReportGeneratePayload, ReportHistoryQuery, ReportPolishPayload, ReportUpdatePayload } from '@/types/api';
import type { ManualProfileEntry } from '@/types/domain';

const service = (import.meta.env.VITE_API_MODE ?? 'mock') === 'real' ? realService : mockService;

export const careerService: CareerService = {
  async register(payload: RegisterPayload) {
    return service.register(payload);
  },
  async login(payload: LoginPayload) {
    return service.login(payload);
  },
  async logout() {
    await service.logout();
  },
  async getProfileHistory(query: ProfileHistoryQuery) {
    const response = await service.getProfileHistory(query);
    return {
      ...response,
      list: response.list.map(adaptProfileHistoryItem)
    };
  },
  async createManualProfile(payload: ManualProfileEntry) {
    return service.createManualProfile(adaptManualProfileEntry(payload));
  },
  async createResumeProfile(file: File) {
    return service.createResumeProfile(file);
  },
  async getProfileDetail(profileId: string) {
    return adaptProfileDetail(await service.getProfileDetail(profileId));
  },
  async deleteProfile(profileId: string) {
    await service.deleteProfile(profileId);
  },
  async getRecommendedJobs(profileId: string) {
    const response = await service.getRecommendedJobs(profileId);
    return response.map(adaptJobRecommendation);
  },
  async getJobs(query: JobQuery) {
    const response = await service.getJobs(query);
    return {
      ...response,
      list: response.list.map(adaptJobSummary)
    };
  },
  async getJobProfile(categoryId: string) {
    return adaptJobProfile(await service.getJobProfile(categoryId));
  },
  async getJobGraph(categoryId: string) {
    return adaptJobGraph(await service.getJobGraph(categoryId));
  },
  async getJobPostings(query: JobPostingQuery) {
    const response = await service.getJobPostings(query);
    return {
      ...response,
      list: response.list.map(adaptJobPosting)
    };
  },
  async generateReport(payload: ReportGeneratePayload) {
    return service.generateReport(payload);
  },
  async getReport(reportId: string) {
    return adaptReportDetail(await service.getReport(reportId));
  },
  async getReportHistory(query: ReportHistoryQuery) {
    const response = await service.getReportHistory(query);
    return {
      ...response,
      list: response.list.map(adaptReportHistoryItem)
    };
  },
  async updateReport(reportId: string, payload: ReportUpdatePayload) {
    await service.updateReport(reportId, payload);
  },
  async polishReportModule(reportId: string, payload: ReportPolishPayload) {
    return adaptReportPolishResult(await service.polishReportModule(reportId, payload));
  },
  async createAgentSession(): Promise<AgentSessionResult> {
    return service.createAgentSession();
  },
  async getAgentSessions() {
    const response = await service.getAgentSessions();
    return response.map(adaptAgentSessionSummary);
  },
  async getAgentSessionMessages(sessionId: string) {
    const response = await service.getAgentSessionMessages(sessionId);
    return response.map(adaptAgentMessage);
  },
  async deleteAgentSession(sessionId: string) {
    await service.deleteAgentSession(sessionId);
  },
  async chatWithAgent(payload: ChatPayload) {
    await service.chatWithAgent(payload);
  }
};
