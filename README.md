# A13 基于 AI 的大学生职业规划智能体

本项目面向大学生就业规划场景，围绕“岗位画像、学生能力画像、人岗匹配、职业报告、AI 职业咨询”构建一套完整的职业规划智能体系统。系统基于岗位数据集与大语言模型能力，帮助学生理解目标岗位要求、评估自身差距、生成成长路径，并导出可提交、可编辑的职业生涯发展报告。

## 项目亮点

- **岗位要求画像**：从岗位数据中沉淀岗位画像，覆盖专业技能、证书要求、学习能力、沟通能力、实习经历、抗压能力、创新能力等维度。
- **岗位关联图谱**：支持岗位垂直晋升路径与水平转岗路径展示，结合岗位关系数据呈现职业发展方向。
- **学生能力画像**：支持简历上传和手动录入，通过大模型拆解学生经历并生成七维能力评分、完整度评分和竞争力评分。
- **人岗匹配分析**：支持 AI 推荐岗位，也支持用户从岗位探索页手动选择岗位进行匹配分析。
- **职业发展报告**：生成包含匹配度、能力差距、职业路径、行动计划、阶段目标、评估指标的可编辑报告。
- **报告导出**：支持一键导出 PDF，打印版本使用白底样式，并自动隐藏编辑控件。
- **AI 职业咨询**：支持多轮职业咨询，后端会将用户最新能力画像接入系统提示词，让建议与个人画像联动。
- **安全与体验优化**：注册/登录密码前端加密后传输，Token 有效期为 2 小时，前端支持 401 自动退出与 30 分钟无操作自动退出。

## 技术栈

### 前端

- Vue 3
- Vite
- TypeScript
- Pinia
- Vue Router
- Element Plus
- ECharts
- markdown-it

### 后端

- Python 3
- FastAPI
- PostgreSQL
- DeepSeek API
- httpx
- pdfplumber
- python-jose
- passlib
- cryptography

## 目录结构

```text
.
├── backend/
│   ├── app/
│   │   ├── agent.py              # AI 职业咨询与 SSE 流式输出
│   │   ├── auth.py               # 注册、登录、登出、Token 校验
│   │   ├── config.py             # 数据库、JWT、AI Key 配置
│   │   ├── db.py                 # 数据库访问与业务数据读写
│   │   ├── jobs.py               # 岗位、岗位画像、岗位图谱接口
│   │   ├── password_crypto.py    # 密码传输加密/解密
│   │   ├── report.py             # 人岗匹配与职业报告接口
│   │   └── student.py            # 简历解析、手动录入、学生画像接口
│   ├── job_sql/
│   │   ├── job_categories.sql    # 岗位类别数据
│   │   ├── job_postings.sql      # 岗位招聘数据
│   │   └── job_relations.sql     # 岗位晋升与转岗关系
│   ├── db_init.py                # 数据库初始化脚本
│   ├── main.py                   # FastAPI 应用入口
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── agent/            # AI 职业咨询
│   │   │   ├── auth/             # 登录注册
│   │   │   ├── dashboard/        # 总览页
│   │   │   ├── jobs/             # 岗位探索与岗位图谱
│   │   │   ├── match/            # 人岗匹配分析
│   │   │   ├── profile/          # 学生能力画像
│   │   │   ├── report/           # 职业发展报告
│   │   │   └── resume/           # 简历上传
│   │   ├── services/             # API 服务与 mock 服务
│   │   ├── stores/               # Pinia 状态
│   │   ├── router/               # 路由
│   │   ├── styles/               # 全局样式
│   │   └── types/                # 类型定义
│   ├── package.json
│   └── vite.config.ts
│
└── README.md
```

## 核心功能流程

1. 用户注册并登录系统。
2. 通过“简历上传”或“手动录入”创建学生能力画像。
3. 在“岗位探索”中查看岗位画像、招聘信息和岗位发展图谱。
4. 在“人岗匹配”中选择两种分析方式：
   - AI 自动推荐 3 个适配岗位；
   - 用户手动选择任意岗位进行匹配分析。
5. 生成职业发展报告，并进行手动编辑、智能润色、完整性检查。
6. 一键导出 PDF 报告。
7. 在“AI 职业咨询”中基于当前能力画像进行多轮问答。

## 本地运行

### 环境要求

- Node.js 18+
- Python 3.8+
- PostgreSQL 14+
- npm

### 1. 克隆项目

```bash
git clone <your-repository-url>
cd <repository-directory>
```

### 2. 配置后端

进入后端目录：

```bash
cd backend
```

创建并启用虚拟环境：

```bash
python -m venv venv
venv\Scripts\activate
```

安装依赖：

```bash
pip install -r requirements.txt
```

修改配置文件：

```text
backend/app/config.py
```

需要根据本机环境配置：

```python
DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "database": "your_database_name",
    "user": "postgres",
    "password": "your_password"
}

SECRET_KEY = "your-jwt-secret"
DEEPSEEK_API_KEY = "your-deepseek-api-key"
```

初始化数据库：

```bash
python db_init.py
```

启动后端：

```bash
python main.py
```

