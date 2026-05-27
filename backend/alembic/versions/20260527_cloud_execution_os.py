"""cloud execution os schema

Revision ID: 20260527_cloud_execution_os
Revises:
Create Date: 2026-05-27
"""

from alembic import op
import sqlalchemy as sa


revision = "20260527_cloud_execution_os"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("first_name", sa.String(length=120), nullable=True))
    op.add_column("users", sa.Column("last_name", sa.String(length=120), nullable=True))
    op.add_column("users", sa.Column("is_email_verified", sa.Boolean(), nullable=True))
    op.add_column("users", sa.Column("email_verification_token", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("email_verification_sent_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("password_reset_token", sa.String(length=255), nullable=True))
    op.add_column("users", sa.Column("password_reset_sent_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("study_hours_per_day", sa.Float(), nullable=True))
    op.add_column("users", sa.Column("learning_preferences", sa.JSON(), nullable=True))
    op.add_column("users", sa.Column("goals", sa.Text(), nullable=True))
    op.create_index("ix_users_email_verification_token", "users", ["email_verification_token"])
    op.create_index("ix_users_password_reset_token", "users", ["password_reset_token"])

    op.add_column("roadmaps", sa.Column("execution_strategy", sa.Text(), nullable=True))
    op.add_column("roadmaps", sa.Column("portfolio_projects", sa.JSON(), nullable=True))
    op.add_column("roadmap_phases", sa.Column("milestone", sa.Text(), nullable=True))
    op.add_column("roadmap_phases", sa.Column("dependencies", sa.JSON(), nullable=True))
    op.add_column("roadmap_topics", sa.Column("confidence_target", sa.Integer(), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("weak_score", sa.Float(), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("scheduled_day", sa.Integer(), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("revision_due_days", sa.Integer(), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("last_reviewed_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("next_review_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("roadmap_tasks", sa.Column("repeat_interval_days", sa.Integer(), nullable=True))
    op.add_column("daily_progress", sa.Column("skipped_tasks", sa.Integer(), nullable=True))
    op.add_column("daily_progress", sa.Column("weak_topics", sa.JSON(), nullable=True))

    op.create_table(
        "analytics_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("event_type", sa.String(length=100), nullable=False),
        sa.Column("entity_type", sa.String(length=100), nullable=True),
        sa.Column("entity_id", sa.Integer(), nullable=True),
        sa.Column("properties", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_analytics_events_id", "analytics_events", ["id"])
    op.create_index("ix_analytics_events_event_type", "analytics_events", ["event_type"])

    op.execute("UPDATE users SET first_name = full_name WHERE first_name IS NULL AND full_name IS NOT NULL")
    op.execute("UPDATE users SET is_email_verified = false WHERE is_email_verified IS NULL")
    op.execute("UPDATE users SET study_hours_per_day = 2.0 WHERE study_hours_per_day IS NULL")
    op.execute("UPDATE roadmap_topics SET confidence_target = 4 WHERE confidence_target IS NULL")
    op.execute("UPDATE roadmap_tasks SET weak_score = 0 WHERE weak_score IS NULL")
    op.execute("UPDATE roadmap_tasks SET repeat_interval_days = 0 WHERE repeat_interval_days IS NULL")
    op.execute("UPDATE daily_progress SET skipped_tasks = 0 WHERE skipped_tasks IS NULL")


def downgrade() -> None:
    op.drop_index("ix_analytics_events_event_type", table_name="analytics_events")
    op.drop_index("ix_analytics_events_id", table_name="analytics_events")
    op.drop_table("analytics_events")
    op.drop_column("daily_progress", "weak_topics")
    op.drop_column("daily_progress", "skipped_tasks")
    op.drop_column("roadmap_tasks", "repeat_interval_days")
    op.drop_column("roadmap_tasks", "next_review_at")
    op.drop_column("roadmap_tasks", "last_reviewed_at")
    op.drop_column("roadmap_tasks", "revision_due_days")
    op.drop_column("roadmap_tasks", "scheduled_day")
    op.drop_column("roadmap_tasks", "weak_score")
    op.drop_column("roadmap_topics", "confidence_target")
    op.drop_column("roadmap_phases", "dependencies")
    op.drop_column("roadmap_phases", "milestone")
    op.drop_column("roadmaps", "portfolio_projects")
    op.drop_column("roadmaps", "execution_strategy")
    op.drop_index("ix_users_password_reset_token", table_name="users")
    op.drop_index("ix_users_email_verification_token", table_name="users")
    op.drop_column("users", "goals")
    op.drop_column("users", "learning_preferences")
    op.drop_column("users", "study_hours_per_day")
    op.drop_column("users", "password_reset_sent_at")
    op.drop_column("users", "password_reset_token")
    op.drop_column("users", "email_verification_sent_at")
    op.drop_column("users", "email_verification_token")
    op.drop_column("users", "is_email_verified")
    op.drop_column("users", "last_name")
    op.drop_column("users", "first_name")
