from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime
from app.models.roadmap import RoadmapStatus, TaskType


class RoadmapGenerateRequest(BaseModel):
    skill: str
    goal: str
    duration_weeks: int = 12
    daily_hours: float = 2.0
    experience_level: str = "beginner"  # beginner, intermediate, advanced
    preferences: Optional[Dict[str, Any]] = None


class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    task_type: TaskType = TaskType.practice
    order_index: int = 0
    estimated_minutes: int = 30
    scheduled_day: Optional[int] = None


class TopicCreate(BaseModel):
    title: str
    description: Optional[str] = None
    order_index: int = 0
    estimated_hours: float = 1.0
    confidence_target: int = 4
    resources: Optional[List[Any]] = None
    tasks: List[TaskCreate] = []


class PhaseCreate(BaseModel):
    title: str
    description: Optional[str] = None
    order_index: int = 0
    duration_weeks: int = 1
    milestone: Optional[str] = None
    dependencies: Optional[List[str]] = None
    topics: List[TopicCreate] = []


class RoadmapManualCreate(BaseModel):
    title: str
    description: Optional[str] = None
    skill_area: Optional[str] = None
    target_goal: Optional[str] = None
    duration_weeks: int = 12
    daily_hours: float = 2.0
    execution_strategy: Optional[str] = None
    portfolio_projects: Optional[List[str]] = None
    phases: List[PhaseCreate] = []


class RoadmapUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    skill_area: Optional[str] = None
    target_goal: Optional[str] = None
    duration_weeks: Optional[int] = None
    daily_hours: Optional[float] = None
    execution_strategy: Optional[str] = None
    portfolio_projects: Optional[List[str]] = None
    status: Optional[RoadmapStatus] = None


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
    weak_score: float = 0.0
    notes: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    scheduled_day: Optional[int] = None
    next_review_at: Optional[datetime] = None
    repeat_interval_days: int = 0

    class Config:
        from_attributes = True


class TopicResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    order_index: int
    estimated_hours: float
    confidence_target: int = 4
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
    milestone: Optional[str] = None
    dependencies: Optional[List[str]] = None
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
    execution_strategy: Optional[str] = None
    portfolio_projects: Optional[List[str]] = None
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


class ReorderRequest(BaseModel):
    ordered_ids: List[int]
