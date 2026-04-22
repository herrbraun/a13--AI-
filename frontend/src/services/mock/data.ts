import type {
  JobGraph,
  JobPosting,
  JobProfile,
  JobSummary,
  ProfileHistoryItem,
  MatchResult,
  StudentProfileDetail
} from '@/types/domain';

export const seedJobs: JobSummary[] = [
  {
    id: 'category-data-analyst',
    title: '数据分析师',
    salaryRange: '12K-20K',
    industry: '互联网 / 企业服务',
    activePostingsCount: 28,
    tags: ['SQL', 'Python', '数据建模', '可视化', '业务沟通']
  },
  {
    id: 'category-ai-product',
    title: 'AI 产品经理',
    salaryRange: '15K-25K',
    industry: '人工智能',
    activePostingsCount: 16,
    tags: ['需求分析', 'Prompt', '原型设计', '跨团队协作', '行业研究']
  },
  {
    id: 'category-frontend',
    title: '前端开发工程师',
    salaryRange: '13K-22K',
    industry: '软件研发',
    activePostingsCount: 24,
    tags: ['Vue', 'TypeScript', '工程化', '交互实现', '接口联调']
  },
  {
    id: 'category-uiux',
    title: 'UI/UX 设计师',
    salaryRange: '11K-18K',
    industry: '数字产品设计',
    activePostingsCount: 14,
    tags: ['Figma', '交互设计', '视觉规范', '用户研究', '作品集']
  },
  {
    id: 'category-operation',
    title: '增长运营',
    salaryRange: '10K-16K',
    industry: '互联网平台',
    activePostingsCount: 18,
    tags: ['数据分析', '活动策划', '内容运营', '用户洞察', '执行力']
  },
  {
    id: 'category-test',
    title: '测试开发工程师',
    salaryRange: '12K-19K',
    industry: '软件质量',
    activePostingsCount: 11,
    tags: ['自动化测试', 'Python', '接口测试', '质量体系', '问题定位']
  }
];

