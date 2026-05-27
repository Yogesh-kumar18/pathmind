import logging
import smtplib
from email.message import EmailMessage
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    async def send_welcome_email(self, email: str, first_name: Optional[str]) -> None:
        await self._send(
            email,
            "Welcome to PathMind",
            f"Hi {first_name or 'there'}, welcome to PathMind. Your learning execution system is ready.",
        )

    async def send_verification_email(self, email: str, token: str) -> None:
        url = f"{settings.FRONTEND_URL.rstrip('/')}/verify-email?token={token}"
        await self._send(email, "Verify your PathMind email", f"Verify your email here: {url}")

    async def send_password_reset_email(self, email: str, token: str) -> None:
        url = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={token}"
        await self._send(email, "Reset your PathMind password", f"Reset your password here: {url}")

    async def _send(self, to_email: str, subject: str, body: str) -> None:
        if not settings.SMTP_HOST or not settings.SMTP_USERNAME or not settings.SMTP_PASSWORD:
            logger.info("Email skipped because SMTP is not configured: %s", subject)
            return

        message = EmailMessage()
        message["From"] = settings.SMTP_FROM_EMAIL
        message["To"] = to_email
        message["Subject"] = subject
        message.set_content(body)

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as smtp:
            if settings.SMTP_USE_TLS:
                smtp.starttls()
            smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            smtp.send_message(message)


email_service = EmailService()
