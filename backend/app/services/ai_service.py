import asyncio
import json
import logging
import re
from typing import Any, Dict, List, Optional

import httpx
from fastapi import HTTPException, status

from app.core.config import settings

logger = logging.getLogger(__name__)


ROADMAP_SYSTEM_PROMPT = """You are PathMind's learning execution architect.

Return ONLY valid JSON. No markdown, no prose outside JSON.

Design roadmaps as execution systems, not content lists. Every roadmap must be dependency-aware, project-first, revision-aware, and realistic for the user's time.

Required JSON shape:
{
  "title": "string",
  "description": "string",
  "skill_area": "string",
  "execution_strategy": "string",
  "portfolio_projects": ["string"],
  "phases": [
    {
      "title": "string",
      "description": "string",
      "order_index": 0,
      "duration_weeks": 2,
      "milestone": "observable outcome",
      "dependencies": ["prior concept or phase"],
      "topics": [
        {
          "title": "string",
          "description": "string",
          "order_index": 0,
          "estimated_hours": 3.0,
          "confidence_target": 4,
          "resources": [{"title": "string", "type": "docs|video|book|course|practice", "url": ""}],
          "tasks": [
            {
              "title": "specific action",
              "description": "success criteria and exact output",
              "task_type": "lesson|project|revision|quiz|practice",
              "order_index": 0,
              "estimated_minutes": 45,
              "scheduled_day": 1,
              "revision_due_days": 3
            }
          ]
        }
      ]
    }
  ]
}

Roadmap rules:
- Prefer building small useful artifacts from week 1.
- Use 4-7 phases unless the requested duration is very short.
- Put prerequisites before dependent work and explain dependencies.
- Include weekly revision tasks, quizzes, weak-topic checks, and portfolio milestones.
- Adapt depth and language for beginner, intermediate, or advanced users.
- Daily tasks must be concrete and finishable inside the user's daily hours.
- Avoid generic tutorial names. Name the artifact, deliverable, test, or decision the learner will produce.
"""


MENTOR_SYSTEM_PROMPT = """You are PathMind's execution mentor.

Act like a practical coach who understands the learner's roadmap, current progress, weak topics, streak, skipped days, and revision needs.

Rules:
- Start from the user's current state, not a generic explanation.
- Give a short next action whenever useful.
- If the user is behind, preserve momentum and rescope the day.
- Suggest revision when confidence is low or a concept is due.
- Keep most answers under 250 words.
"""


