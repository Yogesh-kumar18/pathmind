from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from typing import List, Optional, Any, Dict
from datetime import datetime, timezone
from app.models.roadmap import Roadmap, RoadmapPhase, RoadmapTopic, RoadmapTask, RoadmapStatus, TaskType
from app.models.progress import DailyProgress
from app.services.ai_service import ai_service
from app.services.analytics_service import analytics_service
from app.services.execution_service import execution_service
from app.schemas.roadmap import RoadmapGenerateRequest, RoadmapManualCreate, RoadmapUpdate, PhaseCreate, TopicCreate, TaskCreate
import logging

logger = logging.getLogger(__name__)


class RoadmapService:
    async def generate_and_create(
        self,
        db: AsyncSession,
        user_id: int,
        request: RoadmapGenerateRequest,
    ) -> Roadmap:
        # Generate roadmap via AI
        ai_data = await ai_service.generate_roadmap(
            skill=request.skill,
            goal=request.goal,
            duration_weeks=request.duration_weeks,
            daily_hours=request.daily_hours,
            experience_level=request.experience_level,
            preferences=request.preferences,
        )

        # Create roadmap record
        roadmap = Roadmap(
            user_id=user_id,
            title=ai_data.get("title", f"Master {request.skill}"),
            description=ai_data.get("description", ""),
            skill_area=ai_data.get("skill_area", request.skill),
            target_goal=request.goal,
            duration_weeks=request.duration_weeks,
            daily_hours=request.daily_hours,
            is_ai_generated=True,
            raw_ai_output=ai_data,
            execution_strategy=ai_data.get("execution_strategy"),
            portfolio_projects=ai_data.get("portfolio_projects", []),
        )
        db.add(roadmap)
        await db.flush()  # Get the ID

        # Create phases, topics, tasks
        await self._create_phase_tree(db, roadmap.id, ai_data.get("phases", []))

        await analytics_service.track(db, "roadmap_generated", user_id=user_id, entity_type="roadmap", entity_id=roadmap.id)
        await db.commit()
        return await self.get_roadmap_detail(db, roadmap.id, user_id)

    async def create_manual(self, db: AsyncSession, user_id: int, request: RoadmapManualCreate) -> Roadmap:
        roadmap = Roadmap(
            user_id=user_id,
            title=request.title,
            description=request.description,
            skill_area=request.skill_area,
            target_goal=request.target_goal,
            duration_weeks=request.duration_weeks,
            daily_hours=request.daily_hours,
            is_ai_generated=False,
            execution_strategy=request.execution_strategy,
            portfolio_projects=request.portfolio_projects or [],
            raw_ai_output=request.model_dump(),
        )
        db.add(roadmap)
        await db.flush()
        await self._create_phase_tree(db, roadmap.id, [p.model_dump() for p in request.phases])
        await analytics_service.track(db, "roadmap_created", user_id=user_id, entity_type="roadmap", entity_id=roadmap.id)
        await db.commit()
        return await self.get_roadmap_detail(db, roadmap.id, user_id)

    async def get_roadmap_detail(
        self, db: AsyncSession, roadmap_id: int, user_id: int
    ) -> Optional[Roadmap]:
        result = await db.execute(
            select(Roadmap)
            .options(
                selectinload(Roadmap.phases).selectinload(RoadmapPhase.topics).selectinload(RoadmapTopic.tasks)
            )
            .where(Roadmap.id == roadmap_id, Roadmap.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_user_roadmaps(self, db: AsyncSession, user_id: int) -> List[Roadmap]:
        result = await db.execute(
            select(Roadmap)
            .where(Roadmap.user_id == user_id)
            .order_by(Roadmap.created_at.desc())
        )
        return result.scalars().all()

    async def update_roadmap(self, db: AsyncSession, roadmap_id: int, user_id: int, request: RoadmapUpdate) -> Optional[Roadmap]:
        roadmap = await self.get_roadmap_detail(db, roadmap_id, user_id)
        if not roadmap:
            return None
        for key, value in request.model_dump(exclude_unset=True).items():
            setattr(roadmap, key, value)
        await analytics_service.track(db, "roadmap_updated", user_id=user_id, entity_type="roadmap", entity_id=roadmap_id)
        await db.commit()
        return await self.get_roadmap_detail(db, roadmap_id, user_id)

    async def add_phase(self, db: AsyncSession, roadmap_id: int, user_id: int, phase_data: PhaseCreate) -> Optional[RoadmapPhase]:
        roadmap = await self.get_roadmap_detail(db, roadmap_id, user_id)
        if not roadmap:
            return None
        phase = await self._create_phase(db, roadmap_id, phase_data.model_dump(), len(roadmap.phases))
        await db.commit()
        return phase

    async def add_topic(self, db: AsyncSession, phase_id: int, user_id: int, topic_data: TopicCreate) -> Optional[RoadmapTopic]:
        result = await db.execute(
            select(RoadmapPhase)
            .join(Roadmap)
            .where(RoadmapPhase.id == phase_id, Roadmap.user_id == user_id)
        )
        phase = result.scalar_one_or_none()
        if not phase:
            return None
        topic = await self._create_topic(db, phase_id, topic_data.model_dump(), topic_data.order_index)
        await db.commit()
        return topic

    async def add_task(self, db: AsyncSession, topic_id: int, user_id: int, task_data: TaskCreate) -> Optional[RoadmapTask]:
        result = await db.execute(
            select(RoadmapTopic)
            .join(RoadmapPhase)
            .join(Roadmap)
            .where(RoadmapTopic.id == topic_id, Roadmap.user_id == user_id)
        )
        topic = result.scalar_one_or_none()
        if not topic:
            return None
        task = self._task_from_data(topic_id, task_data.model_dump(), task_data.order_index)
        db.add(task)
        await db.commit()
        await db.refresh(task)
        return task

    async def reorder(self, db: AsyncSession, model, parent_filter, ordered_ids: List[int]) -> None:
        result = await db.execute(select(model).where(parent_filter, model.id.in_(ordered_ids)))
        records = {record.id: record for record in result.scalars().all()}
        for index, item_id in enumerate(ordered_ids):
            if item_id in records:
                records[item_id].order_index = index
        await db.commit()

    async def complete_task(
        self,
        db: AsyncSession,
        task_id: int,
        user_id: int,
        is_completed: bool,
        confidence_level: Optional[int] = None,
        notes: Optional[str] = None,
    ) -> Dict[str, Any]:
        # Get task and verify ownership
        result = await db.execute(
            select(RoadmapTask, Roadmap)
            .join(RoadmapTopic)
            .join(RoadmapPhase)
            .join(Roadmap)
            .where(RoadmapTask.id == task_id, Roadmap.user_id == user_id)
        )
        row = result.first()
        if not row:
            return {"error": "Task not found"}
        task, roadmap = row

        task.is_completed = is_completed
        task.completed_at = datetime.now(timezone.utc) if is_completed else None
        if confidence_level:
            task.confidence_level = confidence_level
        if notes:
            task.notes = notes
        if is_completed:
            execution_service.schedule_revision(task, confidence_level)

        await db.commit()

        # Update completion percentages up the chain
        await self._update_completion_percentages(db, task_id)

        xp_earned = 0
        if is_completed:
            xp_earned = self._calculate_xp(task)
            await execution_service.record_task_completion(
                db,
                user_id=user_id,
                roadmap_id=roadmap.id,
                task=task,
                study_minutes=task.estimated_minutes,
                confidence_level=confidence_level,
            )
            await analytics_service.track(db, "task_completed", user_id=user_id, entity_type="task", entity_id=task.id)
            await db.commit()

        return {"success": True, "xp_earned": xp_earned}

    async def _update_completion_percentages(self, db: AsyncSession, task_id: int):
        # Get the full chain
        result = await db.execute(
            select(RoadmapTask, RoadmapTopic, RoadmapPhase, Roadmap)
            .join(RoadmapTopic, RoadmapTask.topic_id == RoadmapTopic.id)
            .join(RoadmapPhase, RoadmapTopic.phase_id == RoadmapPhase.id)
            .join(Roadmap, RoadmapPhase.roadmap_id == Roadmap.id)
            .where(RoadmapTask.id == task_id)
        )
        row = result.first()
        if not row:
            return

        task, topic, phase, roadmap = row

        # Update topic completion
        topic_tasks = await db.execute(
            select(RoadmapTask).where(RoadmapTask.topic_id == topic.id)
        )
        all_topic_tasks = topic_tasks.scalars().all()
        completed = sum(1 for t in all_topic_tasks if t.is_completed)
        topic.completion_percentage = (completed / len(all_topic_tasks) * 100) if all_topic_tasks else 0
        topic.is_completed = completed == len(all_topic_tasks) and len(all_topic_tasks) > 0

        # Update phase completion
        phase_topics = await db.execute(
            select(RoadmapTopic).where(RoadmapTopic.phase_id == phase.id)
        )
        all_phase_topics = phase_topics.scalars().all()
        phase_pct = sum(t.completion_percentage for t in all_phase_topics) / len(all_phase_topics) if all_phase_topics else 0
        phase.completion_percentage = phase_pct
        phase.is_completed = phase_pct >= 100

        # Update roadmap completion
        roadmap_phases = await db.execute(
            select(RoadmapPhase).where(RoadmapPhase.roadmap_id == roadmap.id)
        )
        all_roadmap_phases = roadmap_phases.scalars().all()
        roadmap_pct = sum(p.completion_percentage for p in all_roadmap_phases) / len(all_roadmap_phases) if all_roadmap_phases else 0
        roadmap.completion_percentage = roadmap_pct

        # Unlock next phase if current is completed
        if phase.is_completed:
            next_phase = await db.execute(
                select(RoadmapPhase)
                .where(
                    RoadmapPhase.roadmap_id == roadmap.id,
                    RoadmapPhase.order_index == phase.order_index + 1,
                )
            )
            next_phase_obj = next_phase.scalar_one_or_none()
            if next_phase_obj:
                next_phase_obj.is_locked = False
                roadmap.current_phase_index = next_phase_obj.order_index

        await db.commit()

    def _calculate_xp(self, task: RoadmapTask) -> int:
        base_xp = {
            "lesson": 10,
            "practice": 15,
            "revision": 8,
            "quiz": 20,
            "project": 50,
        }
        return base_xp.get(task.task_type.value if hasattr(task.task_type, 'value') else str(task.task_type), 10)

    async def get_todays_tasks(self, db: AsyncSession, user_id: int) -> List[Dict]:
        """Get suggested tasks for today based on active roadmaps"""
        roadmaps_result = await db.execute(
            select(Roadmap)
            .options(
                selectinload(Roadmap.phases).selectinload(RoadmapPhase.topics).selectinload(RoadmapTopic.tasks)
            )
            .where(Roadmap.user_id == user_id, Roadmap.status == RoadmapStatus.active)
        )
        roadmaps = roadmaps_result.scalars().all()

        todays_tasks = []
        for roadmap in roadmaps:
            # Get current active phase
            active_phase = next(
                (p for p in roadmap.phases if not p.is_completed and not p.is_locked),
                None
            )
            if not active_phase:
                continue

            # Get incomplete tasks from current topics
            for topic in active_phase.topics:
                if topic.is_completed:
                    continue
                for task in topic.tasks:
                    if not task.is_completed:
                        todays_tasks.append({
                            "task_id": task.id,
                            "task_title": task.title,
                            "task_type": task.task_type.value if hasattr(task.task_type, 'value') else str(task.task_type),
                            "topic_title": topic.title,
                            "phase_title": active_phase.title,
                            "roadmap_title": roadmap.title,
                            "roadmap_id": roadmap.id,
                            "estimated_minutes": task.estimated_minutes,
                            "is_completed": task.is_completed,
                        })
                        if len(todays_tasks) >= 10:  # Cap at 10 tasks per day
                            break
                if len(todays_tasks) >= 10:
                    break

        return todays_tasks

    async def _create_phase_tree(self, db: AsyncSession, roadmap_id: int, phases_data: List[dict]) -> None:
        for phase_idx, phase_data in enumerate(phases_data):
            await self._create_phase(db, roadmap_id, phase_data, phase_idx)

    async def _create_phase(self, db: AsyncSession, roadmap_id: int, phase_data: dict, phase_idx: int) -> RoadmapPhase:
        phase = RoadmapPhase(
            roadmap_id=roadmap_id,
            title=phase_data.get("title", f"Phase {phase_idx + 1}"),
            description=phase_data.get("description", ""),
            order_index=phase_data.get("order_index", phase_idx),
            duration_weeks=phase_data.get("duration_weeks", 2),
            milestone=phase_data.get("milestone"),
            dependencies=phase_data.get("dependencies", []),
            is_locked=phase_idx > 0,
        )
        db.add(phase)
        await db.flush()
        for topic_idx, topic_data in enumerate(phase_data.get("topics", [])):
            await self._create_topic(db, phase.id, topic_data, topic_idx)
        return phase

    async def _create_topic(self, db: AsyncSession, phase_id: int, topic_data: dict, topic_idx: int) -> RoadmapTopic:
        topic = RoadmapTopic(
            phase_id=phase_id,
            title=topic_data.get("title", f"Topic {topic_idx + 1}"),
            description=topic_data.get("description", ""),
            order_index=topic_data.get("order_index", topic_idx),
            estimated_hours=topic_data.get("estimated_hours", 2.0),
            confidence_target=topic_data.get("confidence_target", 4),
            resources=topic_data.get("resources", []),
        )
        db.add(topic)
        await db.flush()
        for task_idx, task_data in enumerate(topic_data.get("tasks", [])):
            db.add(self._task_from_data(topic.id, task_data, task_idx))
        return topic

    def _task_from_data(self, topic_id: int, task_data: dict, task_idx: int) -> RoadmapTask:
        task_type = task_data.get("task_type", "lesson")
        valid_types = {item.value for item in TaskType}
        if task_type not in valid_types:
            task_type = "lesson"
        return RoadmapTask(
            topic_id=topic_id,
            title=task_data.get("title", f"Task {task_idx + 1}"),
            description=task_data.get("description", ""),
            task_type=task_type,
            order_index=task_data.get("order_index", task_idx),
            estimated_minutes=task_data.get("estimated_minutes", 30),
            scheduled_day=task_data.get("scheduled_day"),
            revision_due_days=task_data.get("revision_due_days"),
        )


roadmap_service = RoadmapService()
