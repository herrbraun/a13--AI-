import logging
import json
import httpx
import re
from fastapi import APIRouter, Depends, Query,Body
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from app.config import DEEPSEEK_API_KEY
from app.auth import get_current_user, UserCredentials
from app.db import (
    get_student_profile_by_id,
    get_job_profile_data,
    get_job_graph_data,
    create_match_report,
    get_match_report_by_id, get_reports_history, update_report_data, update_report_module_save, get_polish_context
)

logger = logging.getLogger(__name__)
router = APIRouter()




# ==================== 请求模型 ====================
class GenerateReportRequest(BaseModel):
    profile_id: int
    target_category_id: int


# ==================== AI 核心逻辑 ====================
async def generate_report_from_ai(student_data: dict, job_data: dict, relations_data: dict) -> dict:
    """调用 DeepSeek 生成人岗匹配报告"""

    prompt = f"""
    你是一位资深的职业规划专家。请根据以下[候选人画像数据]和[目标岗位标准]，对候选人进行深度的人岗匹配分析，并严格按指定的 JSON 格式输出结果。

    ### 1. 候选人画像数据 (Student Data)
    - 综合能力雷达分: {student_data.get('radar_scores', {})}
    - 简历与背景分析: {student_data.get('ai_evaluation', '无详细评价')}
    - 已获证书：{student_data.get('certificates', [])}
    - 核心能力：{student_data.get('competencies', [])}
    - 各项能力分数: 
    technical: {student_data.get('technical_score', {})},certificate: {student_data.get('certificate_score', {})},
    innovation: {student_data.get('innovation_score', {})},learning: {student_data.get('learning_score', {})},
    stress: {student_data.get('stress_score', {})},communication: {student_data.get('communication_score', {})},
    internship: {student_data.get('internship_score', {})}

    ### 2. 目标岗位标准 (Job Standard)
    - 岗位名称: {job_data.get('category_name', '目标岗位')}
    - 核心要求: {job_data.get('description', '')}
    - 技能硬性要求: {job_data.get('technical_skills', '暂无')}
    - 证书硬性要求: {job_data.get('certificates', '暂无')}
    - 岗位及格线(雷达分): 
      technical: {job_data.get('score_technical', 60)}, certificate: {job_data.get('score_certificate', 60)}, 
      innovation: {job_data.get('score_innovation', 60)}, learning: {job_data.get('score_learning', 60)}, 
      stress: {job_data.get('score_stress', 60)}, communication: {job_data.get('score_communication', 60)}, 
      internship: {job_data.get('score_internship', 60)}

    ### 3. 该岗位的行业职业路径 (Career Path Reference)
    - 前置/后置路径参考: {relations_data}

    ### 任务要求：
    请对比以上数据，严格输出包含以下 JSON 对象，不要包含任何 Markdown 标记或多余的解释文字：
    1. "dimensions":包含 4 个维度 (basic_requirements, professional_skills, professional_quality, development_potential)。每个维度下有 score(0-100), analysis(简短分析), gap(差距与不足)。
    2. "career_path": 数组，严格按照参考路径编写对象，只关注岗位晋升，最高只提供到候选人的目标岗位，目标岗位之上的晋升忽略。stage_name为岗位名，stage_enum 必须为 "ENTRY", "SENIOR", "EXPERT"三种之一。每个对象包含 timeline(预计年限，如"毕业后1-3年"，从第一年开始) 和 core_objective(在该阶段的核心目标),根据候选人的画像编写。
    3. "action_plan": 包含 short_term(短期, 数组), mid_term(中期, 数组), evaluation_metrics(evaluation_metrics, 数组)的三种职业行动计划。要求具体可执行。
    4. “overall_score”: 综合匹配度得分 (0-100）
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
                timeout=60.0  # 报告生成通常较慢，建议把超时设长一点
            )
            raw_content = response.json()['choices'][0]['message']['content']

            # 清理 Markdown 代码块
            cleaned = re.sub(r'```json\s*|\s*```', '', raw_content.strip())
            return json.loads(cleaned)
    except Exception as e:
        logger.error(f"AI 生成报告失败: {e}")
        raise Exception("AI 生成服务异常")



# app/report.py 中的 AI 处理函数

async def ai_polish_logic(module_name: str, draft: any, context: dict):
    """严格按照提供的逻辑进行 DeepSeek 润色"""
    report = context['report']
    student = context['student']
    job = context['job']
    relations_data = context.get('relations', [])

    current_report_context = {
        "overall_score": report.get('overall_score'),
        "match_analysis": report.get('match_analysis'),
        "career_path": report.get('career_path'),
        "action_plan": report.get('action_plan')
    }

    prompt = f"""
    你是一位资深的职业规划专家。请根据以下[学生画像数据]和[目标岗位标准]，对学生进行深度的人岗匹配分析。

    ### 1. 学生画像数据 (Student Data)
    - 综合能力雷达分: {student.get('radar_scores', {})}
    - 简历与背景分析: {student.get('ai_evaluation', '无详细评价')}
    - 已获证书：{student.get('certificates', [])}
    - 核心能力：{student.get('competencies', [])}
    - 各项能力分数(仅供内部参考): 
    technical: {student.get('technical_score', {})},certificate: {student.get('certificate_score', {})},
    innovation: {student.get('innovation_score', {})},learning: {student.get('learning_score', {})},
    stress: {student.get('stress_score', {})},communication: {student.get('communication_score', {})},
    internship: {student.get('internship_score', {})}

    ### 2. 目标岗位标准 (Job Standard)
    - 岗位名称: {job.get('category_name', '目标岗位')}
    - 核心要求: {job.get('description', '')}
    - 技能硬性要求: {job.get('technical_skills', '暂无')}
    - 岗位及格线(雷达分,仅供参考): 
      technical: {job.get('score_technical', 60)}, certificate: {job.get('score_certificate', 60)}, 
      innovation: {job.get('score_innovation', 60)}, learning: {job.get('score_learning', 60)}, 
      stress: {job.get('score_stress', 60)}, communication: {job.get('score_communication', 60)}, 
      internship: {job.get('score_internship', 60)}

    ### 3. 该岗位的行业职业路径
    - 前置/后置路径参考: {relations_data}

    ### 4. 报告 (参考背景，请保持逻辑一致性)
    {json.dumps(current_report_context, ensure_ascii=False)}

    ### 5. 当前处理模块：{module_name}
    ### 6. 待处理的草稿 (润色重点)：
    {json.dumps(draft, ensure_ascii=False)}

    ### 核心任务与严格约束（违规将导致系统崩溃）：
    1. 【严禁暴露数据库字段】绝对不可输出如 "technical: 75" 这样的格式。必须转化为自然语言，例如“候选人的技术能力（85分）”。所有英文维度名必须翻译为中文。
    2. 【严禁 JSON 嵌套字符串】输出对象内的任何文本字段（如 analysis）必须是纯文本语言！**严禁将一个 JSON 结构序列化成字符串塞进 analysis 字段里**。
    3. 如果当前模块是 'overall_score'，其润色结果直接是草稿的数字，"missing_feedback"输出为空。
    4. 检查润色后的报告并判断完成度，一个0-100的整数，放在is_complete字段中。
    完整报告格式如下
    1. "dimensions":包含 4 个维度 (basic_requirements, professional_skills, professional_quality, development_potential)。每个维度下有 score(0-100), analysis(简短分析), gap(差距与不足)。
    2. "career_path": 数组，严格按照参考路径编写对象，只关注岗位晋升，最高只提供到候选人的目标岗位，目标岗位之上的晋升忽略。stage_name为岗位名，stage_enum 必须为 "ENTRY", "SENIOR", "EXPERT"三种之一。每个对象包含 timeline(预计年限，如"毕业后1-3年"，从第一年开始) 和 core_objective(在该阶段的核心目标),根据候选人的画像编写。
    3. "action_plan": 包含 short_term(短期, 数组), mid_term(中期, 数组), evaluation_metrics(evaluation_metrics, 数组)的三种职业行动计划。要求具体可执行。
    4. “overall_score”: 综合匹配度得分 (0-100）

    ### 输出格式要求：
    必须开启 JSON_OBJECT 模式，严格输出包含以下 3 个字段的对象：
    {{
        "is_complete": int,
        ”complete_message":<有关润色后的完整报告完成度的评价与建议，改进空间，需要有具体实施建议，字符串格式>,
        "missing_feedback": ["有关待润色部分的建议1", "建议2"],
        "polished_content": <这里放入润色后的内容（对象、数组或数字），只包括待润色的部分，严禁补充待处理的草稿之外的部分，绝对不要加多余的外壳，不要将对象转为字符串！>
    }}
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
                timeout=60.0
            )
            raw_content = response.json()['choices'][0]['message']['content']
            cleaned = re.sub(r'```json\s*|\s*```', '', raw_content.strip())
            return json.loads(cleaned)
    except Exception as e:
        logger.error(f"AI 润色失败: {e}")
        raise Exception("AI 生成服务异常")


