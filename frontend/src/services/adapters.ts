import type {
  AgentMessage,
  AgentSessionSummary,
  JobGraph,
  JobPosting,
  JobProfile,
  JobRecommendation,
  JobSummary,
  ManualProfileEntry,
  MatchResult,
  ProfileHistoryItem,
  ReportDetail,
  ReportHistoryItem,
  ReportPolishResult,
  StudentProfileDetail
} from '@/types/domain';

export function adaptProfileHistoryItem(raw: ProfileHistoryItem): ProfileHistoryItem {
  return {
    ...raw
  };
}

export function adaptProfileDetail(raw: StudentProfileDetail): StudentProfileDetail {
  return {
    ...raw,
    radarScores: { ...raw.radarScores }
  };
}

export function adaptManualProfileEntry(raw: ManualProfileEntry): ManualProfileEntry {
  return {
    education: { ...raw.education },
    skills: [...raw.skills],
    internships: raw.internships.map((item) => ({ ...item })),
    projects: raw.projects.map((item) => ({ ...item })),
    awards: [...raw.awards],
    selfEvaluation: raw.selfEvaluation
  };
}

export function adaptJobSummary(raw: JobSummary): JobSummary {
  return {
    ...raw,
    tags: [...raw.tags]
  };
}

export function adaptJobProfile(raw: JobProfile): JobProfile {
  return {
    ...raw,
    radarScores: { ...raw.radarScores },
    details: {
      technicalSkills: [...raw.details.technicalSkills],
      certificates: [...raw.details.certificates],
      learningRequirements: [...raw.details.learningRequirements]
    }
  };
}

export function adaptJobGraph(raw: JobGraph): JobGraph {
  return {
    nodes: raw.nodes.map((item) => ({ ...item })),
    edges: raw.edges.map((item) => ({
      ...item,
      suggestions: [...item.suggestions]
    }))
  };
}

export function adaptJobPosting(raw: JobPosting): JobPosting {
  return {
    ...raw
  };
}

export function adaptJobRecommendation(raw: JobRecommendation): JobRecommendation {
  return {
    ...raw
  };
}

export function adaptMatchResult(raw: MatchResult): MatchResult {
  return {
    ...raw,
    dimensions: raw.dimensions.map((item) => ({ ...item })),
    gaps: raw.gaps.map((item) => ({ ...item })),
    strengths: [...raw.strengths],
    suggestions: [...raw.suggestions]
  };
}

export function adaptReportHistoryItem(raw: ReportHistoryItem): ReportHistoryItem {
  return {
    ...raw
  };
}

export function adaptReportDetail(raw: ReportDetail): ReportDetail {
  return {
    ...raw,
    matchAnalysis: {
      overallScore: raw.matchAnalysis.overallScore,
      dimensions: {
        basicRequirements: { ...raw.matchAnalysis.dimensions.basicRequirements },
        professionalSkills: { ...raw.matchAnalysis.dimensions.professionalSkills },
        professionalQuality: { ...raw.matchAnalysis.dimensions.professionalQuality },
        developmentPotential: { ...raw.matchAnalysis.dimensions.developmentPotential }
      }
    },
    careerPath: raw.careerPath.map((item) => ({ ...item })),
    actionPlan: {
      shortTerm: [...raw.actionPlan.shortTerm],
      midTerm: [...raw.actionPlan.midTerm],
      evaluationMetrics: [...raw.actionPlan.evaluationMetrics]
    }
  };
}

export function adaptReportPolishResult(raw: ReportPolishResult): ReportPolishResult {
  return {
    isComplete: raw.isComplete,
    completeScore: raw.completeScore,
    completeMessage: raw.completeMessage,
    missingFeedback: [...raw.missingFeedback],
    polishedContent: JSON.parse(JSON.stringify(raw.polishedContent)) as Record<string, unknown>
  };
}

export function adaptAgentSessionSummary(raw: AgentSessionSummary): AgentSessionSummary {
  return {
    ...raw
  };
}

export function adaptAgentMessage(raw: AgentMessage): AgentMessage {
  return {
    ...raw
  };
}
