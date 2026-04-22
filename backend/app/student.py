"""
学生画像模块 - 简历上传、解析、查询
"""
import logging
from datetime import datetime
import json
import httpx
import io
import re
import pdfplumber
from typing import Tuple, List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Query
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.config import DEEPSEEK_API_KEY
from app.auth import get_current_user, UserCredentials
from app.db import (
    get_student_profile_by_id,
    get_profiles_list_by_user,
    create_student_profile,
    update_user_has_resume,
    delete_student_profile
)

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()


# ==================== 内部工具函数 ====================

async def extract_text_from_file(file_content: bytes, filename: str) -> str:
    """提取 PDF 文本内容（限前5页）"""
    text = ""
    try:
        with pdfplumber.open(io.BytesIO(file_content)) as pdf:
            for page in pdf.pages[:5]:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return "\n".join([line.strip() for line in text.split('\n') if line.strip()])
    except Exception as e:
        logger.error(f"PDF解析失败: {e}")
        return ""


async def analyze_data_to_portrait(content_text: str):
    """调用 AI 模型进行能力画像分析"""
    prompt = f"""
    你是一个资深人力资源以及简历分析专家。请分析以下候选人资料，并严格按 JSON 格式输出：
    1. scores: 包含 technical, certificate, innovation, learning, stress_tolerance, communication, internship 这 7 个维度的 0-100 整数分值。
    2. score_completeness: 资料完整度评分 (0-100整数)。
    3. score_competitiveness: 综合竞争力评分 (0-100整数)。
    4. evaluation: 150字左右的综合评语以及建议。
    5. certificates: 请从内容中精准提取所有证书名称与奖项，以 str 数组形式返回，无则返回空数组 []。
    6. competencies: 请从经历和技能中提炼出核心硬技能和软能力，以 str 数组形式返回，无则返回空数组 []。

    评分要求：
    - 所有分数都必须是 0-100 的整数，但要尽量精确到 1 分粒度。
    - 不要习惯性输出 60、65、70、75、80、85、90 这类 5 的倍数分值，除非材料证据非常明确。
    - 7 个雷达图维度中，至少 4 个分数不能是 5 的倍数。
    - 完整度评分和竞争力评分也尽量避免使用 5 的倍数。
    - 请先结合项目经历、实习经历、证书奖项、技能、自我评价判断证据强弱，再给出分数。
    - 评分参考：
      90-100：证据充分，能力表现非常强；
      80-89：能力较强，但仍有少量短板；
      70-79：具备基础能力，仍有明显提升空间；
      60-69：有一定接触，但证据较少；
      60 以下：材料支持不足或明显偏弱。

    资料内容：
    {content_text}
    """
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
                json={
                    "model": "deepseek-chat",
                    "messages": [{"role": "user", "content": prompt}],
                    "response_format": {"type": "json_object"}
                },
                timeout=45.0
            )
            raw_content = response.json()['choices'][0]['message']['content']

            # 清洗 Markdown 格式代码块
            cleaned = re.sub(r'```json\s*|\s*```', '', raw_content.strip())
            ai_result = json.loads(cleaned)

            return (
                ai_result.get('scores', {}),
                ai_result.get('evaluation', "评价生成失败"),
                ai_result.get('score_completeness', 60),
                ai_result.get('score_competitiveness', 60),
                ai_result.get('certificates', []),
                ai_result.get('competencies', [])
            )
    except Exception as e:
        logger.exception("AI解析过程中发生了底层的异常：")
        return {
            "technical": 60, "certificate": 60, "innovation": 60, "learning": 60,
            "stress_tolerance": 60, "communication": 60, "internship": 60
        }, "解析服务异常，请稍后重试", 60, 60

