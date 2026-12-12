from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from passlib.context import CryptContext
from jose import jwt, JWTError
from datetime import datetime, timedelta
import os
from models.schemas import UserRegister, UserLogin, TokenResponse
from database.connection import get_db

router = APIRouter()
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer = HTTPBearer(auto_error=False)
SECRET_KEY = os.getenv("SECRET_KEY", "plos-secret-key-change-in-production")
ALGORITHM = "HS256"

def create_token(data: dict) -> str:
    return jwt.encode({**data, "exp": datetime.utcnow()+timedelta(hours=1)}, SECRET_KEY, algorithm=ALGORITHM)

@router.post("/register", response_model=TokenResponse)
async def register(payload: UserRegister, db: AsyncSession = Depends(get_db)):
    return TokenResponse(access_token=create_token({"sub":payload.email,"role":payload.role}),user={"name":payload.name,"email":payload.email,"role":payload.role})

@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)):
    return TokenResponse(access_token=create_token({"sub":payload.email,"role":"admin"}),user={"email":payload.email,"role":"admin"})

@router.get("/me")
async def me(credentials: HTTPAuthorizationCredentials = Depends(bearer)):
    if not credentials: raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        return {"email": payload.get("sub"), "role": payload.get("role","operator")}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
