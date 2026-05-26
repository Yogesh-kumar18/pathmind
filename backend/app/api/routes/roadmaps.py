from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.roadmap import (
    RoadmapGenerateRequest, RoadmapResponse, RoadmapListItem,
    TaskCompleteRequest, RoadmapCreate
)
from app.services.roadmap_service import roadmap_service
from app.services.user_service import user_service

router = APIRouter(prefix="/roadmaps", tags=["roadmaps"])


@router.post("/generate", response_model=RoadmapResponse)
async def generate_roadmap(
    request: RoadmapGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    roadmap = await roadmap_service.generate_and_create(db, current_user.id, request)
    return roadmap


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