JOB_CATALOG = [
    {"id": 4, "name": "Java", "desc": "负责后端服务、微服务架构开发，参与系统设计与数据库优化。", "scores": {"tech": 94, "cert": 68, "innov": 78, "learn": 86, "stress": 68, "comm": 62, "intern": 68}, "tags": ["后端", "微服务", "架构"], "skills": "Java, Spring Boot/Cloud, MySQL/Redis, Linux", "cert_req": "OCP、软件设计师"},
    {"id": 26, "name": "游戏推广", "desc": "负责游戏产品推广，渠道合作，用户获取与运营活动。", "scores": {"tech": 46, "cert": 32, "innov": 74, "learn": 76, "stress": 74, "comm": 84, "intern": 38}, "tags": ["游戏", "推广", "渠道"], "skills": "广告投放平台, 创意素材分析", "cert_req": "游戏营销认证"},
    {"id": 51, "name": "风电工程师", "desc": "负责风电场设备维护、技术支持，参与工程建设与运维。", "scores": {"tech": 82, "cert": 66, "innov": 74, "learn": 86, "stress": 78, "comm": 64, "intern": 58}, "tags": ["风电", "能源", "运维"], "skills": "电气/机械原理, SCADA系统", "cert_req": "电工证、登高证"},
    {"id": 5, "name": "产品专员/助理", "desc": "协助产品经理进行需求调研、竞品分析、原型设计。", "scores": {"tech": 56, "cert": 32, "innov": 79, "learn": 84, "stress": 62, "comm": 78, "intern": 42}, "tags": ["产品", "需求分析", "原型"], "skills": "Axure/Figma, XMind", "cert_req": "NPDP加分"},
    {"id": 25, "name": "测试工程师", "desc": "负责软件功能、性能、自动化测试。", "scores": {"tech": 78, "cert": 58, "innov": 72, "learn": 82, "stress": 68, "comm": 62, "intern": 58}, "tags": ["测试", "QA", "自动化"], "skills": "测试理论, Selenium/JMeter", "cert_req": "ISTQB认证"},
    {"id": 29, "name": "电话客服", "desc": "接听客户来电，解答咨询，处理投诉与反馈。", "scores": {"tech": 32, "cert": 28, "innov": 38, "learn": 62, "stress": 84, "comm": 86, "intern": 28}, "tags": ["客服", "电话", "服务"], "skills": "客服系统, 沟通技巧", "cert_req": "客服认证"},
    {"id": 30, "name": "电话销售", "desc": "通过电话开发客户，介绍产品，达成销售目标。", "scores": {"tech": 38, "cert": 32, "innov": 62, "learn": 72, "stress": 88, "comm": 90, "intern": 38}, "tags": ["销售", "电话", "开发"], "skills": "销售技巧, CRM系统", "cert_req": "销售认证"},
    {"id": 32, "name": "硬件测试", "desc": "负责硬件产品功能、性能、可靠性测试。", "scores": {"tech": 76, "cert": 52, "innov": 64, "learn": 78, "stress": 68, "comm": 58, "intern": 56}, "tags": ["硬件", "测试", "可靠性"], "skills": "示波器, 电路基础", "cert_req": "EMC认证"},
    {"id": 35, "name": "管培生/储备干部", "desc": "轮岗培养，了解公司业务，定向成为骨干。", "scores": {"tech": 58, "cert": 42, "innov": 78, "learn": 94, "stress": 78, "comm": 84, "intern": 38}, "tags": ["管理培训", "轮岗", "领导力"], "skills": "Office, 数据分析", "cert_req": "管理类证书"},
    {"id": 40, "name": "质检员", "desc": "负责产品质量检验，记录数据，分析原因。", "scores": {"tech": 48, "cert": 38, "innov": 48, "learn": 68, "stress": 62, "comm": 52, "intern": 38}, "tags": ["质检", "质量", "检验"], "skills": "测量工具, 质量标准", "cert_req": "质量初级认证"},
    {"id": 42, "name": "资料管理", "desc": "负责文档收集、整理、归档。", "scores": {"tech": 32, "cert": 34, "innov": 38, "learn": 62, "stress": 48, "comm": 52, "intern": 28}, "tags": ["资料", "文档", "管理"], "skills": "文档系统, Office", "cert_req": "档案管理证"},
    {"id": 45, "name": "销售助理", "desc": "协助销售团队处理订单、合同、客户沟通。", "scores": {"tech": 38, "cert": 32, "innov": 52, "learn": 72, "stress": 62, "comm": 84, "intern": 38}, "tags": ["销售", "助理", "跟单"], "skills": "CRM, 订单处理", "cert_req": "助理认证"},
    {"id": 7, "name": "储备经理人", "desc": "参与团队管理与业务拓展，培养领导力。", "scores": {"tech": 46, "cert": 42, "innov": 70, "learn": 88, "stress": 84, "comm": 86, "intern": 38}, "tags": ["管理", "销售", "领导力"], "skills": "团队激励, 绩效管理", "cert_req": "领导力证书"},
    {"id": 8, "name": "内容审核", "desc": "负责平台内容的合规性审核。", "scores": {"tech": 28, "cert": 32, "innov": 45, "learn": 62, "stress": 72, "comm": 58, "intern": 28}, "tags": ["审核", "风控", "运营"], "skills": "审核后台, 规则执行", "cert_req": "信息安全认证"},
    {"id": 10, "name": "咨询顾问", "desc": "为客户提供管理或技术咨询，撰写方案。", "scores": {"tech": 68, "cert": 52, "innov": 86, "learn": 88, "stress": 74, "comm": 92, "intern": 48}, "tags": ["咨询", "方案", "沟通"], "skills": "PPT, 结构化思维", "cert_req": "PMP、MBA"},
    {"id": 12, "name": "商务专员", "desc": "负责合同、招投标、客户对接。", "scores": {"tech": 42, "cert": 44, "innov": 56, "learn": 72, "stress": 68, "comm": 84, "intern": 38}, "tags": ["商务", "招投标", "合同"], "skills": "招投标流程, 合同管理", "cert_req": "招投标证"},
    {"id": 13, "name": "培训师", "desc": "负责企业内外部培训，开发课程。", "scores": {"tech": 58, "cert": 48, "innov": 82, "learn": 88, "stress": 62, "comm": 94, "intern": 46}, "tags": ["培训", "讲师", "课程开发"], "skills": "课程开发, 演讲技巧", "cert_req": "TTT认证"},
    {"id": 15, "name": "实施工程师", "desc": "负责软件现场部署、调试、培训。", "scores": {"tech": 72, "cert": 48, "innov": 58, "learn": 84, "stress": 76, "comm": 80, "intern": 58}, "tags": ["实施", "部署", "技术支持"], "skills": "SQL, Linux, 网络基础", "cert_req": "PMP、厂商认证"},
    {"id": 16, "name": "广告销售", "desc": "开发广告客户，制定媒体投放方案。", "scores": {"tech": 44, "cert": 38, "innov": 72, "learn": 74, "stress": 88, "comm": 92, "intern": 42}, "tags": ["广告", "销售", "媒体"], "skills": "投放策略, 媒介知识", "cert_req": "Google Ads认证"},
    {"id": 18, "name": "律师助理", "desc": "协助律师整理案卷、起草文书。", "scores": {"tech": 58, "cert": 72, "innov": 52, "learn": 82, "stress": 62, "comm": 76, "intern": 42}, "tags": ["法律", "助理", "文书"], "skills": "文书写作, 法律检索", "cert_req": "法考（备考）"},
    {"id": 19, "name": "CEO助理", "desc": "协助高层处理日常事务，协调各部门。", "scores": {"tech": 64, "cert": 42, "innov": 82, "learn": 88, "stress": 84, "comm": 96, "intern": 52}, "tags": ["助理", "管理", "协调"], "skills": "商务礼仪, 时间管理", "cert_req": "秘书证"},
    {"id": 21, "name": "招聘专员", "desc": "负责简历筛选、面试安排、渠道维护。", "scores": {"tech": 42, "cert": 38, "innov": 58, "learn": 78, "stress": 68, "comm": 86, "intern": 38}, "tags": ["招聘", "人力资源", "面试"], "skills": "招聘渠道, 人才测评", "cert_req": "人力资源师"},
    {"id": 2, "name": "BD经理", "desc": "负责商务拓展，建立合作伙伴关系。", "scores": {"tech": 38, "cert": 35, "innov": 82, "learn": 76, "stress": 88, "comm": 94, "intern": 52}, "tags": ["商务拓展", "合作", "谈判"], "skills": "谈判技巧, 资源整合", "cert_req": "谈判培训证书"},
    {"id": 28, "name": "猎头顾问", "desc": "负责中高端人才寻访，客户开发。", "scores": {"tech": 52, "cert": 48, "innov": 74, "learn": 86, "stress": 84, "comm": 94, "intern": 52}, "tags": ["猎头", "招聘", "人才寻访"], "skills": "Mapping, 沟通谈判", "cert_req": "猎头认证"},
    {"id": 37, "name": "网络客服", "desc": "通过在线聊天工具解答客户问题。", "scores": {"tech": 34, "cert": 28, "innov": 38, "learn": 62, "stress": 82, "comm": 86, "intern": 28}, "tags": ["客服", "在线", "服务"], "skills": "打字速度, 多任务处理", "cert_req": "客服认证"},
    {"id": 31, "name": "专利代理", "desc": "负责专利撰写、申请、答复审查意见。", "scores": {"tech": 76, "cert": 92, "innov": 74, "learn": 84, "stress": 66, "comm": 78, "intern": 56}, "tags": ["专利", "知识产权", "法律"], "skills": "专利检索, 审查答复", "cert_req": "专利代理师证"},
    {"id": 33, "name": "社区运营", "desc": "负责社群活跃、内容产出、活动策划。", "scores": {"tech": 48, "cert": 32, "innov": 82, "learn": 84, "stress": 68, "comm": 92, "intern": 46}, "tags": ["社区", "运营", "用户"], "skills": "社群工具, 活动策划", "cert_req": "新媒体运营证"},
    {"id": 34, "name": "科研人员", "desc": "从事基础或应用研究，实验设计。", "scores": {"tech": 88, "cert": 62, "innov": 96, "learn": 92, "stress": 68, "comm": 64, "intern": 68}, "tags": ["科研", "研发", "论文"], "skills": "数据分析, 实验设计", "cert_req": "学术成果"},
    {"id": 36, "name": "统计员", "desc": "负责数据收集、整理、统计分析。", "scores": {"tech": 48, "cert": 38, "innov": 52, "learn": 72, "stress": 58, "comm": 54, "intern": 32}, "tags": ["统计", "数据", "报表"], "skills": "Excel高级, SPSS", "cert_req": "统计证"},
    {"id": 38, "name": "网络销售", "desc": "通过网络渠道开发客户，完成指标。", "scores": {"tech": 42, "cert": 32, "innov": 66, "learn": 74, "stress": 86, "comm": 88, "intern": 38}, "tags": ["销售", "网络", "渠道"], "skills": "线上沟通, CRM", "cert_req": "营销认证"},
    {"id": 39, "name": "英语翻译", "desc": "负责英文资料翻译、口译。", "scores": {"tech": 48, "cert": 78, "innov": 52, "learn": 82, "stress": 62, "comm": 88, "intern": 42}, "tags": ["翻译", "英语", "口译"], "skills": "口译笔译, Trados", "cert_req": "专八、CATTI"},
    {"id": 41, "name": "质量管理", "desc": "建立质量体系，策划测试方案。", "scores": {"tech": 72, "cert": 68, "innov": 76, "learn": 84, "stress": 74, "comm": 66, "intern": 52}, "tags": ["质量", "管理", "测试"], "skills": "ISO9001, SPC/FMEA", "cert_req": "CQE认证"},
    {"id": 43, "name": "软件测试", "desc": "负责功能、性能、自动化测试。", "scores": {"tech": 78, "cert": 58, "innov": 72, "learn": 84, "stress": 68, "comm": 64, "intern": 58}, "tags": ["测试", "QA", "自动化"], "skills": "Pytest, JMeter", "cert_req": "ISTQB认证"},
    {"id": 44, "name": "运营专员", "desc": "协助运营部门进行活动策划、分析。", "scores": {"tech": 52, "cert": 38, "innov": 74, "learn": 82, "stress": 66, "comm": 78, "intern": 42}, "tags": ["运营", "助理", "活动"], "skills": "内容排版, 社群维护", "cert_req": "运营证书"},
    {"id": 46, "name": "销售工程师", "desc": "负责技术型产品的销售及方案。", "scores": {"tech": 74, "cert": 52, "innov": 78, "learn": 84, "stress": 86, "comm": 92, "intern": 48}, "tags": ["销售", "技术", "解决方案"], "skills": "方案演示, 谈判技巧", "cert_req": "技术认证"},
    {"id": 1, "name": "APP推广", "desc": "负责APP线上推广、渠道合作。", "scores": {"tech": 42, "cert": 28, "innov": 74, "learn": 78, "stress": 68, "comm": 85, "intern": 44}, "tags": ["推广", "增长", "数据分析"], "skills": "Google Analytics, Excel", "cert_req": "营销师"},
    {"id": 3, "name": "C/C++", "desc": "负责系统级软件、高性能计算开发。", "scores": {"tech": 96, "cert": 64, "innov": 82, "learn": 88, "stress": 72, "comm": 58, "intern": 65}, "tags": ["后端", "嵌入式", "高性能"], "skills": "C/C++, 算法, OS", "cert_req": "软考高级"},
    {"id": 6, "name": "储备干部", "desc": "轮岗学习业务和管理技能。", "scores": {"tech": 48, "cert": 38, "innov": 72, "learn": 92, "stress": 78, "comm": 82, "intern": 34}, "tags": ["管培", "轮岗", "领导力"], "skills": "Office, 沟通工具", "cert_req": "管理证书"},
    {"id": 9, "name": "前端开发", "desc": "负责Web前端页面及性能优化。", "scores": {"tech": 92, "cert": 56, "innov": 84, "learn": 86, "stress": 62, "comm": 66, "intern": 58}, "tags": ["前端", "JavaScript", "UI"], "skills": "React/Vue, TypeScript", "cert_req": "软考、CET-4"},
    {"id": 11, "name": "售后客服", "desc": "处理客户咨询，解决投诉。", "scores": {"tech": 32, "cert": 28, "innov": 38, "learn": 62, "stress": 82, "comm": 86, "intern": 28}, "tags": ["客服", "售后", "服务"], "skills": "冲突解决, 产品知识", "cert_req": "客服认证"},
    {"id": 14, "name": "大客户代表", "desc": "负责大客户开拓与维护。", "scores": {"tech": 52, "cert": 42, "innov": 78, "learn": 82, "stress": 92, "comm": 96, "intern": 52}, "tags": ["大客户", "销售", "维护"], "skills": "谈判, CRM, 行业分析", "cert_req": "销售经理认证"},
    {"id": 17, "name": "律师", "desc": "提供法律咨询，起草合同，代理诉讼。", "scores": {"tech": 86, "cert": 98, "innov": 72, "learn": 88, "stress": 78, "comm": 84, "intern": 62}, "tags": ["法律", "诉讼", "合规"], "skills": "文书写作, 合规管理", "cert_req": "执业资格证"},
    {"id": 20, "name": "技术支持", "desc": "解决产品使用问题，参与培训。", "scores": {"tech": 74, "cert": 48, "innov": 58, "learn": 84, "stress": 78, "comm": 86, "intern": 56}, "tags": ["技术支持", "售后", "培训"], "skills": "故障排查, Linux", "cert_req": "厂商认证"},
    {"id": 22, "name": "日语翻译", "desc": "负责日文资料翻译、口译。", "scores": {"tech": 48, "cert": 78, "innov": 52, "learn": 82, "stress": 62, "comm": 88, "intern": 42}, "tags": ["翻译", "日语", "口译"], "skills": "N1, 商务礼仪", "cert_req": "N1、CATTI"},
    {"id": 23, "name": "档案管理", "desc": "负责档案整理、编号、存储。", "scores": {"tech": 28, "cert": 32, "innov": 32, "learn": 58, "stress": 48, "comm": 52, "intern": 28}, "tags": ["档案", "行政", "整理"], "skills": "档案系统, 保密规范", "cert_req": "档案证"},
    {"id": 24, "name": "法务专员", "desc": "协助处理合同、知识产权事务。", "scores": {"tech": 68, "cert": 82, "innov": 64, "learn": 82, "stress": 68, "comm": 74, "intern": 44}, "tags": ["法务", "合同", "合规"], "skills": "合同审核, 风险识别", "cert_req": "法考必备"},
    {"id": 49, "name": "招投标专员", "desc": "负责投标文件编制、投标管理。", "scores": {"tech": 56, "cert": 58, "innov": 62, "learn": 78, "stress": 72, "comm": 74, "intern": 44}, "tags": ["招投标", "标书", "商务"], "skills": "电子投标平台, 法律", "cert_req": "招投标证"},
    {"id": 27, "name": "游戏运营", "desc": "负责活动策划、数据分析。", "scores": {"tech": 58, "cert": 42, "innov": 82, "learn": 84, "stress": 74, "comm": 82, "intern": 48}, "tags": ["游戏", "运营", "数据分析"], "skills": "分层运营, 用户留存", "cert_req": "运营认证"},
    {"id": 47, "name": "销售运营", "desc": "负责数据支持、CRM维护。", "scores": {"tech": 64, "cert": 48, "innov": 72, "learn": 82, "stress": 68, "comm": 78, "intern": 46}, "tags": ["销售", "运营", "数据分析"], "skills": "绩效分析, BI工具", "cert_req": "销售运营证"},
    {"id": 48, "name": "项目助理", "desc": "协助进行计划管理、进度跟踪。", "scores": {"tech": 58, "cert": 42, "innov": 68, "learn": 82, "stress": 74, "comm": 78, "intern": 48}, "tags": ["项目", "助理", "协调"], "skills": "Jira, 风险管理", "cert_req": "PMP初级"},
    {"id": 50, "name": "项目经理", "desc": "负责项目全生命周期管理。", "scores": {"tech": 82, "cert": 68, "innov": 86, "learn": 90, "stress": 88, "comm": 92, "intern": 62}, "tags": ["项目管理", "领导", "交付"], "skills": "敏捷开发, 预算控制", "cert_req": "PMP、ACP"}
]

