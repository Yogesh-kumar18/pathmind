from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.progress import DailyProgress
from app.models.roadmap import Roadmap, RoadmapPhase, RoadmapStatus, RoadmapTask, RoadmapTopic
from app.models.user import User


class ExecutionService:
    async def daily_plan(self, db: AsyncSession, user: User) -> Dict[str, Any]:
        tasks = await self._next_execution_tasks(db, user)
        revision_tasks = await self._revision_tasks(db, user.id, days=0)
        daily_minutes = int((user.study_hours_per_day or 2.0) * 60)
        selected = self._fit_minutes(tasks, daily_minutes)
        selected_revision = self._fit_minutes(revision_tasks, max(20, daily_minutes // 4))
        estimated = sum(t["estimated_minutes"] for t in selected + selected_revision)

        return {
            "date": date.today(),
            "tasks": selected,
            "revision_tasks": selected_revision,
            "estimated_minutes": estimated,
            "momentum_message": self._momentum_message(user, selected, selected_revision),
        }

    async def revision_plan(self, db: AsyncSession, user_id: int) -> Dict[str, Any]:
        due_now = await self._revision_tasks(db, user_id, days=0)
        this_week = await self._revision_tasks(db, user_id, days=7)
        weak_topics = [
            task for task in this_week
            if task.get("weak_score", 0) >= 2 or (task.get("confidence_level") is not None and task["confidence_level"] <= 2)
        ]
        return {"due_now": due_now, "this_week": this_week, "weak_topics": weak_topics}

    async def record_task_completion(
        self,
        db: AsyncSession,
        user_id: int,
        roadmap_id: int,
        task: RoadmapTask,
        study_minutes: int,
        confidence_level: int | None,
    ) -> None:
        today = date.today()
        result = await db.execute(
            select(DailyProgress).where(
                DailyProgress.user_id == user_id,
                DailyProgress.roadmap_id == roadmap_id,
                DailyProgress.date == today,
            )
        )
        progress = result.scalar_one_or_none()
        if not progress:
            progress = DailyProgress(
                user_id=user_id,
                roadmap_id=roadmap_id,
                date=today,
                tasks_total=0,
                completed_task_ids=[],
                weak_topics=[],
            )
            db.add(progress)

        completed_ids = list(progress.completed_task_ids or [])
        if task.id not in completed_ids:
            completed_ids.append(task.id)
            progress.tasks_completed += 1
        progress.completed_task_ids = completed_ids
        progress.study_minutes += study_minutes or task.estimated_minutes
        progress.xp_earned += self._task_xp(task)

        if confidence_level and confidence_level <= 2:
            weak_topics = list(progress.weak_topics or [])
            weak_topics.append({"task_id": task.id, "title": task.title, "confidence": confidence_level})
            progress.weak_topics = weak_topics[-20:]

    def schedule_revision(self, task: RoadmapTask, confidence_level: int | None) -> None:
        now = datetime.now(timezone.utc)
        task.last_reviewed_at = now
        if confidence_level is None:
            interval = max(task.revision_due_days or 3, 3)
        elif confidence_level <= 2:
            interval = 1
            task.weak_score = (task.weak_score or 0) + 1
        elif confidence_level == 3:
            interval = max(task.repeat_interval_days or 2, 3)
            task.weak_score = max((task.weak_score or 0) - 0.25, 0)
        else:
            interval = max((task.repeat_interval_days or 3) * 2, task.revision_due_days or 5)
            task.weak_score = max((task.weak_score or 0) - 0.5, 0)
        task.repeat_interval_days = min(interval, 45)
        task.next_review_at = now + timedelta(days=task.repeat_interval_days)

    async def _next_execution_tasks(self, db: AsyncSession, user: User) -> List[Dict[str, Any]]:
        result = await db.execute(
            select(Roadmap)
            .options(selectinload(Roadmap.phases).selectinload(RoadmapPhase.topics).selectinload(RoadmapTopic.tasks))
            .where(Roadmap.user_id == user.id, Roadmap.status == RoadmapStatus.active)
        )
        roadmaps = result.scalars().all()
        tasks: List[Dict[str, Any]] = []
        for roadmap in roadmaps:
            for phase in roadmap.phases:
                if phase.is_locked or phase.is_completed:
                    continue
                for topic in phase.topics:
                    for task in topic.tasks:
                        if not task.is_completed:
                            tasks.append(self._serialize_task(task, topic, phase, roadmap))
                    if tasks:
                        break
                if tasks:
                    break
        return tasks

    async def _revision_tasks(self, db: AsyncSession, user_id: int, days: int) -> List[Dict[str, Any]]:
        due_by = datetime.now(timezone.utc) + timedelta(days=days)
        result = await db.execute(
            select(RoadmapTask, RoadmapTopic, RoadmapPhase, Roadmap)
            .join(RoadmapTopic, RoadmapTask.topic_id == RoadmapTopic.id)
            .join(RoadmapPhase, RoadmapTopic.phase_id == RoadmapPhase.id)
            .join(Roadmap, RoadmapPhase.roadmap_id == Roadmap.id)
            .where(
                Roadmap.user_id == user_id,
                RoadmapTask.is_completed.is_(True),
                RoadmapTask.next_review_at.is_not(None),
                RoadmapTask.next_review_at <= due_by,
            )
            .order_by(RoadmapTask.next_review_at.asc())
            .limit(25)
        )
        return [self._serialize_task(task, topic, phase, roadmap) for task, topic, phase, roadmap in result.all()]

    def _serialize_task(self, task: RoadmapTask, topic: RoadmapTopic, phase: RoadmapPhase, roadmap: Roadmap) -> Dict[str, Any]:
        return {
            "task_id": task.id,
            "task_title": task.title,
            "task_type": task.task_type.value if hasattr(task.task_type, "value") else str(task.task_type),
            "topic_title": topic.title,
            "phase_title": phase.title,
            "roadmap_title": roadmap.title,
            "roadmap_id": roadmap.id,
            "estimated_minutes": task.estimated_minutes,
            "is_completed": task.is_completed,
            "confidence_level": task.confidence_level,
            "weak_score": task.weak_score or 0,
            "next_review_at": task.next_review_at,
        }

    def _fit_minutes(self, tasks: List[Dict[str, Any]], minutes: int) -> List[Dict[str, Any]]:
        picked: List[Dict[str, Any]] = []
        used = 0
        for task in tasks:
            if picked and used + task["estimated_minutes"] > minutes:
                break
            picked.append(task)
            used += task["estimated_minutes"]
        return picked

    def _task_xp(self, task: RoadmapTask) -> int:
        task_type = task.task_type.value if hasattr(task.task_type, "value") else str(task.task_type)
        return {"lesson": 10, "practice": 15, "revision": 8, "quiz": 20, "project": 50}.get(task_type, 10)

    def _momentum_message(self, user: User, tasks: List[Dict[str, Any]], revision_tasks: List[Dict[str, Any]]) -> str:
        if not tasks and not revision_tasks:
            return "No tasks are due. Pick a tiny review session to keep the streak warm."
        if user.current_streak >= 7:
            return "Protect the streak: finish the first task, then decide whether to continue."
        if revision_tasks:
            return "Start with revision, then move into one forward-progress task."
        return "One focused task is enough to keep momentum today."


execution_service = ExecutionService()