export const seedJobProfiles: Record<string, JobProfile> = {
  'category-data-analyst': {
    jobId: 'category-data-analyst',
    title: '数据分析师',
    description: '围绕业务指标监控、专题分析与决策支持，帮助团队从数据中发现增长机会。',
    aiSummary: '该方向强调逻辑拆解、数据工具熟练度和业务表达能力，适合对指标敏感、愿意长期积累行业判断的学生。',
    radarScores: {
      technical: 86,
      certificate: 72,
      innovation: 78,
      learning: 88,
      stressTolerance: 76,
      communication: 82,
      internship: 74
    },
    details: {
      technicalSkills: ['SQL', 'Python', '统计分析', 'A/B Test', 'Power BI / Tableau'],
      certificates: ['英语六级', '数据分析相关证书优先'],
      learningRequirements: ['建立行业指标库', '完成 2-3 个业务分析案例', '提升结构化汇报能力']
    }
  },
  'category-ai-product': {
    jobId: 'category-ai-product',
    title: 'AI 产品经理',
    description: '聚焦 AI 能力与业务场景结合，设计从需求识别到方案落地的产品闭环。',
    aiSummary: '该方向适合沟通协调和需求抽象能力较强的学生，需要同时理解用户问题、模型能力边界和商业价值。',
    radarScores: {
      technical: 72,
      certificate: 64,
      innovation: 89,
      learning: 84,
      stressTolerance: 78,
      communication: 90,
      internship: 70
    },
    details: {
      technicalSkills: ['需求分析', 'Prompt 设计', '原型设计', '竞品研究', '跨团队协作'],
      certificates: ['英语六级', 'PMP / 软考可作为加分项'],
      learningRequirements: ['持续跟踪模型应用案例', '强化业务场景抽象能力', '沉淀 1-2 个端到端产品方案']
    }
  },
  'category-frontend': {
    jobId: 'category-frontend',
    title: '前端开发工程师',
    description: '负责业务界面、交互体验和工程化体系建设，是连接产品体验与系统能力的核心岗位。',
    aiSummary: '该方向强调工程实现、交互质量和协作效率，适合对界面细节和技术演进都保持敏感的学生。',
    radarScores: {
      technical: 90,
      certificate: 58,
      innovation: 80,
      learning: 86,
      stressTolerance: 74,
      communication: 76,
      internship: 72
    },
    details: {
      technicalSkills: ['Vue / React', 'TypeScript', '组件化', '构建工具', '性能优化'],
      certificates: ['计算机相关竞赛 / 证书可作为加分项'],
      learningRequirements: ['完成复杂交互型项目', '强化前后端联调经验', '掌握质量和性能度量方法']
    }
  },
  'category-uiux': {
    jobId: 'category-uiux',
    title: 'UI/UX 设计师',
    description: '面向复杂业务系统输出视觉方案和交互设计，持续优化用户理解成本与操作效率。',
    aiSummary: '该方向强调审美表达、信息结构和用户研究能力，适合兼具视觉敏感度与逻辑性的学生。',
    radarScores: {
      technical: 68,
      certificate: 60,
      innovation: 91,
      learning: 82,
      stressTolerance: 74,
      communication: 86,
      internship: 66
    },
    details: {
      technicalSkills: ['Figma', '交互设计', '设计系统', '用户研究', '作品集表达'],
      certificates: ['视觉设计相关作品奖项可加分'],
      learningRequirements: ['沉淀完整项目 Case Study', '强化数据化设计复盘', '构建设计系统方法论']
    }
  },
  'category-operation': {
    jobId: 'category-operation',
    title: '增长运营',
    description: '通过数据分析、内容策略和活动运营驱动用户增长与业务转化。',
    aiSummary: '该方向需要兼顾执行力、数据判断和用户洞察，适合对市场反馈敏感、推进力强的学生。',
    radarScores: {
      technical: 70,
      certificate: 54,
      innovation: 82,
      learning: 80,
      stressTolerance: 84,
      communication: 88,
      internship: 78
    },
    details: {
      technicalSkills: ['数据分析', '内容策划', '活动运营', '用户分层', '复盘能力'],
      certificates: ['英语六级', '营销 / 数据相关证书可加分'],
      learningRequirements: ['建立增长方法库', '独立执行 1-2 个活动项目', '强化复盘表达能力']
    }
  },
  'category-test': {
    jobId: 'category-test',
    title: '测试开发工程师',
    description: '建设自动化质量保障体系，定位问题并持续提升交付稳定性。',
    aiSummary: '该方向适合细致严谨、善于定位问题和抽象流程的学生，需要工程化思维和持续改进意识。',
    radarScores: {
      technical: 84,
      certificate: 62,
      innovation: 72,
      learning: 80,
      stressTolerance: 79,
      communication: 70,
      internship: 68
    },
    details: {
      technicalSkills: ['自动化测试', 'Python', '接口测试', '质量体系', '问题定位'],
      certificates: ['软件测试相关证书可加分'],
      learningRequirements: ['补齐 CI/CD 质量流程理解', '完成自动化测试项目', '提升缺陷定位与复盘能力']
    }
  }
};