async def analyze_job_match(profile: dict) -> dict:
    """
    根据数据库 student_profiles 表结构重写的全维度匹配函数
    """

    # 1. 准备岗位库数据 (51个岗位)
    job_catalog_json = json.dumps(JOB_CATALOG, ensure_ascii=False)

    # 2. 构造全维度画像文本 (严格对应数据库字段)
    portrait_context = f"""
    ### [候选人全维度画像]
    基本信息: {profile.get('title', '未命名画像')}
    核心能力评分 (0-100):
        - 技术得分 (technical_score): {profile.get('technical_score', 0)}
        - 证书得分 (certificate_score): {profile.get('certificate_score', 0)}
        - 创新得分 (innovation_score): {profile.get('innovation_score', 0)}
        - 学习得分 (learning_score): {profile.get('learning_score', 0)}
        - 抗压得分 (stress_score): {profile.get('stress_score', 0)}
        - 沟通得分 (communication_score): {profile.get('communication_score', 0)}
        - 实习得分 (internship_score): {profile.get('internship_score', 0)}
    结构化资产:
        - 已获证书: {profile.get('certificates', [])} 
        - 关键能力标签: {profile.get('competencies', [])}
    AI评价: {profile.get('ai_evaluation', '无')}
    """

    # 3. 构造 Prompt
    prompt = f"""
    你是一位资深的职场规划导师和人岗匹配专家。请阅读[候选人全维度画像]，并从[岗位标准库]中挑选最匹配的三个岗位，按照匹配度由高到低排列。

    {portrait_context}

    ### [岗位标准库]
    {job_catalog_json}

    ### [任务要求]
    1. 计算匹配度：对比候选人画像与岗位画像的匹配程度。
    2. 生成报告：为每个推荐岗位生成深度分析。
    3. 必须返回纯 JSON 格式（不含 Markdown 代码块标签），结构需适配 `match_reports` 表存储需求。

    ### [输出 JSON 结构]
  {{
        
        "recommendations": [
            {{
                "category_id": 岗位ID,
                "category_name": "岗位名称",
                "match_reason": "结合画像分值和证书的推荐理由"
            }}
        ]
        
    }}
    """

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
                json={
                    "model": "deepseek-chat",
                    "messages": [
                        {"role": "system", "content": "你是一个专业的人才匹配系统，只输出JSON。"},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.3
                },
                timeout=60.0
            )
            response.raise_for_status()
            result_text = response.json()['choices'][0]['message']['content']
            cleaned = re.sub(r'```json\s*|\s*```', '', result_text.strip())
            return json.loads(cleaned)

        except Exception as e:
            logger.error(f"AI匹配报告生成异常: {e}")
            raise Exception("AI分析服务暂时不可用")