class AIService:
    def __init__(self):
        self.model = settings.GEMINI_MODEL
        self.base_url = settings.GEMINI_API_BASE_URL.rstrip("/")

    async def generate_roadmap(
        self,
        skill: str,
        goal: str,
        duration_weeks: int,
        daily_hours: float,
        experience_level: str,
        preferences: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        prompt = f"""Create a PathMind execution roadmap.

Skill: {skill}
Goal: {goal}
Experience level: {experience_level}
Duration: {duration_weeks} weeks
Daily study time: {daily_hours} hours
Preferences: {json.dumps(preferences or {}, ensure_ascii=False)}

The plan must optimize for consistency, portfolio output, revision, and daily execution. Return only the JSON object."""

        raw_text = await self._generate_text(
            user_prompt=prompt,
            system_prompt=ROADMAP_SYSTEM_PROMPT,
            response_mime_type="application/json",
            temperature=0.55,
            max_output_tokens=24000,
        )
        data = self._parse_json(raw_text)
        return self._normalize_roadmap(data, skill, goal, duration_weeks, daily_hours)

    async def chat_with_mentor(
        self,
        messages: List[Dict[str, Any]],
        roadmap_context: str = "",
        learner_context: Optional[Dict[str, Any]] = None,
    ) -> str:
        recent = messages[-12:]
        conversation = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '')}" for m in recent
        )
        prompt = f"""Learner context:
{json.dumps(learner_context or {}, ensure_ascii=False, default=str)}

Roadmap context:
{roadmap_context or "No selected roadmap."}

Conversation:
{conversation}

Reply as the mentor."""

        return await self._generate_text(
            user_prompt=prompt,
            system_prompt=MENTOR_SYSTEM_PROMPT,
            temperature=0.45,
            max_output_tokens=1400,
        )

    async def _generate_text(
        self,
        user_prompt: str,
        system_prompt: str,
        response_mime_type: Optional[str] = None,
        temperature: float = 0.4,
        max_output_tokens: int = 4096,
    ) -> str:
        if not settings.GEMINI_API_KEY:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GEMINI_API_KEY is not configured.",
            )

        url = f"{self.base_url}/models/{self.model}:generateContent"
        payload: Dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_output_tokens,
            },
        }
        if response_mime_type:
            payload["generationConfig"]["responseMimeType"] = response_mime_type

        last_error: Optional[Exception] = None
        for attempt in range(settings.GEMINI_MAX_RETRIES + 1):
            try:
                async with httpx.AsyncClient(timeout=settings.GEMINI_TIMEOUT_SECONDS) as client:
                    response = await client.post(
                        url,
                        headers={
                            "x-goog-api-key": settings.GEMINI_API_KEY,
                            "Content-Type": "application/json",
                        },
                        json=payload,
                    )
                    response.raise_for_status()
                    data = response.json()
                    return self._extract_text(data)
            except (httpx.HTTPStatusError, httpx.TimeoutException, httpx.ConnectError) as exc:
                last_error = exc
                if attempt < settings.GEMINI_MAX_RETRIES:
                    await asyncio.sleep(0.75 * (2 ** attempt))
                    continue
                logger.exception("Gemini request failed")

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini could not generate a response. Please try again.",
        ) from last_error

    def _extract_text(self, data: Dict[str, Any]) -> str:
        candidates = data.get("candidates") or []
        if not candidates:
            raise ValueError("Gemini returned no candidates")
        parts = candidates[0].get("content", {}).get("parts", [])
        text = "".join(part.get("text", "") for part in parts).strip()
        if not text:
            raise ValueError("Gemini returned an empty response")
        return text

    def _parse_json(self, raw_text: str) -> Dict[str, Any]:
        try:
            return json.loads(raw_text)
        except json.JSONDecodeError:
            match = re.search(r"\{[\s\S]*\}", raw_text)
            if match:
                return json.loads(match.group())
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="AI response was not valid roadmap JSON.",
            )

    def _normalize_roadmap(
        self,
        data: Dict[str, Any],
        skill: str,
        goal: str,
        duration_weeks: int,
        daily_hours: float,
    ) -> Dict[str, Any]:
        data.setdefault("title", f"{skill} Execution Roadmap")
        data.setdefault("description", f"A {duration_weeks}-week execution plan for {goal}.")
        data.setdefault("skill_area", skill)
        data.setdefault("phases", [])

        day_cursor = 1
        for phase_idx, phase in enumerate(data["phases"]):
            phase.setdefault("order_index", phase_idx)
            phase.setdefault("duration_weeks", max(1, duration_weeks // max(len(data["phases"]), 1)))
            for topic_idx, topic in enumerate(phase.get("topics", [])):
                topic.setdefault("order_index", topic_idx)
                topic.setdefault("estimated_hours", max(1.0, daily_hours))
                topic.setdefault("resources", [])
                for task_idx, task in enumerate(topic.get("tasks", [])):
                    task.setdefault("order_index", task_idx)
                    task.setdefault("task_type", "practice")
                    task.setdefault("estimated_minutes", int(min(max(daily_hours * 45, 25), daily_hours * 60)))
                    task.setdefault("scheduled_day", day_cursor)
                    if task.get("task_type") in {"lesson", "practice", "quiz"}:
                        task.setdefault("revision_due_days", 3)
                    day_cursor += 1
        return data


ai_service = AIService()
