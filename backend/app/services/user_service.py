from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, date, timezone, timedelta
import secrets
from typing import Optional
from app.models.user import User
from app.models.progress import DailyProgress, Achievement, UserAchievement
from app.models.roadmap import Roadmap, RoadmapStatus
from app.core.security import get_password_hash, verify_password, create_access_token
from app.schemas.user import UserCreate, UserLogin
from app.services.email_service import email_service
import logging

logger = logging.getLogger(__name__)


class UserService:
    async def create_user(self, db: AsyncSession, user_data: UserCreate) -> Optional[User]:
        # Check existing
        result = await db.execute(
            select(User).where(
                (User.email == user_data.email) | (User.username == user_data.username)
            )
        )
        if result.scalar_one_or_none():
            return None

        user = User(
            email=user_data.email,
            username=user_data.username,
            hashed_password=get_password_hash(user_data.password),
            first_name=user_data.first_name,
            last_name=user_data.last_name,
            email_verification_token=secrets.token_urlsafe(32),
            email_verification_sent_at=datetime.now(timezone.utc),
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        await email_service.send_welcome_email(user.email, user.first_name)
        await email_service.send_verification_email(user.email, user.email_verification_token)
        return user

    async def authenticate(self, db: AsyncSession, email: str, password: str) -> Optional[User]:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user or not verify_password(password, user.hashed_password):
            return None
        return user

    async def update_user(self, db: AsyncSession, user: User, updates) -> User:
        data = updates.model_dump(exclude_unset=True)
        if "username" in data and data["username"] != user.username:
            existing = await db.execute(select(User).where(User.username == data["username"], User.id != user.id))
            if existing.scalar_one_or_none():
                raise ValueError("Username is already taken")
        for key, value in data.items():
            setattr(user, key, value)
        await db.commit()
        await db.refresh(user)
        return user

    async def request_password_reset(self, db: AsyncSession, email: str) -> None:
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user:
            return
        user.password_reset_token = secrets.token_urlsafe(32)
        user.password_reset_sent_at = datetime.now(timezone.utc)
        await db.commit()
        await email_service.send_password_reset_email(user.email, user.password_reset_token)

    async def reset_password(self, db: AsyncSession, token: str, new_password: str) -> bool:
        result = await db.execute(select(User).where(User.password_reset_token == token))
        user = result.scalar_one_or_none()
        if not user or not user.password_reset_sent_at:
            return False
        if datetime.now(timezone.utc) - user.password_reset_sent_at > timedelta(hours=2):
            return False
        user.hashed_password = get_password_hash(new_password)
        user.password_reset_token = None
        user.password_reset_sent_at = None
        await db.commit()
        return True

    async def verify_email(self, db: AsyncSession, token: str) -> bool:
        result = await db.execute(select(User).where(User.email_verification_token == token))
        user = result.scalar_one_or_none()
        if not user:
            return False
        user.is_email_verified = True
        user.email_verification_token = None
        await db.commit()
        return True

    async def update_streak(self, db: AsyncSession, user: User) -> int:
        today = date.today()
        last_activity = user.last_activity_date

        if last_activity:
            last_date = last_activity.date() if hasattr(last_activity, 'date') else last_activity
            days_diff = (today - last_date).days
            if days_diff == 0:
                return user.current_streak  # Already updated today
            elif days_diff == 1:
                user.current_streak += 1
            else:
                user.current_streak = 1  # Streak broken
        else:
            user.current_streak = 1

        user.longest_streak = max(user.longest_streak, user.current_streak)
        user.last_activity_date = datetime.now(timezone.utc)
        await db.commit()
        return user.current_streak

    async def add_xp(self, db: AsyncSession, user: User, xp: int) -> dict:
        user.xp_points += xp
        # Level up: 500 XP per level
        new_level = (user.xp_points // 500) + 1
        leveled_up = new_level > user.level
        user.level = new_level
        await db.commit()
        return {"new_xp": user.xp_points, "level": user.level, "leveled_up": leveled_up}

    async def get_dashboard_data(self, db: AsyncSession, user: User) -> dict:
        today = date.today()

        # Get active roadmaps count
        roadmaps_result = await db.execute(
            select(func.count(Roadmap.id))
            .where(Roadmap.user_id == user.id, Roadmap.status == RoadmapStatus.active)
        )
        active_roadmaps = roadmaps_result.scalar() or 0

        # Get today's progress
        progress_result = await db.execute(
            select(DailyProgress)
            .where(DailyProgress.user_id == user.id, DailyProgress.date == today)
        )
        today_progress = progress_result.scalars().all()

        today_tasks_completed = sum(p.tasks_completed for p in today_progress)
        today_tasks_total = sum(p.tasks_total for p in today_progress)
        today_study_minutes = sum(p.study_minutes for p in today_progress)

        # Weekly data (last 7 days)
        weekly_data = []
        for i in range(6, -1, -1):
            day = today - timedelta(days=i)
            day_result = await db.execute(
                select(DailyProgress)
                .where(DailyProgress.user_id == user.id, DailyProgress.date == day)
            )
            day_progress = day_result.scalars().all()
            weekly_data.append({
                "date": day.isoformat(),
                "day": day.strftime("%a"),
                "tasks_completed": sum(p.tasks_completed for p in day_progress),
                "study_minutes": sum(p.study_minutes for p in day_progress),
                "xp_earned": sum(p.xp_earned for p in day_progress),
            })

        # Recent achievements
        achievements_result = await db.execute(
            select(UserAchievement, Achievement)
            .join(Achievement)
            .where(UserAchievement.user_id == user.id)
            .order_by(UserAchievement.earned_at.desc())
            .limit(3)
        )
        recent_achievements = [
            {
                "title": ach.title,
                "icon": ach.icon,
                "earned_at": ua.earned_at.isoformat(),
            }
            for ua, ach in achievements_result.all()
        ]

        # Get today's task list
        from app.services.roadmap_service import roadmap_service
        todays_tasks = await roadmap_service.get_todays_tasks(db, user.id)

        hour = datetime.now().hour
        if hour < 12:
            greeting = "Good Morning"
        elif hour < 17:
            greeting = "Good Afternoon"
        else:
            greeting = "Good Evening"

        return {
            "user_greeting": f"{greeting}, {user.first_name or user.username}",
            "streak": user.current_streak,
            "xp_points": user.xp_points,
            "level": user.level,
            "active_roadmaps": active_roadmaps,
            "today_tasks_total": today_tasks_total or len(todays_tasks),
            "today_tasks_completed": today_tasks_completed,
            "today_study_minutes": today_study_minutes,
            "todays_tasks": todays_tasks,
            "recent_achievements": recent_achievements,
            "weekly_progress": weekly_data,
        }


user_service = UserService()
