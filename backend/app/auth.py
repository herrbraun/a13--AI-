"""
认证模块 - 用户注册、登录、登出
"""
import datetime
import logging
from typing import Optional
from fastapi import APIRouter, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from jose import jwt, JWTError
from passlib.context import CryptContext

from app.config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES
from app.db import create_user, get_user_by_name, get_user_by_id, increment_token_version
from app.password_crypto import decrypt_password, get_public_key_pem

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== 请求模型 ====================
class RegisterRequest(BaseModel):
    username: str
    password: Optional[str] = None
    encrypted_password: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: Optional[str] = None
    encrypted_password: Optional[str] = None

# ==================== 密码处理 ====================
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def resolve_password(data: RegisterRequest | LoginRequest) -> str:
    if data.encrypted_password:
        return decrypt_password(data.encrypted_password)
    if data.password:
        return data.password
    raise ValueError("Missing password")

# ==================== JWT Token ====================

def create_token(user_id: int, token_version: int) -> str:
    """生成 JWT Token"""
    to_encode = {
        "sub": str(user_id),
        "version": token_version
    }
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str) -> Optional[dict]:
    """解析并验证 JWT Token"""
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

def verify_token_with_db(token: str) -> Optional[dict]:
    """
    验证 Token 并检查 token_version 是否匹配
    """
    payload = decode_token(token)
    if not payload:
        return None

    user_id = int(payload.get("sub"))
    token_version = payload.get("version")

    # 查询数据库验证 version
    user = get_user_by_id(user_id)
    if not user or user['token_version'] != token_version:
        return None

    return payload

# ==================== Token 验证依赖 ====================
class UserCredentials:
    """存放当前登录用户信息"""
    def __init__(self, user_id: int):
        self.user_id = user_id

security = HTTPBearer(auto_error=False)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> UserCredentials:
    """
    可复用的 Token 验证依赖
    后续需要登录的接口只需: credentials: UserCredentials = Depends(get_current_user)
    """
    if not credentials or not credentials.credentials:
        # 使用 HTTPException，但 detail 传入符合文档的格式，供全局异常处理器转换
        from fastapi import HTTPException
        raise HTTPException(
            status_code=401,
            detail={"code": 401, "message": "登录已过期或未授权，请重新登录", "data": None}
        )
    token = credentials.credentials
    payload = verify_token_with_db(token)
    if not payload:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=401,
            detail={"code": 401, "message": "登录已过期或未授权，请重新登录", "data": None}
        )
    return UserCredentials(user_id=int(payload["sub"]))

# ==================== 业务逻辑 ====================
def register_user_logic(data: RegisterRequest):
    """注册业务逻辑"""
    try:
        password = resolve_password(data)
        user = get_user_by_name(data.username)
        if user:
            return {"code": 400, "message": "用户名已存在", "data": None}

        hashed = hash_password(password)
        user_id = create_user(data.username, hashed)
        logger.info(f"用户注册成功: {data.username}, user_id: {user_id}")
        return {"code": 200, "message": "注册成功", "data": {"user_id": str(user_id)}}
    except Exception as e:
        logger.error(f"用户注册失败: {e}")
        return {"code": 500, "message": "服务器内部错误", "data": None}

def login_user_logic(data: LoginRequest):
    """登录业务逻辑"""
    try:
        password = resolve_password(data)
        user = get_user_by_name(data.username)
        if not user or not verify_password(password, user['password_hash']):
            return {"code": 401, "message": "用户名或密码错误", "data": None}

        token = create_token(user['id'], user['token_version'])
        logger.info(f"用户登录成功: {data.username}, user_id: {user['id']}")
        return {"code": 200, "message": "登录成功", "data": {"token": token, "user_id": str(user['id'])}}
    except Exception as e:
        logger.error(f"用户登录失败: {e}")
        return {"code": 500, "message": "服务器内部错误", "data": None}

# ==================== 路由 ====================
router = APIRouter()

@router.get("/public-key")
def public_key():
    return {"code": 200, "message": "鎴愬姛", "data": {"public_key": get_public_key_pem()}}

@router.post("/register")
def register(data: RegisterRequest):
    return register_user_logic(data)

@router.post("/login")
def login(data: LoginRequest):
    return login_user_logic(data)

@router.post("/logout")
def logout(credentials: UserCredentials = Depends(get_current_user)):
    increment_token_version(credentials.user_id)
    logger.info(f"用户登出, user_id: {credentials.user_id}, token_version已更新")
    return {"code": 200, "message": "已登出", "data": {}}
