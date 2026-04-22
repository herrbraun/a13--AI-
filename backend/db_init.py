import os
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from app.config import DB_CONFIG


def create_database():
    """如果数据库不存在，则创建数据库"""
    conn = psycopg2.connect(
        host=DB_CONFIG["host"],
        port=DB_CONFIG["port"],
        user=DB_CONFIG["user"],
        password=DB_CONFIG["password"],
        database="postgres",
        options="-c client_encoding=utf8"
    )
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cursor = conn.cursor()

    cursor.execute(
        "SELECT 1 FROM pg_catalog.pg_database WHERE datname = %s",
        (DB_CONFIG["database"],)
    )
    exists = cursor.fetchone()

    if not exists:
        print(f"正在创建数据库: {DB_CONFIG['database']} ...")
        cursor.execute(f'CREATE DATABASE "{DB_CONFIG["database"]}"')
    else:
        print(f"数据库 {DB_CONFIG['database']} 已存在。")

    cursor.close()
    conn.close()


def init_basic_tables():
    """初始化基础表结构"""
    conn = psycopg2.connect(**DB_CONFIG, options="-c client_encoding=utf8")
    cursor = conn.cursor()

    sql_statements = [
        # 1. 用户表
        """
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            token_version INT DEFAULT 1,
            has_resume BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """,

        # 2. 学生画像表
        """
        CREATE TABLE IF NOT EXISTS student_profiles (
            id SERIAL PRIMARY KEY,
            title TEXT,
            user_id INT REFERENCES users(id) ON DELETE CASCADE,
            input_type VARCHAR(20) DEFAULT 'MANUAL',

            technical_score INT DEFAULT 0,
            certificate_score INT DEFAULT 0,
            innovation_score INT DEFAULT 0,
            learning_score INT DEFAULT 0,
            stress_score INT DEFAULT 0,
            communication_score INT DEFAULT 0,
            internship_score INT DEFAULT 0,

            completeness_score INT DEFAULT 0,
            competitiveness_score INT DEFAULT 0,
            certificates JSONB DEFAULT '[]',
            competencies JSONB DEFAULT '[]',
            ai_evaluation TEXT DEFAULT '暂无评价，请上传简历或手动评估',

            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """,

        # 3. 匹配报告表
        """
        CREATE TABLE IF NOT EXISTS match_reports (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            profile_id INT NOT NULL REFERENCES student_profiles(id) ON DELETE CASCADE,
            target_category_id INT NOT NULL,
            overall_score INT DEFAULT 0,
            match_analysis JSONB DEFAULT '[]',
            career_path JSONB DEFAULT '[]',
            action_plan JSONB DEFAULT '[]',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """,

        # 4. AI 职业咨询会话表
        """
        CREATE TABLE IF NOT EXISTS agent_sessions (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            title TEXT DEFAULT '新对话',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """,

        # 5. AI 职业咨询消息表
        """
        CREATE TABLE IF NOT EXISTS agent_messages (
            id SERIAL PRIMARY KEY,
            session_id INT NOT NULL REFERENCES agent_sessions(id) ON DELETE CASCADE,
            role VARCHAR(20) NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """
    ]

    try:
        for sql in sql_statements:
            cursor.execute(sql)
        conn.commit()
        print("基础表初始化成功")
    except Exception as e:
        conn.rollback()
        print(f"基础表初始化失败: {e}")
        raise
    finally:
        cursor.close()
        conn.close()


def execute_sql_file(cursor, file_path):
    """执行单个 .sql 文件，自动过滤 psql 元命令"""
    print(f"正在执行 SQL 文件: {file_path}")

    with open(file_path, "r", encoding="utf-8") as f:
        sql_text = f.read()

    lines = sql_text.splitlines()
    filtered_lines = []

    for line in lines:
        stripped = line.strip()
        # 过滤 psql 元命令，例如 \restrict \unrestrict
        if stripped.startswith("\\"):
            continue
        filtered_lines.append(line)

    sql_text = "\n".join(filtered_lines).strip()

    if sql_text:
        cursor.execute(sql_text)


def init_job_tables():
    """初始化岗位相关表"""
    conn = psycopg2.connect(**DB_CONFIG, options="-c client_encoding=utf8")
    cursor = conn.cursor()

    sql_dir = os.path.join(os.path.dirname(__file__), "job_sql")
    sql_files = [
        "job_categories.sql",
        "job_postings.sql",
        "job_relations.sql",
    ]

    try:
        for filename in sql_files:
            file_path = os.path.join(sql_dir, filename)
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"未找到 SQL 文件: {file_path}")
            execute_sql_file(cursor, file_path)

        conn.commit()
        print("岗位相关表初始化成功")
    except Exception as e:
        conn.rollback()
        print(f"岗位相关表初始化失败: {e}")
        raise
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    create_database()
    init_basic_tables()
    init_job_tables()
    print("全部初始化完成")
