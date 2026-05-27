from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.roadmap import (
    RoadmapGenerateRequest, RoadmapResponse, RoadmapListItem,
    TaskCompleteRequest, RoadmapManualCreate, RoadmapUpdate,
    PhaseCreate, TopicCreate, TaskCreate, ReorderRequest,
    PhaseResponse, TopicResponse, TaskResponse
)
from app.services.roadmap_service import roadmap_service
from app.services.user_service import user_service
from app.models.roadmap import RoadmapPhase, RoadmapTopic, RoadmapTask

router = APIRouter(prefix="/roadmaps", tags=["roadmaps"])


@router.post("/generate", response_model=RoadmapResponse)
async def generate_roadmap(
    request: RoadmapGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    roadmap = await roadmap_service.generate_and_create(db, current_user.id, request)
    return roadmap


@router.post("/", response_model=RoadmapResponse)
async def create_roadmap(
    request: RoadmapManualCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await roadmap_service.create_manual(db, current_user.id, request)


@router.get("/", response_model=List[RoadmapListItem])
async def list_roadmaps(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await roadmap_service.get_user_roadmaps(db, current_user.id)


@router.get("/{roadmap_id}", response_model=RoadmapResponse)
async def get_roadmap(
    roadmap_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    roadmap = await roadmap_service.get_roadmap_detail(db, roadmap_id, current_user.id)
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return roadmap


@router.patch("/{roadmap_id}", response_model=RoadmapResponse)
async def update_roadmap(
    roadmap_id: int,
    request: RoadmapUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    roadmap = await roadmap_service.update_roadmap(db, roadmap_id, current_user.id, request)
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return roadmap


@router.post("/{roadmap_id}/phases", response_model=PhaseResponse)
async def add_phase(
    roadmap_id: int,
    request: PhaseCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    phase = await roadmap_service.add_phase(db, roadmap_id, current_user.id, request)
    if not phase:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    return phase


@router.post("/phases/{phase_id}/topics", response_model=TopicResponse)
async def add_topic(
    phase_id: int,
    request: TopicCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    topic = await roadmap_service.add_topic(db, phase_id, current_user.id, request)
    if not topic:
        raise HTTPException(status_code=404, detail="Phase not found")
    return topic


@router.post("/topics/{topic_id}/tasks", response_model=TaskResponse)
async def add_task(
    topic_id: int,
    request: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    task = await roadmap_service.add_task(db, topic_id, current_user.id, request)
    if not task:
        raise HTTPException(status_code=404, detail="Topic not found")
    return task


@router.post("/{roadmap_id}/phases/reorder")
async def reorder_phases(
    roadmap_id: int,
    request: ReorderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    roadmap = await roadmap_service.get_roadmap_detail(db, roadmap_id, current_user.id)
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    await roadmap_service.reorder(db, RoadmapPhase, RoadmapPhase.roadmap_id == roadmap_id, request.ordered_ids)
    return {"success": True}


@router.post("/phases/{phase_id}/topics/reorder")
async def reorder_topics(phase_id: int, request: ReorderRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    owned = await db.execute(
        select(RoadmapPhase).join(RoadmapPhase.roadmap).where(RoadmapPhase.id == phase_id, RoadmapPhase.roadmap.has(user_id=current_user.id))
    )
    if not owned.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Phase not found")
    await roadmap_service.reorder(db, RoadmapTopic, RoadmapTopic.phase_id == phase_id, request.ordered_ids)
    return {"success": True}


@router.post("/topics/{topic_id}/tasks/reorder")
async def reorder_tasks(topic_id: int, request: ReorderRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    owned = await db.execute(
        select(RoadmapTopic)
        .join(RoadmapPhase)
        .where(RoadmapTopic.id == topic_id, RoadmapPhase.roadmap.has(user_id=current_user.id))
    )
    if not owned.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Topic not found")
    await roadmap_service.reorder(db, RoadmapTask, RoadmapTask.topic_id == topic_id, request.ordered_ids)
    return {"success": True}


@router.post("/tasks/{task_id}/complete")
async def complete_task(
    task_id: int,
    request: TaskCompleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await roadmap_service.complete_task(
        db, task_id, current_user.id,
        request.is_completed, request.confidence_level, request.notes
    )
    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])

    # Award XP
    if result.get("xp_earned", 0) > 0 and request.is_completed:
        await user_service.add_xp(db, current_user, result["xp_earned"])
        await user_service.update_streak(db, current_user)

    return result


@router.get("/today/tasks")
async def get_todays_tasks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    tasks = await roadmap_service.get_todays_tasks(db, current_user.id)
    return {"tasks": tasks}
