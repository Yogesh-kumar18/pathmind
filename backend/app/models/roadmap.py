from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, JSON, Float, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class RoadmapStatus(str, enum.Enum):
    active = "active"
    paused = "paused"
    completed = "completed"
    archived = "archived"


class TaskType(str, enum.Enum):
    lesson = "lesson"
    project = "project"
    revision = "revision"
    quiz = "quiz"
    practice = "practice"


class Roadmap(Base):
    __tablename__ = "roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    skill_area = Column(String(255), nullable=True)
    target_goal = Column(Text, nullable=True)
    duration_weeks = Column(Integer, default=12)
    daily_hours = Column(Float, default=2.0)
    status = Column(Enum(RoadmapStatus), default=RoadmapStatus.active)
    completion_percentage = Column(Float, default=0.0)
    current_phase_index = Column(Integer, default=0)
    is_ai_generated = Column(Boolean, default=True)
    raw_ai_output = Column(JSON, nullable=True)
    execution_strategy = Column(Text, nullable=True)
    portfolio_projects = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    user = relationship("User", back_populates="roadmaps")
    phases = relationship("RoadmapPhase", back_populates="roadmap", cascade="all, delete-orphan", order_by="RoadmapPhase.order_index")
    daily_progress = relationship("DailyProgress", back_populates="roadmap", cascade="all, delete-orphan")


class RoadmapPhase(Base):
    __tablename__ = "roadmap_phases"

    id = Column(Integer, primary_key=True, index=True)
    roadmap_id = Column(Integer, ForeignKey("roadmaps.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    order_index = Column(Integer, nullable=False)
    duration_weeks = Column(Integer, default=2)
    milestone = Column(Text, nullable=True)
    dependencies = Column(JSON, default=list)
    is_locked = Column(Boolean, default=False)
    is_completed = Column(Boolean, default=False)
    completion_percentage = Column(Float, default=0.0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    roadmap = relationship("Roadmap", back_populates="phases")
    topics = relationship("RoadmapTopic", back_populates="phase", cascade="all, delete-orphan", order_by="RoadmapTopic.order_index")


class RoadmapTopic(Base):
    __tablename__ = "roadmap_topics"

    id = Column(Integer, primary_key=True, index=True)
    phase_id = Column(Integer, ForeignKey("roadmap_phases.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    order_index = Column(Integer, nullable=False)
    estimated_hours = Column(Float, default=1.0)
    confidence_target = Column(Integer, default=4)
    is_completed = Column(Boolean, default=False)
    completion_percentage = Column(Float, default=0.0)
    resources = Column(JSON, nullable=True)  # list of {title, url, type}
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    phase = relationship("RoadmapPhase", back_populates="topics")
    tasks = relationship("RoadmapTask", back_populates="topic", cascade="all, delete-orphan", order_by="RoadmapTask.order_index")


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"

    id = Column(Integer, primary_key=True, index=True)
    topic_id = Column(Integer, ForeignKey("roadmap_topics.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    task_type = Column(Enum(TaskType), default=TaskType.lesson)
    order_index = Column(Integer, nullable=False)
    estimated_minutes = Column(Integer, default=30)
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    confidence_level = Column(Integer, nullable=True)  # 1-5
    weak_score = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    scheduled_date = Column(DateTime(timezone=True), nullable=True)
    scheduled_day = Column(Integer, nullable=True)
    revision_due_days = Column(Integer, nullable=True)
    last_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    next_review_at = Column(DateTime(timezone=True), nullable=True)
    repeat_interval_days = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    topic = relationship("RoadmapTopic", back_populates="tasks")
