"""
AI career consultation endpoints.
"""
import json
import logging
from datetime import datetime
from typing import Any, Optional

import httpx
from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel
from psycopg2.extras import RealDictCursor

from app.auth import UserCredentials, get_current_user
from app.config import DEEPSEEK_API_KEY
from app.db import get_connection

logger = logging.getLogger(__name__)

router = APIRouter()


class ChatRequest(BaseModel):
    session_id: int | str
    message: str


def ensure_agent_tables() -> None:
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS agent_sessions (
                id SERIAL PRIMARY KEY,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                title TEXT DEFAULT '新对话',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS agent_messages (
                id SERIAL PRIMARY KEY,
                session_id INT NOT NULL REFERENCES agent_sessions(id) ON DELETE CASCADE,
                role VARCHAR(20) NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cursor.close()
        conn.close()


def format_time(value: Optional[datetime]) -> str:
    return value.strftime("%Y-%m-%d %H:%M:%S") if value else ""


def create_session(user_id: int, title: str = "新对话") -> int:
    ensure_agent_tables()
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            INSERT INTO agent_sessions (user_id, title)
            VALUES (%s, %s)
            RETURNING id
            """,
            (user_id, title),
        )
        session_id = cursor.fetchone()[0]
        conn.commit()
        return session_id
    finally:
        cursor.close()
        conn.close()


def get_session(session_id: int, user_id: int) -> Optional[dict[str, Any]]:
    ensure_agent_tables()
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cursor.execute(
            """
            SELECT id, user_id, title, created_at, updated_at
            FROM agent_sessions
            WHERE id = %s AND user_id = %s
            """,
            (session_id, user_id),
        )
        return cursor.fetchone()
    finally:
        cursor.close()
        conn.close()


def list_sessions(user_id: int) -> list[dict[str, Any]]:
    ensure_agent_tables()
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cursor.execute(
            """
            SELECT id, title, created_at, updated_at
            FROM agent_sessions
            WHERE user_id = %s
            ORDER BY updated_at DESC, id DESC
            """,
            (user_id,),
        )
        return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def list_messages(session_id: int, user_id: int) -> Optional[list[dict[str, Any]]]:
    if not get_session(session_id, user_id):
        return None

    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cursor.execute(
            """
            SELECT id, session_id, role, content, created_at
            FROM agent_messages
            WHERE session_id = %s
            ORDER BY created_at ASC, id ASC
            """,
            (session_id,),
        )
        return cursor.fetchall()
    finally:
        cursor.close()
        conn.close()


def add_message(session_id: int, role: str, content: str) -> int:
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            INSERT INTO agent_messages (session_id, role, content)
            VALUES (%s, %s, %s)
            RETURNING id
            """,
            (session_id, role, content),
        )
        message_id = cursor.fetchone()[0]
        cursor.execute(
            "UPDATE agent_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = %s",
            (session_id,),
        )
        conn.commit()
        return message_id
    except Exception:
        conn.rollback()
        raise
    finally:
        cursor.close()
        conn.close()


def maybe_update_session_title(session_id: int, user_id: int, message: str) -> None:
    title = message.strip().replace("\n", " ")[:24] or "新对话"
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            """
            UPDATE agent_sessions
            SET title = %s, updated_at = CURRENT_TIMESTAMP
            WHERE id = %s AND user_id = %s AND title = '新对话'
            """,
            (title, session_id, user_id),
        )
        conn.commit()
    finally:
        cursor.close()
        conn.close()


def delete_session_by_id(session_id: int, user_id: int) -> bool:
    ensure_agent_tables()
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "DELETE FROM agent_sessions WHERE id = %s AND user_id = %s",
            (session_id, user_id),
        )
        deleted = cursor.rowcount > 0
        conn.commit()
        return deleted
    finally:
        cursor.close()
        conn.close()


def get_latest_profile_context(user_id: int) -> str:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cursor.execute(
            """
            SELECT title, input_type, technical_score, certificate_score, innovation_score,
                   learning_score, stress_score, communication_score, internship_score,
                   completeness_score, competitiveness_score, certificates, competencies,
                   ai_evaluation, created_at
            FROM student_profiles
            WHERE user_id = %s
            ORDER BY created_at DESC, id DESC
            LIMIT 1
            """,
            (user_id,),
        )
        profile = cursor.fetchone()
        if not profile:
            return ""

        return f"""
用户最新能力画像：
- 画像名称：{profile.get('title') or '未命名画像'}
- 来源：{profile.get('input_type') or '未知'}
- 完整度：{profile.get('completeness_score', 0)}
- 竞争力：{profile.get('competitiveness_score', 0)}
- 七维能力分数：
  技术基础 {profile.get('technical_score', 0)}，证书储备 {profile.get('certificate_score', 0)}，创新能力 {profile.get('innovation_score', 0)}，
  学习速度 {profile.get('learning_score', 0)}，抗压稳定 {profile.get('stress_score', 0)}，沟通协作 {profile.get('communication_score', 0)}，
  实习经历 {profile.get('internship_score', 0)}
- 证书/奖项：{profile.get('certificates') or []}
- 核心能力：{profile.get('competencies') or []}
- AI 画像评语：{profile.get('ai_evaluation') or ''}
""".strip()
    finally:
        cursor.close()
        conn.close()