# ==================== 请求/响应模型 (Schemas) ====================

class RadarScores(BaseModel):
    """雷达图能力维度分值"""
    technical: int = Field(default=0, ge=0, le=100)
    certificate: int = Field(default=0, ge=0, le=100)
    innovation: int = Field(default=0, ge=0, le=100)
    learning: int = Field(default=0, ge=0, le=100)
    stress_tolerance: int = Field(default=0, ge=0, le=100)
    communication: int = Field(default=0, ge=0, le=100)
    internship: int = Field(default=0, ge=0, le=100)


class EducationItem(BaseModel):
    university: str
    major: str
    grade: str
    degree: str


class InternshipItem(BaseModel):
    company: str
    position: str
    duration: str
    description: str


class ProjectItem(BaseModel):
    project_name: str
    role: str
    duration: str
    description: str


class ManualEntryRequest(BaseModel):
    """手动录入能力数据请求"""
    education: EducationItem
    skills: List[str]
    internships: Optional[List[InternshipItem]] = []
    projects: Optional[List[ProjectItem]] = []
    awards: Optional[List[str]] = []
    self_evaluation: Optional[str] = ""


# ==================== 简历上传业务 ====================

@router.post("/profiles/upload-resume")
async def upload_resume(
        file: UploadFile = File(...),
        user: UserCredentials = Depends(get_current_user)
):
    """上传 PDF 简历并自动生成能力画像"""
    if not file.filename.lower().endswith(".pdf"):
        return JSONResponse(status_code=400, content={"code": 400, "message": "文件错误", "data": None})

    MAX_SIZE = 5 * 1024 * 1024  # 5MB
    file_content = await file.read()
    if len(file_content) > MAX_SIZE:
        return JSONResponse(status_code=400, content={"code": 400, "message": "文件错误", "data": None})

    try:
        text = await extract_text_from_file(file_content, file.filename)
        scores, evaluation, completeness, competitiveness, certificates, competencies = await analyze_data_to_portrait(text)

        db_data = {
            "title": file.filename,
            "input_type": "FILE",
            "radar_scores": scores,
            "score_completeness": completeness,
            "score_competitiveness": competitiveness,
            "certificates": certificates,
            "competencies": competencies,
            "ai_evaluation": evaluation

        }

        new_profile_id = create_student_profile(user.user_id, db_data)
        update_user_has_resume(user.user_id)
        return {"code": 200, "message": "简历上传并解析成功", "data": {"profile_id": new_profile_id}}
    except Exception as e:
        logger.error(f"简历处理流程崩溃: {e}")
        return JSONResponse(status_code=500,
                            content={"code": 500, "message": "服务器解析失败，请检查排版后重试", "data": None})


