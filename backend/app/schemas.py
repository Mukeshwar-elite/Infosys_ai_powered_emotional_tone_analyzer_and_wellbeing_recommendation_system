from typing import Optional
from pydantic import BaseModel, Field

try:
    import email_validator
    from pydantic import EmailStr
except (ImportError, ModuleNotFoundError):
    EmailStr = str


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    username: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str


class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str = Field(min_length=8, max_length=128)


class TextRequest(BaseModel):
    text: str = Field(min_length=3, max_length=10000)


class FeedbackRequest(BaseModel):
    recommendation: str
    feedback: str  # "accepted" or "rejected"
    comment: Optional[str] = ""
    analysis_id: Optional[int] = None
    recommendation_id: Optional[int] = None
    journal_id: Optional[int] = None


class UserStatusUpdate(BaseModel):
    is_active: bool


class CreateReportRequest(BaseModel):
    report_type: str = "user_summary"  # 'user_summary' or 'admin_analytics'
    notes: Optional[str] = ""
