from datetime import date, timedelta
from typing import Any, Dict, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.progress import AnalyticsEvent, DailyProgress
from app.models.roadmap import Roadmap, RoadmapStatus, RoadmapTask
from app.models.user import User


class AnalyticsService:
    async def track(
        self,
        db: AsyncSession,
        event_type: str,
        user_id: Optional[int] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[int] = None,
        properties: Optional[Dict[str, Any]] = None,
    ) -> None:
        db.add(
            AnalyticsEvent(
                user_id=user_id,
                event_type=event_type,
                entity_type=entity_type,
                entity_id=entity_id,
                properties=properties or {},
            )
        )

    async def product_summary(self, db: AsyncSession) -> Dict[str, Any]:
        today = date.today()
        seven_days_ago = today - timedelta(days=6)

        total_users = await db.scalar(select(func.count(User.id))) or 0
        active_users_7d = await db.scalar(
            select(func.count(func.distinct(DailyProgress.user_id))).where(DailyProgress.date >= seven_days_ago)
        ) or 0
        roadmap_generation_count = await db.scalar(
            select(func.count(AnalyticsEvent.id)).where(AnalyticsEvent.event_type == "roadmap_generated")
        ) or 0
        completed_roadmaps = await db.scalar(
            select(func.count(Roadmap.id)).where(Roadmap.status == RoadmapStatus.completed)
        ) or 0
        completed_tasks = await db.scalar(
            select(func.count(RoadmapTask.id)).where(RoadmapTask.is_completed.is_(True))
        ) or 0
        avg_completion = await db.scalar(select(func.avg(Roadmap.completion_percentage))) or 0.0

        retention = []
        engagement = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            active = await db.scalar(
                select(func.count(func.distinct(DailyProgress.user_id))).where(DailyProgress.date == day)
            ) or 0
            tasks = await db.scalar(
                select(func.sum(DailyProgress.tasks_completed)).where(DailyProgress.date == day)
            ) or 0
            minutes = await db.scalar(
                select(func.sum(DailyProgress.study_minutes)).where(DailyProgress.date == day)
            ) or 0
            retention.append({"date": day.isoformat(), "active_users": active})
            engagement.append({"date": day.isoformat(), "tasks_completed": tasks, "study_minutes": minutes})

        return {
            "total_users": total_users,
            "active_users_7d": active_users_7d,
            "roadmap_generation_count": roadmap_generation_count,
            "completed_roadmaps": completed_roadmaps,
            "completed_tasks": completed_tasks,
            "avg_completion_percentage": float(avg_completion),
            "retention": retention,
            "engagement": engagement,
        }


analytics_service = AnalyticsService()