# ==================== 画像查询业务 ====================

@router.get("/profiles/list")
async def list_profiles(
        page: int = Query(1, ge=1),
        limit: int = Query(10, ge=1),
        user: UserCredentials = Depends(get_current_user)
):
    """获取当前用户的所有画像列表"""
    rows, total = get_profiles_list_by_user(user.user_id, page, limit)

    formatted = [{
        "profile_id": r["id"],
        "title": r.get("title", "未命名"),
        "input_type": r.get("input_type", "MANUAL"),
        "score_completeness": r.get("completeness_score", 0),
        "score_competitiveness": r.get("competitiveness_score", 0),
        "created_at": r["created_at"].strftime("%Y-%m-%d %H:%M:%S") if r.get("created_at") else ""
    } for r in rows]

    return {
        "code": 200,
        "message": "成功",
        "data": {
            "total": total,
            "limit": limit,
            "page": page,
            "items": formatted
        }
    }


@router.get("/profiles/{profile_id}")
async def get_profile(
        profile_id: int,
        user: UserCredentials = Depends(get_current_user)
):
    """获取指定画像的详细评估数据"""
    try:
        row = get_student_profile_by_id(profile_id)

        if row is None:
            return JSONResponse(status_code=404, content={"code": 404, "message": "内容不存在", "data": None})

        if row.get("user_id") != user.user_id:
            return JSONResponse(status_code=403, content={"code": 403, "message": "无权访问该数据", "data": None})

        data = {
            "profile_id": row["id"],
            "input_type": row.get("input_type", "MANUAL"),
            "score_completeness": row.get("completeness_score", 0),
            "score_competitiveness": row.get("competitiveness_score", 0),
            "radar_scores": {
                "technical": row.get("technical_score", 0),
                "certificate": row.get("certificate_score", 0),
                "innovation": row.get("innovation_score", 0),
                "learning": row.get("learning_score", 0),
                "stress_tolerance": row.get("stress_score", 0),
                "communication": row.get("communication_score", 0),
                "internship": row.get("internship_score", 0)
            },
            "ai_evaluation": row.get("ai_evaluation", "暂无数据"),
            "created_at": row["created_at"].strftime("%Y-%m-%d %H:%M:%S") if row.get("created_at") else ""
        }
        return {"code": 200, "message": "获取画像详情成功", "data": data}

    except Exception as e:
        logger.error(f"获取画像详情崩溃: {e}")
        return JSONResponse(status_code=500, content={"code": 500, "message": "服务器内部出现错误", "data": None})