export const seedJobGraphs: Record<string, JobGraph> = {
  'category-data-analyst': {
    nodes: [
      { id: 'entry-analyst', name: '数据分析师', type: 'entry' },
      { id: 'senior-analyst', name: '高级数据分析师', type: 'growth' },
      { id: 'data-scientist', name: '数据科学家', type: 'growth' },
      { id: 'growth-ops', name: '增长运营', type: 'transition' },
      { id: 'bi-analyst', name: '商业分析师', type: 'transition' }
    ],
    edges: [
      { source: 'entry-analyst', target: 'senior-analyst', relationType: '晋升', suggestions: ['强化专题分析深度', '主导跨团队指标项目'] },
      { source: 'senior-analyst', target: 'data-scientist', relationType: '进阶', suggestions: ['补齐实验设计和建模能力', '积累预测类项目'] },
      { source: 'entry-analyst', target: 'growth-ops', relationType: '转岗', suggestions: ['补齐用户运营方法', '建立增长案例库'] },
      { source: 'senior-analyst', target: 'bi-analyst', relationType: '转岗', suggestions: ['提升经营分析视角', '训练高层汇报表达'] }
    ]
  },
  'category-ai-product': {
    nodes: [
      { id: 'ai-pm', name: 'AI 产品经理', type: 'entry' },
      { id: 'senior-pm', name: '高级产品经理', type: 'growth' },
      { id: 'product-lead', name: '产品负责人', type: 'growth' },
      { id: 'solution', name: '解决方案顾问', type: 'transition' }
    ],
    edges: [
      { source: 'ai-pm', target: 'senior-pm', relationType: '晋升', suggestions: ['独立负责场景闭环', '提升模型能力评估能力'] },
      { source: 'senior-pm', target: 'product-lead', relationType: '进阶', suggestions: ['掌握产品增长与商业化策略'] },
      { source: 'ai-pm', target: 'solution', relationType: '转岗', suggestions: ['补强行业方案表达与客户沟通'] }
    ]
  },
  'category-frontend': {
    nodes: [
      { id: 'frontend', name: '前端开发工程师', type: 'entry' },
      { id: 'senior-frontend', name: '高级前端工程师', type: 'growth' },
      { id: 'frontend-lead', name: '前端技术负责人', type: 'growth' },
      { id: 'fullstack', name: '全栈工程师', type: 'transition' },
      { id: 'design-engineer', name: '设计工程师', type: 'transition' }
    ],
    edges: [
      { source: 'frontend', target: 'senior-frontend', relationType: '晋升', suggestions: ['负责复杂交互模块', '加强架构设计能力'] },
      { source: 'senior-frontend', target: 'frontend-lead', relationType: '进阶', suggestions: ['主导工程规范与团队协作'] },
      { source: 'frontend', target: 'fullstack', relationType: '转岗', suggestions: ['补齐服务端开发能力'] },
      { source: 'frontend', target: 'design-engineer', relationType: '转岗', suggestions: ['强化设计系统与体验判断'] }
    ]
  },
  'category-uiux': {
    nodes: [
      { id: 'uiux', name: 'UI/UX 设计师', type: 'entry' },
      { id: 'senior-uiux', name: '高级体验设计师', type: 'growth' },
      { id: 'design-lead', name: '设计负责人', type: 'growth' },
      { id: 'researcher', name: '用户研究员', type: 'transition' }
    ],
    edges: [
      { source: 'uiux', target: 'senior-uiux', relationType: '晋升', suggestions: ['提升复杂系统设计能力'] },
      { source: 'senior-uiux', target: 'design-lead', relationType: '进阶', suggestions: ['建立设计策略与协作机制'] },
      { source: 'uiux', target: 'researcher', relationType: '转岗', suggestions: ['补齐研究方法和分析能力'] }
    ]
  },
  'category-operation': {
    nodes: [
      { id: 'growth-op', name: '增长运营', type: 'entry' },
      { id: 'senior-growth-op', name: '高级增长运营', type: 'growth' },
      { id: 'growth-manager', name: '增长负责人', type: 'growth' },
      { id: 'content-op', name: '内容运营', type: 'transition' }
    ],
    edges: [
      { source: 'growth-op', target: 'senior-growth-op', relationType: '晋升', suggestions: ['提升活动策略和数据拆解能力'] },
      { source: 'senior-growth-op', target: 'growth-manager', relationType: '进阶', suggestions: ['强化跨部门推动和目标管理'] },
      { source: 'growth-op', target: 'content-op', relationType: '转岗', suggestions: ['补齐内容策划与品牌感知能力'] }
    ]
  },
  'category-test': {
    nodes: [
      { id: 'qa-dev', name: '测试开发工程师', type: 'entry' },
      { id: 'senior-qa', name: '高级测试开发工程师', type: 'growth' },
      { id: 'qa-lead', name: '质量负责人', type: 'growth' },
      { id: 'sre', name: 'SRE 工程师', type: 'transition' }
    ],
    edges: [
      { source: 'qa-dev', target: 'senior-qa', relationType: '晋升', suggestions: ['建设自动化体系', '提升问题定位效率'] },
      { source: 'senior-qa', target: 'qa-lead', relationType: '进阶', suggestions: ['建立质量流程和指标体系'] },
      { source: 'qa-dev', target: 'sre', relationType: '转岗', suggestions: ['补齐运维自动化和稳定性治理能力'] }
    ]
  }
};