# ==================== 报告生成接口 ====================
@router.post("/reports/generate")
async def generate_report(
        req: GenerateReportRequest,
        user: UserCredentials = Depends(get_current_user)
):
    try:
        # 1. 获取并校验学生画像
        student_profile = get_student_profile_by_id(req.profile_id)
        if not student_profile:
            return JSONResponse(status_code=404, content={"code": 404, "message": "未找到对应的学生画像", "data": None})
        if student_profile.get("user_id") != user.user_id:
            return JSONResponse(status_code=403,
                                content={"code": 403, "message": "无权操作其他用户的画像", "data": None})

        # 2. 获取目标岗位详情与行业路径
        job_category = get_job_profile_data(req.target_category_id)
        if not job_category:
            return JSONResponse(status_code=404, content={"code": 404, "message": "未找到目标岗位标准", "data": None})

        job_relations = get_job_graph_data(req.target_category_id)

        # 3. 调用 AI 核心推理引擎
        logger.info(
            f"正在为 User:{user.user_id} 生成 Profile:{req.profile_id} 匹配 Job:{req.target_category_id} 的报告...")
        ai_result = await generate_report_from_ai(student_profile, job_category, job_relations)

        # 4. 组装最终入库的数据
        db_report_data = {
            "profile_id": req.profile_id,
            "target_category_id": req.target_category_id,
            "overall_score": ai_result.get("overall_score", 0),
            "match_analysis": ai_result.get("dimensions", {}),
            "career_path": ai_result.get("career_path", []),
            "action_plan": ai_result.get("action_plan", {})
        }

        # 5. 存入数据库并获取生成的 Report ID
        report_id = create_match_report(user.user_id, db_report_data)

        # 6. 返回成功响应
        return {
            "code": 200,
            "message": "报告生成成功",
            "data": {
                "report_id": report_id
            }
        }

    except Exception as e:
        logger.error(f"生成报告业务崩溃: {e}")
        return JSONResponse(
            status_code=500,
            content={"code": 500, "message": f"报告生成失败: {str(e)}", "data": None}
        )


