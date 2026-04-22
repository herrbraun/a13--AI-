import uvicorn
from fastapi import FastAPI, HTTPException,Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
from app.auth import router as auth_router
from app.jobs import router as jobs_router
from app.student import router as student_router
from app.report import router as report_router
from app.agent import router as agent_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=" * 50)
    print("正在启动")
    print("=" * 50)
    yield
    print("正在关闭")

app = FastAPI(title="A13 AI职业规划智能体 API", lifespan=lifespan)

# 全局异常处理器 - 将 HTTPException 的 detail 转换为文档要求的 JSON 格式
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    if isinstance(exc.detail, dict) and "code" in exc.detail:
        # auth.py 传来的符合文档格式的 detail
        return JSONResponse(
            status_code=exc.status_code,
            content=exc.detail
        )
    # 其他 HTTPException 使用默认格式
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": exc.status_code, "message": exc.detail, "data": None}
    )
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"code": 422, "message": "参数错误或缺失", "data": None}
    )

@app.exception_handler(404)
async def custom_404_handler(request: Request, exc):
    return JSONResponse(
        status_code=404,
        content={
            "code": 404,
            "message": f"内容不存在",
            "data": None
        }
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/auth", tags=["用户认证模块"])
app.include_router(jobs_router, prefix="", tags=["岗位模块"])
app.include_router(student_router, tags=["学生画像模块"])
app.include_router(report_router, prefix="", tags=["报告模块"])

app.include_router(agent_router, prefix="", tags=["AI职业咨询模块"])

@app.get("/")
async def root():
    return {"status": "running", "docs": "/docs"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)
