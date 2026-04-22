"""
数据库模块 - 数据库连接和用户操作
"""
import logging
import re

import psycopg2
from psycopg2.extras import RealDictCursor
import json

from app.config import DB_CONFIG

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def get_connection():
    try:
        return psycopg2.connect(**DB_CONFIG, options="-c client_encoding=utf8")
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败，请检查数据库服务是否启动")

def create_user(username, password_hash):
    """创建用户"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            cursor.execute(
                "INSERT INTO users (username, password_hash) VALUES (%s, %s) RETURNING id",
                (username, password_hash)
            )
            result = cursor.fetchone()
            user_id = result['id']
            conn.commit()
            return user_id
        except Exception as e:
            conn.rollback()
            logger.error(f"创建用户失败: {e}")
            raise
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")

def create_student_profile(user_id: int, data: dict) -> int:
    """新增一份画像数据 (INSERT)，并返回生成的 profile_id"""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            sql = """
                  INSERT INTO student_profiles (
                      user_id, title, input_type,
                      technical_score, certificate_score, innovation_score,
                      learning_score, stress_score, communication_score, internship_score,
                      completeness_score, competitiveness_score, ai_evaluation, certificates, competencies, created_at
                  ) VALUES (
                      %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,CURRENT_TIMESTAMP
                  ) RETURNING id
                  """
            scores = data["radar_scores"]
            certs_json = json.dumps(data.get('certificates', []), ensure_ascii=False)
            comps_json = json.dumps(data.get('competencies', []), ensure_ascii=False)
            cursor.execute(sql, (
                user_id,
                data.get("title", "未命名画像"),
                data["input_type"],
                scores.get("technical", 0),
                scores.get("certificate", 0),
                scores.get("innovation", 0),
                scores.get("learning", 0),
                scores.get("stress_tolerance", 0),
                scores.get("communication", 0),
                scores.get("internship", 0),
                data.get("score_completeness", 0),
                data.get("score_competitiveness", 0),
                data.get("ai_evaluation", ""),
                certs_json,
                comps_json
            ))
            new_profile_id = cursor.fetchone()[0]
            conn.commit()
            return new_profile_id
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"新增画像失败: {e}")
        raise e

def get_user_by_name(username):
    """根据用户名查询用户"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            cursor.execute("SELECT id, username, password_hash, token_version, has_resume FROM users WHERE username = %s", (username,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")

def get_user_by_id(user_id):
    """根据用户ID查询用户"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            cursor.execute("SELECT id, username, token_version, has_resume FROM users WHERE id = %s", (user_id,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")

def increment_token_version(user_id):
    """用户登出时 token_version +1"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        try:
            cursor.execute("UPDATE users SET token_version = token_version + 1 WHERE id = %s", (user_id,))
            conn.commit()
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")

# ==================== 学生画像模块专属操作 ====================

def get_student_profile_by_id(profile_id: int):
    """根据画像主键 ID 查询详情"""
    try:
        conn = get_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            sql = "SELECT * FROM student_profiles WHERE id = %s"
            cursor.execute(sql, (profile_id,))
            return cursor.fetchone()
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"查询画像详情失败: {e}")
        raise e


def get_profiles_list_by_user(user_id: int, page: int, limit: int):
    """分页获取画像历史列表"""
    try:
        conn = get_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        offset = (page - 1) * limit
        try:
            # 获取列表数据 (包含 title 和 input_type)
            sql = """
                  SELECT id, title, input_type, completeness_score, competitiveness_score, created_at
                  FROM student_profiles
                  WHERE user_id = %s
                  ORDER BY created_at DESC
                  LIMIT %s OFFSET %s
                  """
            cursor.execute(sql, (user_id, limit, offset))
            rows = cursor.fetchall()

            # 获取总数
            cursor.execute("SELECT COUNT(*) FROM student_profiles WHERE user_id = %s", (user_id,))
            total = cursor.fetchone()['count']

            return rows, total
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"获取画像列表失败: {e}")
        raise e

def delete_student_profile(profile_id: int, user_id: int) -> bool:
    """Delete one student profile owned by the current user."""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "DELETE FROM student_profiles WHERE id = %s AND user_id = %s",
                (profile_id, user_id)
            )
            deleted = cursor.rowcount > 0
            conn.commit()
            return deleted
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"鍒犻櫎鐢诲儚澶辫触: {e}")
        raise e


def update_user_has_resume(user_id: int):
    """当用户成功生成画像时，更新用户的 has_resume 状态"""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("UPDATE users SET has_resume = TRUE WHERE id = %s", (user_id,))
            conn.commit()
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"更新 user has_resume 失败: {e}")


