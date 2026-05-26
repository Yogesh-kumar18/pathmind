from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime
from app.models.roadmap import RoadmapStatus, TaskType


class RoadmapGenerateRequest(BaseModel):
    skill: str
    goal: str
    duration_weeks: int = 12
    daily_hours: float = 2.0
    experience_level: str = "beginner"  # beginner, intermediate, advanced


class TaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    task_type: TaskType
    order_index: int
    estimated_minutes: int
    is_completed: bool
    completed_at: Optional[datetime] = None
    confidence_level: Optional[int] = None
    notes: Optional[str] = None
    scheduled_date: Optional[datetime] = None

    class Config:
        from_attributes = True


class TopicResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    order_index: int
    estimated_hours: float
    is_completed: bool
    completion_percentage: float
    resources: Optional[List[Any]] = None
    tasks: List[TaskResponse] = []

    class Config:
        from_attributes = True


class PhaseResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    order_index: int
    duration_weeks: int
    is_locked: bool
    is_completed: bool
    completion_percentage: float
    topics: List[TopicResponse] = []

    class Config:
        from_attributes = True


class RoadmapResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    skill_area: Optional[str] = None
    target_goal: Optional[str] = None
    duration_weeks: int
    daily_hours: float
    status: RoadmapStatus
    completion_percentage: float
    current_phase_index: int
    is_ai_generated: bool
    created_at: datetime
    phases: List[PhaseResponse] = []

    class Config:
        from_attributes = True


class RoadmapListItem(BaseModel):
    id: int
    title: str
    skill_area: Optional[str] = None
    status: RoadmapStatus
    completion_percentage: float
    duration_weeks: int
    created_at: datetime

    class Config:
        from_attributes = True


class TaskCompleteRequest(BaseModel):
    is_completed: bool
    confidence_level: Optional[int] = None
    notes: Optional[str] = None
    study_minutes: Optional[int] = None


class RoadmapCreate(BaseModel):
    title: str
    description: Optional[str] = None
    skill_area: Optional[str] = None
    target_goal: Optional[str] = None
    duration_weeks: int = 12
    daily_hours: float = 2.0
