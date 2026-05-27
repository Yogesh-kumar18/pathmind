from pydantic import BaseModel, EmailStr
from typing import Optional, Any, Dict
from datetime import datetime


class UserCreate(BaseModel):
    email: EmailStr
    username: str
    password: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    avatar_url: Optional[str] = None
    is_email_verified: bool = False
    study_hours_per_day: float = 2.0
    learning_preferences: Optional[Dict[str, Any]] = None
    goals: Optional[str] = None
    xp_points: int
    level: int
    current_streak: int
    longest_streak: int
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    username: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    avatar_url: Optional[str] = None
    study_hours_per_day: Optional[float] = None
    learning_preferences: Optional[Dict[str, Any]] = None
    goals: Optional[str] = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class VerifyEmailRequest(BaseModel):
    token: str


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[int] = None
