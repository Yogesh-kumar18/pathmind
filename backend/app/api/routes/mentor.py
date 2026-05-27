from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from datetime import datetime, timezone
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.progress import MentorChat
from app.models.roadmap import Roadmap
from app.schemas.progress import MentorMessageRequest
from app.services.ai_service import ai_service
from app.services.execution_service import execution_service

router = APIRouter(prefix="/mentor", tags=["mentor"])


@router.post("/chat")
async def chat_with_mentor(
    request: MentorMessageRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get or create chat session
    chat = None
    if request.chat_id:
        result = await db.execute(
            select(MentorChat).where(
                MentorChat.id == request.chat_id,
                MentorChat.user_id == current_user.id,
            )
        )
        chat = result.scalar_one_or_none()

    if not chat:
        chat = MentorChat(
            user_id=current_user.id,
            roadmap_id=request.roadmap_id,
            messages=[],
        )
        db.add(chat)
        await db.flush()

    # Build roadmap context
    roadmap_context = ""
    if request.roadmap_id:
        roadmap_result = await db.execute(
            select(Roadmap).where(
                Roadmap.id == request.roadmap_id,
                Roadmap.user_id == current_user.id,
            )
        )
        roadmap = roadmap_result.scalar_one_or_none()
        if roadmap:
            roadmap_context = (
                f"Roadmap: {roadmap.title}\n"
                f"Goal: {roadmap.target_goal}\n"
                f"Progress: {roadmap.completion_percentage:.1f}%\n"
                f"Execution strategy: {roadmap.execution_strategy or 'Not set'}"
            )

    # Add user message
    messages = list(chat.messages or [])
    messages.append({
        "role": "user",
        "content": request.message,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })

    # Get AI response
    learner_context = {
        "user": {
            "first_name": current_user.first_name,
            "streak": current_user.current_streak,
            "longest_streak": current_user.longest_streak,
            "xp": current_user.xp_points,
            "study_hours_per_day": current_user.study_hours_per_day,
            "goals": current_user.goals,
            "preferences": current_user.learning_preferences,
        },
        "today": await execution_service.daily_plan(db, current_user),
        "revision": await execution_service.revision_plan(db, current_user.id),
    }
    response = await ai_service.chat_with_mentor(messages, roadmap_context, learner_context)

    # Add assistant message
    messages.append({
        "role": "assistant",
        "content": response,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })

    chat.messages = messages
    await db.commit()

    return {
        "chat_id": chat.id,
        "response": response,
        "messages": messages[-10:],  # Return last 10 messages
    }


@router.get("/chats")
async def get_chats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(MentorChat)
        .where(MentorChat.user_id == current_user.id)
        .order_by(MentorChat.updated_at.desc())
        .limit(10)
    )
    chats = result.scalars().all()
    return {"chats": [{"id": c.id, "roadmap_id": c.roadmap_id, "message_count": len(c.messages or [])} for c in chats]}
