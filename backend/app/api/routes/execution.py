from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.execution_service import execution_service

router = APIRouter(prefix="/execution", tags=["execution"])


@router.get("/today")
async def get_daily_execution_plan(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await execution_service.daily_plan(db, current_user)


@router.get("/revision")
async def get_revision_plan(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await execution_service.revision_plan(db, current_user.id)