def create_match_report(user_id: int, report_data: dict) -> int:
        """保存 AI 生成的完整报告"""
        try:
            conn = get_connection()
            cursor = conn.cursor()
            try:
                sql = """
                      INSERT INTO match_reports
                      (user_id, profile_id, target_category_id, overall_score, match_analysis, career_path, action_plan)
                      VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id \
                      """
                cursor.execute(sql, (
                    user_id,
                    report_data['profile_id'],
                    report_data['target_category_id'],
                    report_data['overall_score'],
                    json.dumps(report_data['match_analysis'], ensure_ascii=False),
                    json.dumps(report_data['career_path'], ensure_ascii=False),
                    json.dumps(report_data['action_plan'], ensure_ascii=False)
                ))
                report_id = cursor.fetchone()[0]
                conn.commit()
                return report_id
            except Exception as e:
                conn.rollback()
                raise e
            finally:
                cursor.close()
                conn.close()
        except Exception as e:
            logger.error(f"创建报告失败: {e}")
            raise e

def get_match_report_by_id(report_id: int):
        """根据 ID 获取报告内容"""
        try:
            conn = get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            try:
                sql = "SELECT * FROM match_reports WHERE id = %s"
                cursor.execute(sql, (report_id,))
                return cursor.fetchone()
            finally:
                cursor.close()
                conn.close()
        except Exception as e:
            logger.error(f"获取报告详情失败: {e}")
            return None


def get_reports_history(user_id: int, page: int, limit: int):
    """获取历史报告列表，返回总数和列表数据"""
    try:
        conn = get_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        offset = (page - 1) * limit
        try:
            # 关联岗位表获取 target_category_name，并构造 report_name
            sql = """
                SELECT 
                    r.id as report_id, 
                    CONCAT(j.category_name, '匹配度报告') as report_name,
                    j.category_name as target_category_name,
                    r.overall_score, 
                    r.created_at
                FROM match_reports r
                JOIN job_categories j ON r.target_category_id = j.id
                WHERE r.user_id = %s
                ORDER BY r.created_at DESC
                LIMIT %s OFFSET %s
            """
            cursor.execute(sql, (user_id, limit, offset))
            items = cursor.fetchall()

            cursor.execute("SELECT COUNT(*) FROM match_reports WHERE user_id = %s", (user_id,))
            total = cursor.fetchone()['count']
            return items, total
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"查询历史报告失败: {e}")
        raise e

def update_report_data(report_id: int, user_id: int, update_data: dict):
    """覆写报告数据"""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        try:
            incoming_analysis = update_data.get('match_analysis', {})
            overall_score = incoming_analysis.get('overall_score', 0)
            dimensions_data = incoming_analysis.get('dimensions', {})

            sql = """
                UPDATE match_reports 
                SET match_analysis = %s, career_path = %s, action_plan = %s,
                    overall_score = %s, target_category_id = %s
                WHERE id = %s AND user_id = %s
            """
            cursor.execute(sql, (
                json.dumps(dimensions_data, ensure_ascii=False),
                json.dumps(update_data['career_path'], ensure_ascii=False),
                json.dumps(update_data['action_plan'], ensure_ascii=False),
                overall_score,
                update_data['target_category_id'],
                report_id,
                user_id
            ))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"更新报告失败: {e}")
        raise e

# app/db.py

def get_polish_context(report_id: int):
    """
    获取润色所需的全部上下文：报告详情、学生画像、岗位要求、路径关系
    """
    try:
        conn = get_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            # 1. 获取当前报告核心数据
            cursor.execute("SELECT * FROM match_reports WHERE id = %s", (report_id,))
            report = cursor.fetchone()
            if not report:
                return None

            # 2. 获取关联的学生画像 (student_data)
            cursor.execute("SELECT * FROM student_profiles WHERE id = %s", (report['profile_id'],))
            student = cursor.fetchone()

            # 3. 获取目标岗位标准 (job_data)
            cursor.execute("SELECT * FROM job_categories WHERE id = %s", (report['target_category_id'],))
            job = cursor.fetchone()

            # 4. 获取行业职业路径 (relations_data)
            cursor.execute("""
                SELECT relation_type, suggestions 
                FROM job_relations 
                WHERE source_id = %s OR target_id = %s
            """, (report['target_category_id'], report['target_category_id']))
            relations = cursor.fetchall()

            return {
                "report": report,
                "student": student,
                "job": job,
                "relations": relations
            }
        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"获取润色上下文失败: {e}")
        raise e


