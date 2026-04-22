import re
from typing import Union, Optional, List
from fastapi import APIRouter, Query, Path, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
import psycopg2
from psycopg2.extras import RealDictCursor
# 从 db 中导入配置和分离出来的数据库操作函数
from app.db import DB_CONFIG, get_job_profile_data, get_job_graph_data

router = APIRouter()
# 设置 auto_error=False，防止 FastAPI 找不到 token 时自动抛出它默认的 403 格式
security = HTTPBearer(auto_error=False)


# ==================== 辅助格式化函数 ====================
def success(data: Union[dict, list], message: str) -> dict:
    return {"code": 200, "message": message, "data": data}


def error_response(code: int, message: str, data: dict = None) -> JSONResponse:
    """
    参考 auth.py 返回字典的形式，但包装在 JSONResponse 中。
    这样可以确保 HTTP 状态码（如 404, 422)与 JSON 结构中的 code 严格一致。
    """
    if data is None:
        data = {} if code != 401 else None
    return JSONResponse(
        status_code=code,
        content={"code": code, "message": message, "data": data}
    )


# ==================== 依赖与工具函数 ====================
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """参考 auth.py，对于依赖项的认证失败使用 HTTPException 抛出"""
    if not credentials or not credentials.credentials:
        raise HTTPException(status_code=401, detail="登录已过期或未授权，请重新登录")
    token = credentials.credentials
    return {"username": "user", "token": token}


def get_db_connection():
    return psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)


def split_to_list(text: Optional[str]) -> List[str]:
    if not text or not text.strip():
        return []
    return [item.strip() for item in re.split(r'[,、]', text) if item.strip()]


def normalize_tags(tags) -> List[str]:
    if tags is None:
        return []
    if isinstance(tags, list):
        return tags
    if isinstance(tags, str):
        return split_to_list(tags)
    return []


def parse_int_param(value: Optional[str], default: int) -> int:
    if value is None or value.strip() == "":
        return default
    try:
        return max(1, int(value))
    except ValueError:
        raise ValueError("Invalid integer")


# ==================== 路由接口 ====================
@router.get("/job-categories")
def get_categories(
        credentials: dict = Depends(get_current_user),
        page: Optional[str] = Query(None),
        limit: Optional[str] = Query(None),
        keyword: Optional[str] = None
):
    try:
        page_int = parse_int_param(page, 1)
        limit_int = parse_int_param(limit, 5)
    except ValueError:
        # 此接口保留 422 错误
        return error_response(422, "参数错误")

    offset = (page_int - 1) * limit_int

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            sql_base = "FROM job_categories WHERE 1=1"
            params = []
            if keyword:
                keyword_like = f"%{keyword.strip()}%"
                sql_base += """
                    AND (
                        category_name ILIKE %s
                        OR description ILIKE %s
                        OR ai_summary ILIKE %s
                        OR learning_requirements ILIKE %s
                        OR technical_skills ILIKE %s
                        OR certificates ILIKE %s
                        OR array_to_string(tags, ',') ILIKE %s
                        OR EXISTS (
                            SELECT 1
                            FROM job_postings jp
                            WHERE jp.category_id = job_categories.id
                              AND jp.industry ILIKE %s
                        )
                    )
                """
                params.extend([keyword_like] * 8)

            list_sql = f"SELECT id, category_name, salary_range, tags {sql_base} ORDER BY id LIMIT %s OFFSET %s"
            cur.execute(list_sql, params + [limit_int, offset])
            categories = cur.fetchall()

            count_sql = f"SELECT COUNT(*) as total {sql_base}"
            cur.execute(count_sql, params)
            total = cur.fetchone()['total']

            if not categories:
                return success({"total": total, "page": page_int, "limit": limit_int, "items": []}, "获取岗位列表成功")

            ids = [cat['id'] for cat in categories]
            ids_tuple = tuple(ids)

            cur.execute("""
                        SELECT category_id, COUNT(DISTINCT company_name) AS cnt
                        FROM job_postings
                        WHERE category_id IN %s
                        GROUP BY category_id
                        """, (ids_tuple,))
            count_map = {row['category_id']: row['cnt'] for row in cur.fetchall()}

            cur.execute("""
                        SELECT DISTINCT
                        ON (category_id) category_id, industry
                        FROM (
                            SELECT category_id, industry, COUNT (*) AS cnt
                            FROM job_postings
                            WHERE category_id IN %s AND industry IS NOT NULL
                            GROUP BY category_id, industry
                            ORDER BY category_id, cnt DESC
                            ) t
                        """, (ids_tuple,))
            industry_map = {row['category_id']: row['industry'] for row in cur.fetchall()}

            items = []
            for cat in categories:
                items.append({
                    "category_id": cat['id'],
                    "category_name": cat['category_name'],
                    "salary_range": cat['salary_range'],
                    "industry": industry_map.get(cat['id']),
                    "active_postings_count": count_map.get(cat['id'], 0),
                    "tags": normalize_tags(cat.get('tags'))
                })

    return success({"total": total, "page": page_int, "limit": limit_int, "items": items}, "获取岗位列表成功")


@router.get("/job-categories/{category_id}/profile")
def get_profile(
        category_id: str = Path(...),
        credentials: dict = Depends(get_current_user)
):
    try:
        category_id_int = int(category_id)
    except ValueError:
        return error_response(404, "内容不存在")

    # 核心数据逻辑交由 db.py 处理
    data = get_job_profile_data(category_id_int)

    if not data:
        return error_response(404, "内容不存在")

    return success(data, "获取岗位画像成功")


@router.get("/job-categories/{category_id}/graph")
def get_graph(
        category_id: str = Path(...),
        credentials: dict = Depends(get_current_user)
):
    try:
        category_id_int = int(category_id)
    except ValueError:
        return error_response(404, "内容不存在")

    # 核心数据逻辑交由 db.py 处理
    data = get_job_graph_data(category_id_int)

    if not data:
        return error_response(404, "内容不存在")

    return success(data, "获取职业路径图谱成功")


@router.get("/job-postings")
def get_job_postings(
        category_id: Optional[str] = Query(None),
        page: Optional[str] = Query(None),
        limit: Optional[str] = Query(None),
        credentials: dict = Depends(get_current_user)
):
    if category_id is None or category_id.strip() == "":
        return error_response(404, "内容不存在")

    try:
        category_id_int = int(category_id)
        page_int = parse_int_param(page, 1)
        limit_int = parse_int_param(limit, 20)
    except ValueError:
        return error_response(404, "内容不存在")

    offset = (page_int - 1) * limit_int

    with get_db_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("""
                        SELECT id,
                               job_code,
                               job_title,
                               salary_range,
                               company_name,
                               location,
                               industry,
                               company_size,
                               company_type,
                               job_description,
                               company_description
                        FROM job_postings
                        WHERE category_id = %s
                        ORDER BY id LIMIT %s
                        OFFSET %s
                        """, (category_id_int, limit_int, offset))
            items = cur.fetchall()
            for item in items:
                if item['company_description'] is None:
                    item['company_description'] = ""

            cur.execute("SELECT COUNT(*) as total FROM job_postings WHERE category_id = %s", (category_id_int,))
            total = cur.fetchone()['total']

            if total == 0:
                cur.execute("SELECT id FROM job_categories WHERE id = %s", (category_id_int,))
                if not cur.fetchone():
                    return error_response(404, "内容不存在")

    return success({"total": total, "page": page_int, "limit": limit_int, "items": items}, "获取具体招聘列表成功")
