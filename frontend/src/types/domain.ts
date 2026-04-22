export type AsyncState = 'idle' | 'loading' | 'success' | 'error';

export interface AuthSession {
  token: string;
  userName: string;
  userId?: string;
}

export type ProfileInputType = 'FILE' | 'MANUAL';
export type ProfileGrade = '大一' | '大二' | '大三' | '大四' | '研一' | '研二' | '研三';
export type ProfileDegree = '专科' | '本科' | '硕士' | '博士';

export interface ProfileHistoryItem {
  profileId: string;
  inputType: ProfileInputType;
  title: string;
  completeness: number;
  competitiveness: number;
  createdAt: string;
}

export interface ProfileRadarScores {
  technical: number;
  certificate: number;
  innovation: number;
  learning: number;
  stressTolerance: number;
  communication: number;
  internship: number;
}

export interface StudentProfileDetail {
  profileId: string;
  inputType: ProfileInputType;
  completeness: number;
  competitiveness: number;
  radarScores: ProfileRadarScores;
  aiEvaluation: string;
  createdAt: string;
}

export interface ManualProfileEducation {
  university: string;
  major: string;
  grade: ProfileGrade;
  degree: ProfileDegree;
}

export interface ManualProfileInternship {
  company: string;
  position: string;
  duration: string;
  description: string;
}

export interface ManualProfileProject {
  projectName: string;
  role: string;
  duration: string;
  description: string;
}

export interface ManualProfileEntry {
  education: ManualProfileEducation;
  skills: string[];
  internships: ManualProfileInternship[];
  projects: ManualProfileProject[];
  awards: string[];
  selfEvaluation: string;
}

export interface JobSummary {
  id: string;
  title: string;
  salaryRange: string;
  industry: string;
  activePostingsCount: number;
  tags: string[];
}

export interface JobProfileRadarScores {
  technical: number;
  certificate: number;
  innovation: number;
  learning: number;
  stressTolerance: number;
  communication: number;
  internship: number;
}

export interface JobProfileDetails {
  technicalSkills: string[];
  certificates: string[];
  learningRequirements: string[];
}

export interface JobProfile {
  jobId: string;
  title: string;
  description: string;
  aiSummary: string;
  radarScores: JobProfileRadarScores;
  details: JobProfileDetails;
}

export interface JobGraphNode {
  id: string;
  name: string;
  type: 'entry' | 'growth' | 'transition' | string;
}

export interface JobGraphEdge {
  source: string;
  target: string;
  relationType: string;
  suggestions: string[];
}

export interface JobGraph {
  nodes: JobGraphNode[];
  edges: JobGraphEdge[];
}

export interface JobPosting {
  id: string;
  jobCode: string;
  title: string;
  salaryRange: string;
  companyName: string;
  location: string;
  industry: string;
  companySize: string;
  companyType: string | null;
  jobDescription: string;
  companyDescription: string;
}

export interface JobRecommendation {
  categoryId: string;
  categoryName: string;
  matchReason: string;
}

export interface MatchDimensionScore {
  name: string;
  score: number;
  weight: number;
}

export interface MatchGap {
  category: string;
  current: number;
  target: number;
}

export interface MatchResult {
  jobId: string;
  jobTitle: string;
  overallScore: number;
  dimensions: MatchDimensionScore[];
  gaps: MatchGap[];
  strengths: string[];
  suggestions: string[];
}

export interface ReportDimensionAnalysis {
  score: number;
  analysis: string;
  gap: string;
}

export interface ReportMatchAnalysis {
  overallScore: number;
  dimensions: {
    basicRequirements: ReportDimensionAnalysis;
    professionalSkills: ReportDimensionAnalysis;
    professionalQuality: ReportDimensionAnalysis;
    developmentPotential: ReportDimensionAnalysis;
  };
}

export type ReportStageEnum = 'ENTRY' | 'SENIOR' | 'EXPERT';

export interface ReportCareerPathItem {
  stageEnum: ReportStageEnum;
  stageName: string;
  timeline: string;
  coreObjective: string;
}

export interface ReportActionPlan {
  shortTerm: string[];
  midTerm: string[];
  evaluationMetrics: string[];
}

export interface ReportDetail {
  reportId: string;
  targetCategoryId: string;
  matchAnalysis: ReportMatchAnalysis;
  careerPath: ReportCareerPathItem[];
  actionPlan: ReportActionPlan;
}

export interface ReportHistoryItem {
  reportId: string;
  reportName: string;
  targetCategoryName: string;
  overallScore: number;
  createdAt: string;
}

export interface ReportPolishResult {
  isComplete: boolean;
  completeScore: number;
  completeMessage: string;
  missingFeedback: string[];
  polishedContent: Record<string, unknown>;
}

export type AgentRole = 'user' | 'assistant';
export type AgentStreamState = 'idle' | 'streaming' | 'complete' | 'error';

export interface AgentSessionSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentMessage {
  id: string;
  sessionId?: string;
  role: AgentRole;
  content: string;
  timestamp: string;
  streamState: AgentStreamState;
}