@router.get("/reports/get/{report_id}")
async def get_report_detail(
        report_id: int,
        user: UserCredentials = Depends(get_current_user)
):
    """取得人岗匹配报告详情"""
    try:
        report = get_match_report_by_id(report_id)

        if not report:
            return JSONResponse(status_code=404, content={"code": 404, "message": "报告不存在", "data": None})

        # 鉴权：只能看自己的报告
        if report['user_id'] != user.user_id:
            return JSONResponse(status_code=403, content={"code": 403, "message": "无权访问此报告", "data": None})

        raw_analysis = report.get('match_analysis', {})
        final_match_analysis = {
            "overall_score": report['overall_score'],  # 独立字段
            "dimensions": {
                "basic_requirements": raw_analysis.get("basic_requirements", {}),
                "professional_skills": raw_analysis.get("professional_skills", {}),
                "development_potential": raw_analysis.get("development_potential", {}),
                "professional_quality": raw_analysis.get("professional_quality", {})
            }
        }

        return {
            "code": 200,
            "message": "成功",
            "data": {
                "report_id": report['id'],
                "target_category_id": report['target_category_id'],
                "match_analysis": final_match_analysis,
                "career_path": report['career_path'],
                "action_plan": report['action_plan'],
                "created_at": report['created_at'].strftime("%Y-%m-%d %H:%M:%S")
            }
        }
    except Exception as e:
        logger.error(f"获取报告接口异常: {e}")
        return JSONResponse(status_code=500, content={"code": 500, "message": "服务器内部错误", "data": None})