export const seedJobPostings: Record<string, JobPosting[]> = {
  'category-data-analyst': [
    {
      id: 'posting-da-1',
      jobCode: 'DA-2026-001',
      title: '数据分析师',
      salaryRange: '14K-22K',
      companyName: '星图智能',
      location: '上海',
      industry: '互联网 / 企业服务',
      companySize: '500-999人',
      companyType: '民营企业',
      jobDescription: '负责增长指标体系搭建、专题分析和经营复盘，输出面向业务决策的数据洞察。',
      companyDescription: '星图智能聚焦企业数据产品与经营决策平台建设，团队强调业务理解和数据落地能力。'
    },
    {
      id: 'posting-da-2',
      jobCode: 'DA-2026-018',
      title: '商业数据分析师',
      salaryRange: '13K-20K',
      companyName: '云帆科技',
      location: '杭州',
      industry: '人工智能',
      companySize: '100-499人',
      companyType: '高新技术企业',
      jobDescription: '跟踪用户行为数据，支持产品迭代和商业化策略优化。',
      companyDescription: '云帆科技专注 AI 产品与行业解决方案，重视数据驱动的产品增长与商业化分析。'
    },
    {
      id: 'posting-da-3',
      jobCode: 'DA-2026-024',
      title: '运营数据分析师',
      salaryRange: '12K-18K',
      companyName: '浪潮互动',
      location: '广州',
      industry: '互联网平台',
      companySize: '1000-9999人',
      companyType: '上市公司',
      jobDescription: '与运营团队协作完成拉新、留存和转化项目的数据分析与复盘。',
      companyDescription: '浪潮互动是大型互联网平台企业，拥有成熟的用户增长和运营分析场景。'
    }
  ],
  'category-ai-product': [
    {
      id: 'posting-pm-1',
      jobCode: 'AIPM-2026-003',
      title: 'AI 产品经理',
      salaryRange: '16K-26K',
      companyName: '云帆科技',
      location: '杭州',
      industry: '人工智能',
      companySize: '100-499人',
      companyType: '高新技术企业',
      jobDescription: '负责 Agent 场景设计、模型能力接入与产品需求落地。',
      companyDescription: '云帆科技持续探索智能体和行业工作流产品，强调业务场景和模型能力结合。'
    },
    {
      id: 'posting-pm-2',
      jobCode: 'AIPM-2026-011',
      title: '智能体产品经理',
      salaryRange: '18K-28K',
      companyName: '智元实验室',
      location: '北京',
      industry: '大模型应用',
      companySize: '500-999人',
      companyType: '研究型企业',
      jobDescription: '推进 AI 工作流产品定义、Prompt 策略和质量评估机制。',
      companyDescription: '智元实验室面向企业级智能体应用和大模型协同平台，重视产品定义与实验闭环。'
    }
  ],
  'category-frontend': [
    {
      id: 'posting-fe-1',
      jobCode: 'FE-2026-009',
      title: '前端开发工程师',
      salaryRange: '14K-23K',
      companyName: '极光软件',
      location: '深圳',
      industry: '软件研发',
      companySize: '500-999人',
      companyType: '民营企业',
      jobDescription: '负责企业级平台前端研发、组件封装和复杂交互实现。',
      companyDescription: '极光软件长期服务企业数字化和中后台产品，强调工程质量和复杂交互体验。'
    },
    {
      id: 'posting-fe-2',
      jobCode: 'FE-2026-015',
      title: 'Web 前端工程师',
      salaryRange: '13K-20K',
      companyName: '深界科技',
      location: '广州',
      industry: '云计算',
      companySize: '100-499人',
      companyType: '创业公司',
      jobDescription: '参与数据产品前端开发，推动性能优化与工程体系建设。',
      companyDescription: '深界科技是一家快速成长的云计算创业团队，产品节奏快，适合锻炼全链路交付能力。'
    }
  ],
  'category-uiux': [
    {
      id: 'posting-design-1',
      jobCode: 'UX-2026-006',
      title: 'UI/UX 设计师',
      salaryRange: '11K-18K',
      companyName: '环界设计',
      location: '北京',
      industry: '数字产品设计',
      companySize: '100-499人',
      companyType: '设计机构',
      jobDescription: '负责企业级平台视觉与交互设计，并推动设计规范落地。',
      companyDescription: '环界设计专注复杂产品体验和设计系统建设，强调策略理解与项目表达。'
    }
  ],
  'category-operation': [
    {
      id: 'posting-growth-1',
      jobCode: 'GROW-2026-002',
      title: '增长运营',
      salaryRange: '10K-17K',
      companyName: '浪潮互动',
      location: '广州',
      industry: '互联网平台',
      companySize: '1000-9999人',
      companyType: '上市公司',
      jobDescription: '围绕拉新、留存与活动转化展开增长项目执行与复盘。',
      companyDescription: '浪潮互动拥有成熟的平台流量和增长体系，适合积累规模化运营经验。'
    }
  ],
  'category-test': [
    {
      id: 'posting-qa-1',
      jobCode: 'QA-2026-013',
      title: '测试开发工程师',
      salaryRange: '12K-19K',
      companyName: '衡准信息',
      location: '成都',
      industry: '软件质量',
      companySize: '500-999人',
      companyType: '民营企业',
      jobDescription: '建设自动化测试脚本、质量流程和问题诊断机制。',
      companyDescription: '衡准信息面向企业软件质量与测试平台建设，重视自动化和稳定性交付。'
    }
  ]
};