def build_system_prompt(profile_context: str) -> str:
    return f"""
你是 A13 职业规划智能体中的 AI 职业咨询师，面向大学生和求职者提供中文职业规划建议。

回答要求：
1. 优先结合用户画像做个性化判断；如果画像为空，不要编造经历，直接基于用户问题给出通用但可执行的建议。
2. 语气专业、具体、可操作，避免空泛鼓励。
3. 可以围绕岗位选择、能力短板、简历优化、学习路线、面试准备、职业转岗做分析。
4. 如果用户问题缺少关键信息，先给出合理假设，再列出需要补充的信息。
5. 不要声称自己已经访问外部招聘网站或实时数据。

{profile_context}
""".strip()


def build_chat_messages(user_id: int, session_id: int, current_message: str) -> list[dict[str, str]]:
    profile_context = get_latest_profile_context(user_id)
    messages: list[dict[str, str]] = [{"role": "system", "content": build_system_prompt(profile_context)}]

    history = list_messages(session_id, user_id) or []
    for item in history[-12:]:
        role = "assistant" if item.get("role") == "assistant" else "user"
        messages.append({"role": role, "content": item.get("content", "")})

    messages.append({"role": "user", "content": current_message})
    return messages


async def request_deepseek_reply(messages: list[dict[str, str]]) -> str:
    async with httpx.AsyncClient(timeout=90.0) as client:
        response = await client.post(
            "https://api.deepseek.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
            json={
                "model": "deepseek-chat",
                "messages": messages,
                "temperature": 0.4,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


async def stream_deepseek_reply(messages: list[dict[str, str]]):
    timeout = httpx.Timeout(90.0, read=90.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream(
            "POST",
            "https://api.deepseek.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {DEEPSEEK_API_KEY}"},
            json={
                "model": "deepseek-chat",
                "messages": messages,
                "temperature": 0.4,
                "stream": True,
            },
        ) as response:
            response.raise_for_status()

            async for line in response.aiter_lines():
                line = line.strip()
                if not line or not line.startswith("data:"):
                    continue

                payload = line[5:].strip()
                if payload == "[DONE]":
                    break

                try:
                    data = json.loads(payload)
                    content = data["choices"][0].get("delta", {}).get("content", "")
                except (KeyError, IndexError, json.JSONDecodeError):
                    continue

                if content:
                    yield content


def sse_chunk(content: str) -> str:
    return f"data: {json.dumps({'content': content}, ensure_ascii=False)}\n\n"


@router.post("/agent/session")
async def create_agent_session(user: UserCredentials = Depends(get_current_user)):
    session_id = create_session(user.user_id)
    return {"session_id": session_id}


@router.get("/agent/sessions")
async def get_agent_sessions(user: UserCredentials = Depends(get_current_user)):
    rows = list_sessions(user.user_id)
    return {
        "sessions": [
            {
                "id": row["id"],
                "title": row.get("title") or "新对话",
                "created_at": format_time(row.get("created_at")),
                "updated_at": format_time(row.get("updated_at")),
            }
            for row in rows
        ]
    }


@router.get("/agent/sessions/{session_id}/messages")
async def get_agent_messages(
    session_id: int,
    user: UserCredentials = Depends(get_current_user),
):
    rows = list_messages(session_id, user.user_id)
    if rows is None:
        return JSONResponse(status_code=404, content={"message": "会话不存在"})

    return {
        "messages": [
            {
                "id": row["id"],
                "session_id": row["session_id"],
                "role": row["role"],
                "content": row["content"],
                "created_at": format_time(row.get("created_at")),
            }
            for row in rows
        ]
    }


@router.delete("/agent/sessions/{session_id}")
async def delete_agent_session(
    session_id: int,
    user: UserCredentials = Depends(get_current_user),
):
    if not delete_session_by_id(session_id, user.user_id):
        return JSONResponse(status_code=404, content={"message": "会话不存在"})
    return {"message": "会话已删除"}


@router.post("/agent/chat")
async def chat_with_agent(
    payload: ChatRequest,
    user: UserCredentials = Depends(get_current_user),
):
    message = payload.message.strip()
    if not message:
        return JSONResponse(status_code=400, content={"message": "消息不能为空"})

    session_id = int(payload.session_id)
    if not get_session(session_id, user.user_id):
        return JSONResponse(status_code=404, content={"message": "会话不存在"})

    try:
        messages = build_chat_messages(user.user_id, session_id, message)
        add_message(session_id, "user", message)
        maybe_update_session_title(session_id, user.user_id, message)

        async def event_stream():
            chunks: list[str] = []
            try:
                async for chunk in stream_deepseek_reply(messages):
                    chunks.append(chunk)
                    yield sse_chunk(chunk)

                reply = "".join(chunks)
                if reply:
                    add_message(session_id, "assistant", reply)
                yield "data: [DONE]\n\n"
            except httpx.HTTPError as exc:
                logger.error("DeepSeek stream failed: %s", exc)
                error_message = "AI 服务暂时不可用，请稍后重试"
                if not chunks:
                    add_message(session_id, "assistant", error_message)
                yield sse_chunk(error_message)
                yield "data: [DONE]\n\n"
            except Exception as exc:
                logger.exception("Agent stream failed: %s", exc)
                error_message = "AI 职业咨询生成失败，请稍后重试"
                if not chunks:
                    add_message(session_id, "assistant", error_message)
                yield sse_chunk(error_message)
                yield "data: [DONE]\n\n"

        return StreamingResponse(
            event_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "X-Accel-Buffering": "no",
            },
        )
    except httpx.HTTPError as exc:
        logger.error("DeepSeek request failed: %s", exc)
        return JSONResponse(status_code=502, content={"message": "AI 服务暂时不可用，请稍后重试"})
    except Exception as exc:
        logger.exception("Agent chat failed: %s", exc)
        return JSONResponse(status_code=500, content={"message": "AI 职业咨询生成失败，请稍后重试"})