后端默认运行在：

```text
http://localhost:8080
```

接口文档：

```text
http://localhost:8080/docs
```

### 3. 配置前端

进入前端目录：

```bash
cd frontend
```

安装依赖：

```bash
npm install
```

创建或修改 `.env`：

```env
VITE_API_MODE=real
VITE_API_BASE_URL=http://127.0.0.1:8080
```

如果只想查看前端页面和 mock 数据，可以使用：

```env
VITE_API_MODE=mock
VITE_API_BASE_URL=http://127.0.0.1:8080
```

启动前端：

```bash
npm run dev -- --host 127.0.0.1
```

前端默认运行在：

```text
http://127.0.0.1:5173
```

如果直接使用 `npm run dev` 后访问 `localhost:5173` 出现连接被拒绝，可以优先使用上面的命令。Windows 环境下 `localhost` 可能解析到不同的本机地址，固定使用 `127.0.0.1` 更稳定。

## 主要接口

### 用户认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/auth/public-key` | 获取密码加密公钥 |
| POST | `/auth/register` | 用户注册 |
| POST | `/auth/login` | 用户登录 |
| POST | `/auth/logout` | 用户登出 |

### 学生能力画像

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/profiles/upload-resume` | 上传简历并生成画像 |
| POST | `/profiles/manual-entry` | 手动录入并生成画像 |
| GET | `/profiles/list` | 获取画像历史 |
| GET | `/profiles/{profile_id}` | 获取画像详情 |
| DELETE | `/profiles/{profile_id}` | 删除历史画像 |

### 岗位探索

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/job-categories` | 获取岗位类别列表 |
| GET | `/job-categories/{category_id}/profile` | 获取岗位画像 |
| GET | `/job-categories/{category_id}/graph` | 获取岗位晋升与转岗图谱 |
| GET | `/job-postings?category_id={category_id}` | 获取招聘信息 |

### 人岗匹配与报告

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/profiles/recommend-job/{profile_id}` | AI 推荐适配岗位 |
| POST | `/reports/generate` | 生成职业发展报告 |
| GET | `/reports/history` | 获取历史报告 |
| GET | `/reports/get/{report_id}` | 获取报告详情 |
| PUT | `/reports/edit/{report_id}` | 保存报告编辑内容 |
| POST | `/reports/{report_id}/polish` | AI 润色报告 |

### AI 职业咨询

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/agent/sessions` | 获取咨询会话列表 |
| POST | `/agent/session` | 创建咨询会话 |
| GET | `/agent/sessions/{session_id}/messages` | 获取会话消息 |
| POST | `/agent/chat` | AI 流式回复 |

## 数据库说明

系统初始化时会创建以下核心表：

- `users`：用户信息与 Token 版本号。
- `student_profiles`：学生能力画像。
- `match_reports`：职业发展报告。
- `agent_sessions`：AI 咨询会话。
- `agent_messages`：AI 咨询消息。
- `job_categories`：岗位类别。
- `job_postings`：招聘岗位数据。
- `job_relations`：岗位晋升与转岗关系。

岗位基础数据来自：

```text
backend/job_sql/
```

其中 `job_postings.sql` 包含约 10000 条岗位招聘记录，`job_relations.sql` 用于岗位垂直晋升和水平转岗图谱。

## 比赛要求对应关系

| 任务要求 | 项目实现 |
| --- | --- |
| 构建不少于 10 个岗位画像 | 岗位类别与岗位画像接口支持多岗位展示 |
| 岗位垂直晋升图谱 | `/job-categories/{category_id}/graph` 与前端岗位图谱 |
| 水平转岗路径图谱 | `job_relations.sql` 与岗位图谱水平转岗区 |
| 简历上传或手动录入 | 简历上传页、手动录入页 |
| 学生就业能力画像 | 七维能力雷达图、完整度评分、竞争力评分 |
| 人岗匹配分析 | AI 推荐岗位、手动选择岗位、匹配报告 |
| 职业目标与路径规划 | 报告中的职业路径、阶段计划、成长建议 |
| 行动计划与评估指标 | 报告行动计划、成果指标、周期检查 |
| 编辑优化与导出 | 报告编辑、AI 润色、完整性检查、PDF 导出 |
| AI 智能体能力 | DeepSeek 接入、画像上下文注入、SSE 流式咨询 |

## 前端常用命令

```bash
npm run dev -- --host 127.0.0.1 # 开发环境
npm run build     # 类型检查并构建
npm run preview   # 预览构建产物
npm run test      # 单元测试
```

## 后端常用命令

```bash
python db_init.py # 初始化数据库与岗位数据
python main.py    # 启动 FastAPI 服务
```

也可以使用：

```bash
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

## 注意事项

如果需要真实运行 AI 功能，请在本地配置有效的 DeepSeek API Key。

## 项目状态

当前版本已完成前后端主流程，包括用户认证、画像生成、岗位探索、人岗匹配、职业报告、PDF 导出和 AI 职业咨询。除本地数据库、DeepSeek Key 和前端 `.env` 需要按运行环境配置外，项目可在本地完整启动演示。