export const seedProfileHistory: ProfileHistoryItem[] = [
  {
    profileId: '1025',
    inputType: 'MANUAL',
    title: '手动录入记录_20260324',
    completeness: 88,
    competitiveness: 82,
    createdAt: '2026-03-24 10:30:00'
  },
  {
    profileId: '1024',
    inputType: 'FILE',
    title: '张三_春招后端开发简历_v2.pdf',
    completeness: 95,
    competitiveness: 89,
    createdAt: '2026-03-20 15:45:00'
  },
  {
    profileId: '1023',
    inputType: 'FILE',
    title: '李明_数据分析求职简历.pdf',
    completeness: 84,
    competitiveness: 78,
    createdAt: '2026-03-18 09:15:00'
  }
];

export const seedProfileDetails: Record<string, StudentProfileDetail> = {
  '1025': {
    profileId: '1025',
    inputType: 'MANUAL',
    completeness: 88,
    competitiveness: 82,
    radarScores: {
      technical: 85,
      certificate: 60,
      innovation: 80,
      learning: 90,
      stressTolerance: 85,
      communication: 75,
      internship: 70
    },
    aiEvaluation: '该同学具备较强的工程实践能力，熟悉后端架构与全栈开发。但在证书获取及大型企业实习经历方面略有欠缺。建议在后续规划中补充一段相关实习，以进一步提升综合竞争力。',
    createdAt: '2026-03-24 10:30:00'
  },
  '1024': {
    profileId: '1024',
    inputType: 'FILE',
    completeness: 95,
    competitiveness: 89,
    radarScores: {
      technical: 88,
      certificate: 72,
      innovation: 84,
      learning: 91,
      stressTolerance: 81,
      communication: 79,
      internship: 83
    },
    aiEvaluation: '该同学的简历信息完整，核心能力分布较为均衡，尤其在专业技能和学习能力上表现突出。若能继续补充更高强度的实习经历，将更有利于冲击头部岗位。',
    createdAt: '2026-03-20 15:45:00'
  },
  '1023': {
    profileId: '1023',
    inputType: 'FILE',
    completeness: 84,
    competitiveness: 78,
    radarScores: {
      technical: 82,
      certificate: 58,
      innovation: 77,
      learning: 86,
      stressTolerance: 74,
      communication: 80,
      internship: 65
    },
    aiEvaluation: '该同学在数据分析方向具备良好的学习基础与项目潜力，整体画像清晰。但实习经历相对薄弱，建议通过行业项目或岗位实习尽快补齐真实业务经验。',
    createdAt: '2026-03-18 09:15:00'
  }
};

export function buildMatchResult(jobId: string, profile: StudentProfileDetail): MatchResult {
  const job = seedJobs.find((item) => item.id === jobId) ?? seedJobs[0];
  const commonScore = Math.round(
    (profile.radarScores.technical +
      profile.radarScores.learning +
      profile.radarScores.communication +
      profile.radarScores.internship) /
      4
  );

  return {
    jobId: job.id,
    jobTitle: job.title,
    overallScore: commonScore,
    dimensions: [
      { name: '基础要求', score: 86, weight: 0.2 },
      { name: '职业技能', score: commonScore, weight: 0.4 },
      { name: '职业素养', score: 81, weight: 0.2 },
      { name: '发展潜力', score: 85, weight: 0.2 }
    ],
    gaps: [
      { category: '核心工具熟练度', current: 72, target: 90 },
      { category: '行业案例积累', current: 68, target: 88 },
      { category: '岗位实践深度', current: 63, target: 85 }
    ],
    strengths: [
      '专业基础与目标岗位方向高度相关',
      '具备项目经历和分析实践基础',
      '学习能力与跨团队沟通能力较为突出'
    ],
    suggestions: [
      `补齐 ${job.tags.slice(0, 2).join(' / ')} 的系统化项目实践`,
      '围绕目标行业建立 2-3 个高质量作品或案例',
      '以实习或校园项目验证长期职业方向'
    ]
  };
}
