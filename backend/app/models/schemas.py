from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class UserSignupRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class UserPublic(BaseModel):
    id: str
    full_name: str
    email: EmailStr


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class ResumeOut(BaseModel):
    id: str
    filename: str
    char_count: int
    preview: str
    created_at: datetime


class AnalysisMatchRequest(BaseModel):
    resume_id: str
    job_title: str = Field(..., min_length=2, max_length=120)
    job_description: str = Field(..., min_length=20, max_length=20000)


class AnalysisOut(BaseModel):
    id: str
    resume_id: str
    resume_filename: str
    job_title: str
    match_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    suggestions: list[str]
    created_at: datetime