def update_report_module_save(report_id: int, module_name: str, polished_data: any):
    """
    严格按照模块名更新数据库
    module_name: career_path, action_plan, 或 match_analysis 里的四个维度键名
    """
    try:
        conn = get_connection()
        cursor = conn.cursor(cursor_factory=RealDictCursor)

        try:
            # ================= 场景 1：全量整合更新 (match_analysis) =================
            if module_name == "match_analysis" and isinstance(polished_data, dict):
                temp_data = polished_data.copy()
                score = temp_data.pop("overall_score", None)
                final_json_data = temp_data.get("dimensions", temp_data)
                if score is not None:
                    cursor.execute("UPDATE match_reports SET overall_score = %s WHERE id = %s", (int(score), report_id))
                cursor.execute(
                    "UPDATE match_reports SET match_analysis = %s WHERE id = %s",
                    (json.dumps(final_json_data, ensure_ascii=False), report_id)
                )
            # ================= 场景 2：单独更新物理列 overall_score =================
            elif module_name == "overall_score":
                cursor.execute(
                    "UPDATE match_reports SET overall_score = %s WHERE id = %s",
                    (int(polished_data), report_id)
                )

            # ================= 场景 3：更新 career_path / action_plan =================
            elif module_name in ["career_path", "action_plan"]:
                cursor.execute(
                    f"UPDATE match_reports SET {module_name} = %s WHERE id = %s",
                    (json.dumps(polished_data, ensure_ascii=False), report_id)
                )

            # ================= 场景 4：局部更新某一个维度 (如 professional_skills) =================
            else:
                # 1. 只有 SELECT 语句后可以接 fetchone()
                cursor.execute("SELECT match_analysis FROM match_reports WHERE id = %s", (report_id,))
                row = cursor.fetchone()

                # 初始化 full_analysis，处理记录不存在或字段为空的情况
                if row and row.get('match_analysis'):
                    full_analysis = row['match_analysis']
                    if isinstance(full_analysis, str):
                        full_analysis = json.loads(full_analysis)
                else:
                    full_analysis = {}

                # 2. 合并新数据
                if isinstance(polished_data, dict):
                    full_analysis[module_name] = polished_data
                else:
                    # 兼容纯文字更新
                    if module_name in full_analysis and isinstance(full_analysis[module_name], dict):
                        full_analysis[module_name]["analysis"] = polished_data
                    else:
                        full_analysis[module_name] = {"gap": "无", "score": 0, "analysis": polished_data}

                # 3. 执行 UPDATE
                cursor.execute(
                    "UPDATE match_reports SET match_analysis = %s WHERE id = %s",
                    (json.dumps(full_analysis, ensure_ascii=False), report_id)
                )
            conn.commit()
            return True

        finally:
            cursor.close()
            conn.close()
    except Exception as e:
        logger.error(f"DB局部更新失败: {e}")
        return False


# ==================== 新增：岗位相关数据库操作 ====================
def _split_to_list(text):
    """内部辅助函数：处理字符串拆分为列表"""
    if not text or not text.strip():
        return []
    return [item.strip() for item in re.split(r'[,、]', text) if item.strip()]


def get_job_profile_data(category_id: int):
    """从数据库获取并组装岗位画像数据"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            sql = """
                  SELECT id, \
                         category_name, \
                         description, \
                         ai_summary,
                         score_technical, \
                         score_certificate, \
                         score_innovation,
                         score_learning, \
                         score_stress, \
                         score_communication, \
                         score_internship,
                         technical_skills, \
                         certificates, \
                         learning_requirements
                  FROM job_categories \
                  WHERE id = %s \
                  """
            cursor.execute(sql, (category_id,))
            row = cursor.fetchone()
            if not row:
                return None

            radar_scores = {
                "technical": row['score_technical'],
                "certificate": row['score_certificate'],
                "innovation": row['score_innovation'],
                "learning": row['score_learning'],
                "stress_tolerance": row['score_stress'],
                "communication": row['score_communication'],
                "internship": row['score_internship']
            }

            details = {
                "technical_skills": _split_to_list(row.get('technical_skills')),
                "certificates": _split_to_list(row.get('certificates')),
                "learning_requirements": row.get('learning_requirements')
            }

            return {
                "job_id": row['id'],
                "job_name": row['category_name'],
                "description": row['description'],
                "ai_summary": row['ai_summary'],
                "radar_scores": radar_scores,
                "details": details
            }
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")


def get_job_graph_data(category_id: int):
    """从数据库获取并组装岗位路径图谱数据"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        try:
            # 校验该 source id 是否存在
            cursor.execute("SELECT id FROM job_categories WHERE id = %s", (category_id,))
            if not cursor.fetchone():
                return None

            cursor.execute("""
                           SELECT source_id, target_id, relation_type, suggestions
                           FROM job_relations
                           WHERE source_id = %s
                              OR target_id = %s
                           """, (category_id, category_id))
            edges = cursor.fetchall()

            node_ids = {category_id}
            for edge in edges:
                node_ids.add(edge['source_id'])
                node_ids.add(edge['target_id'])

            cursor.execute("SELECT id, category_name FROM job_categories WHERE id IN %s", (tuple(node_ids),))
            nodes_raw = cursor.fetchall()

            nodes = [
                {
                    "id": node['id'],
                    "name": node['category_name'],
                    "type": "center" if node['id'] == category_id else "related"
                }
                for node in nodes_raw
            ]

            formatted_edges = [
                {
                    "source": edge['source_id'],
                    "target": edge['target_id'],
                    "relation_type": edge['relation_type'],
                    "suggestions": edge['suggestions']
                }
                for edge in edges
            ]
            return {"nodes": nodes, "edges": formatted_edges}
        finally:
            cursor.close()
            conn.close()
    except psycopg2.OperationalError as e:
        logger.error(f"数据库连接失败: {e}")
        raise Exception("数据库连接失败")
