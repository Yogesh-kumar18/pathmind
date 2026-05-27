from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime, date


class DailyProgressResponse(BaseModel):
    id: int
    date: date
    tasks_completed: int
    tasks_total: int
    study_minutes: int
    xp_earned: int
    notes: Optional[str] = None
    mood: Optional[int] = None
    skipped_tasks: int = 0
    weak_topics: Optional[List[Any]] = None

    class Config:
        from_attributes = True


class DailyProgressUpdate(BaseModel):
    study_minutes: Optional[int] = None
    notes: Optional[str] = None
    mood: Optional[int] = None


class AchievementResponse(BaseModel):
    id: int
    key: str
    title: str
    description: Optional[str] = None
    icon: Optional[str] = None
    xp_reward: int
    earned_at: datetime

    class Config:
        from_attributes = True


class MentorMessageRequest(BaseModel):
    message: str
    roadmap_id: Optional[int] = None
    chat_id: Optional[int] = None


class MentorMessageResponse(BaseModel):
    chat_id: int
    response: str
    messages: List[Any]


class AnalyticsSummary(BaseModel):
    total_study_minutes: int
    total_xp: int
    completed_tasks: int
    active_roadmaps: int
    current_streak: int
    longest_streak: int
    weekly_data: List[Any]
    consistency_heatmap: List[Any]


class DashboardStats(BaseModel):
    user_greeting: str
    streak: int
    xp_points: int
    level: int
    active_roadmaps: int
    today_tasks_total: int
    today_tasks_completed: int
    today_study_minutes: int
    todays_tasks: List[Any]
    recent_achievements: List[Any]
    weekly_progress: List[Any]


class DailyExecutionPlan(BaseModel):
    date: date
    tasks: List[Any]
    revision_tasks: List[Any]
    estimated_minutes: int
    momentum_message: str


class RevisionPlanResponse(BaseModel):
    due_now: List[Any]
    this_week: List[Any]
    weak_topics: List[Any]


class AnalyticsResponse(BaseModel):
    total_users: int
    active_users_7d: int
    roadmap_generation_count: int
    completed_roadmaps: int
    completed_tasks: int
    avg_completion_percentage: float
    retention: List[Any]
    engagement: List[Any]