# ==================== 手动录入业务 ====================

@router.delete("/profiles/{profile_id}")
async def delete_profile(
        profile_id: int,
        user: UserCredentials = Depends(get_current_user)
):
    try:
        deleted = delete_student_profile(profile_id, user.user_id)
        if not deleted:
            return JSONResponse(status_code=404, content={"code": 404, "message": "画像不存在或无权删除", "data": None})

        return {"code": 200, "message": "画像已删除", "data": {}}
    except Exception as e:
        logger.error(f"删除画像失败: {e}")
        return JSONResponse(status_code=500, content={"code": 500, "message": "删除画像失败，请稍后重试", "data": None})


@router.post("/profiles/manual-entry")
async def manual_entry(
        payload: ManualEntryRequest,
        user: UserCredentials = Depends(get_current_user)
):
    """通过表单数据手动创建能力画像"""
    try:
        def format_section(obj_list):
            if not obj_list: return "无"
            parsed_list = [item.dict() if hasattr(item, 'dict') else item for item in obj_list]
            return json.dumps(parsed_list, ensure_ascii=False)

        # 构造解析文本
        text_content = f"""
            教育背景: {format_section([payload.education])}
            技能: {format_section(payload.skills)}
            实习: {format_section(payload.internships)}
            项目: {format_section(payload.projects)}
            奖项: {format_section(payload.awards)}
            自我评价: {payload.self_evaluation}
            """

        scores, evaluation, completeness, competitiveness, certs, comps = await analyze_data_to_portrait(text_content)

        # 生成带时间戳的唯一标题
        title_date = datetime.now().strftime("%m%d_%H%M%S")
        db_data = {
            "title": f"手动录入画像_{title_date}",
            "input_type": "MANUAL",
            "radar_scores": scores,
            "score_completeness": completeness,
            "score_competitiveness": competitiveness,
            "ai_evaluation": evaluation,
            "certificates": certs,
            "competencies": comps
        }

        new_profile_id = create_student_profile(user.user_id, db_data)
        update_user_has_resume(user.user_id)
        return {"code": 200, "message": "手动录入并解析成功", "data": {"profile_id": new_profile_id}}
    except Exception as e:
        logger.error(f"手动录入业务异常: {e}")
        return JSONResponse(status_code=500, content={"code": 500, "message": "解析异常，请稍后重试", "data": None})


@router.get("/profiles/recommend-job/{profile_id}")
async def get_job_recommendation(
        profile_id: int,
        user: UserCredentials = Depends(get_current_user)
):
    """通过 AI 分析当前能力画像最匹配的岗位"""
    try:
        # 1. 获取画像数据
        profile = get_student_profile_by_id(profile_id)
        if not profile:
            return JSONResponse(
                status_code=404,
                content={"code": 404, "message": "目标画像不存在", "data": None}
            )

        # 2. 权限校验（确保用户只能分析自己的画像）
        if profile.get('user_id') and profile['user_id'] != user.user_id:
            return JSONResponse(
                status_code=403,
                content={"code": 403, "message": "无权访问其他用户的画像数据", "data": None}
            )

        # 3. 执行 AI 分析逻辑
        matching_data = await analyze_job_match(profile)

        # 4. 统一格式返回
        return JSONResponse(
            status_code=200,
            content={"code": 200, "message": "岗位推荐成功", "data": matching_data}
        )

    except Exception as e:
        logger.error(f"人岗匹配分析异常: {e}")
        return JSONResponse(
            status_code=500,
            content={"code": 500, "message": "匹配分析异常，请稍后重试", "data": None}
        )