@router.get("/reports/history")
async def get_history(
        page: int = Query(1, ge=1),
        limit: int = Query(10, ge=1),
        user: UserCredentials = Depends(get_current_user)
):
    """获取历史报告列表"""
    items, total = get_reports_history(user.user_id, page, limit)

    # 格式化时间并返回
    for item in items:
        if item['created_at']:
            item['created_at'] = item['created_at'].strftime("%Y-%m-%d %H:%M:%S")

    return {
        "code": 200,
        "message": "获取历史报告列表成功",
        "data": {
            "total": total,
            "page": page,
            "limit": limit,
            "items": items
        }
    }


# ==================== 2. 手动编辑报告详情 ====================
@router.put("/reports/edit/{report_id}")
async def edit_report(
        report_id: int,
        update_data: dict = Body(...),  # 结构需包含 target_category_id, match_analysis 等
        user: UserCredentials = Depends(get_current_user)
):
    success = update_report_data(report_id, user.user_id, update_data)
    if not success:
        return JSONResponse(status_code=404, content={"code": 404, "message": "内容不存在或无权修改", "data": None})

    return {"code": 200, "message": "修改成功", "data": None}


# ==================== 3. 智能润色与完整性检查 ====================
@router.post("/reports/{report_id}/polish")
async def polish_report_module(
        report_id: int,
        module_data: dict = Body(...),
        user: UserCredentials = Depends(get_current_user)
):
    module_name = module_data.get("module_name")
    draft = module_data.get("draft_content")

    # 1. 鉴权与获取上下文
    context = get_polish_context(report_id)
    if not context or context['report']['user_id'] != user.user_id:
        return JSONResponse(status_code=404, content={"code": 404, "message": "报告不存在"})

    try:
        ai_result = await ai_polish_logic(module_name, str(draft), context)

        def deep_parse(data):
            if isinstance(data, str):
                val = data.strip()
                if (val.startswith('{') and val.endswith('}')) or (val.startswith('[') and val.endswith(']')):
                    try:
                        return deep_parse(json.loads(val))
                    except:
                        return data
                return data
            elif isinstance(data, dict):
                return {k: deep_parse(v) for k, v in data.items()}
            elif isinstance(data, list):
                return [deep_parse(i) for i in data]
            return data

        # 使用强力拦截器清洗 AI 返回的结果
        ai_result = deep_parse(ai_result)
        final_polished = ai_result.get("polished_content")

        # 针对 match_analysis 进行智能去壳
        if module_name == "match_analysis" and isinstance(final_polished, dict):
            ai_result["polished_content"] = final_polished

    except Exception as e:
        logger.error(f"AI 润色流程异常: {e}")
        return JSONResponse(status_code=500, content={"code": 500, "message": "ai大模型解析失败", "data": None})

    # 3. 存入数据库
    try:
        save_success = update_report_module_save(
            report_id,
            module_name,
            ai_result.get("polished_content")
        )
    except Exception as e:
        logger.error(f"数据库保存崩溃: {e}")
        save_success = False

    # 4. 根据保存结果返回响应
    if save_success:
        return {"code": 200, "message": "AI 润色成功并已同步至数据库", "data": ai_result}
    else:
        return JSONResponse(
            status_code=200,
            content={"code": 201, "message": "内容已润色，但数据库同步失败", "data": ai_result}
        )
