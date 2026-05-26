import httpx
import json
import re
from typing import Any, Dict
from app.core.config import settings


ROADMAP_SYSTEM_PROMPT = """You are PathMind's AI curriculum architect. You create highly detailed, structured learning roadmaps in JSON format.

ALWAYS respond with ONLY valid JSON. No markdown, no explanation, no preamble.

Generate comprehensive roadmaps with this EXACT structure:
{
  "title": "string",
  "description": "string",
  "skill_area": "string",
  "phases": [
    {
      "title": "string",
      "description": "string",
      "order_index": 0,
      "duration_weeks": 2,
      "topics": [
        {
          "title": "string",
          "description": "string",
          "order_index": 0,
          "estimated_hours": 3.0,
          "tasks": [
            {
              "title": "string",
              "description": "string",
              "task_type": "lesson|project|revision|quiz|practice",
              "order_index": 0,
              "estimated_minutes": 45
            }
          ]
        }
      ]
    }
  ]
}

Rules:
- Create 4-6 phases based on duration
- Each phase has 3-5 topics
- Each topic has 4-8 tasks
- Include projects after each phase
- Include revision checkpoints
- Be specific and practical
- task_type must be one of: lesson, project, revision, quiz, practice
"""


MENTOR_SYSTEM_PROMPT = """You are PathMind's AI mentor — a supportive, knowledgeable learning coach.

Your role:
- Answer questions about the user's learning roadmap
- Explain concepts clearly and concisely
- Motivate and encourage the user
- Suggest study strategies
- Help with planning and scheduling

Tone: Encouraging, expert, concise. Like a senior developer mentoring a junior.
Keep responses under 300 words unless explaining a complex concept.
"""


class AIService:
    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL
        self.model = settings.OLLAMA_MODEL

    async def generate_roadmap(
        self,
        skill: str,
        goal: str,
        duration_weeks: int,
        daily_hours: float,
        experience_level: str,
    ) -> Dict[str, Any]:
        prompt = f"""Create a detailed {duration_weeks}-week learning roadmap for:

Skill: {skill}
Goal: {goal}
Experience Level: {experience_level}
Daily Study Time: {daily_hours} hours/day

Generate a comprehensive, structured roadmap with phases, topics, and daily tasks.
Ensure tasks are specific and actionable.
Include projects and revision checkpoints.

Respond with ONLY the JSON object, no other text."""

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(
                    f"{self.base_url}/api/generate",
                    json={
                        "model": self.model,
                        "prompt": prompt,
                        "system": ROADMAP_SYSTEM_PROMPT,
                        "stream": False,
                        "format": "json",
                    },
                )
                response.raise_for_status()
                data = response.json()
                raw_text = data.get("response", "{}")

                # Try to parse JSON
                try:
                    return json.loads(raw_text)
                except json.JSONDecodeError:
                    # Extract JSON from response if wrapped in markdown
                    json_match = re.search(r'\{[\s\S]*\}', raw_text)
                    if json_match:
                        return json.loads(json_match.group())
                    raise ValueError("Could not parse AI response as JSON")

        except httpx.ConnectError:
            # Return a fallback roadmap if Ollama is not available
            return self._fallback_roadmap(skill, goal, duration_weeks)
        except Exception as e:
            return self._fallback_roadmap(skill, goal, duration_weeks)

    async def chat_with_mentor(
        self,
        messages: list,
        roadmap_context: str = "",
    ) -> str:
        system = MENTOR_SYSTEM_PROMPT
        if roadmap_context:
            system += f"\n\nUser's current roadmap context:\n{roadmap_context}"

        # Format messages for Ollama
        conversation = ""
        for msg in messages:
            role = msg.get("role", "user")
            content = msg.get("content", "")
            if role == "user":
                conversation += f"Human: {content}\n"
            else:
                conversation += f"Assistant: {content}\n"

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/api/generate",
                    json={
                        "model": self.model,
                        "prompt": conversation + "Assistant:",
                        "system": system,
                        "stream": False,
                    },
                )
                response.raise_for_status()
                data = response.json()
                return data.get("response", "I'm here to help! Could you rephrase your question?")
        except httpx.ConnectError:
            return "⚠️ AI mentor is offline. Please ensure Ollama is running with: `ollama serve`"
        except Exception as e:
            return f"I encountered an issue. Please try again."

    def _fallback_roadmap(self, skill: str, goal: str, duration_weeks: int) -> Dict[str, Any]:
        """Fallback roadmap when AI is unavailable"""
        return {
            "title": f"Master {skill}",
            "description": f"A structured {duration_weeks}-week roadmap to achieve: {goal}",
            "skill_area": skill,
            "phases": [
                {
                    "title": "Phase 1: Foundations",
                    "description": f"Build a solid foundation in {skill}",
                    "order_index": 0,
                    "duration_weeks": max(2, duration_weeks // 4),
                    "topics": [
                        {
                            "title": f"Introduction to {skill}",
                            "description": "Core concepts and fundamentals",
                            "order_index": 0,
                            "estimated_hours": 4.0,
                            "tasks": [
                                {"title": f"Understand what {skill} is and why it matters", "description": "Research and read about the fundamentals", "task_type": "lesson", "order_index": 0, "estimated_minutes": 30},
                                {"title": "Set up your development environment", "description": "Install required tools and software", "task_type": "practice", "order_index": 1, "estimated_minutes": 45},
                                {"title": "Complete your first hands-on exercise", "description": "Apply what you've learned", "task_type": "practice", "order_index": 2, "estimated_minutes": 60},
                                {"title": "Revision: Review key concepts", "description": "Consolidate your learning", "task_type": "revision", "order_index": 3, "estimated_minutes": 20},
                            ],
                        },
                        {
                            "title": "Core Concepts Deep Dive",
                            "description": "Explore the essential building blocks",
                            "order_index": 1,
                            "estimated_hours": 5.0,
                            "tasks": [
                                {"title": "Study core concept #1", "description": "Deep dive into the first major concept", "task_type": "lesson", "order_index": 0, "estimated_minutes": 45},
                                {"title": "Practice exercises for concept #1", "description": "Hands-on application", "task_type": "practice", "order_index": 1, "estimated_minutes": 60},
                                {"title": "Study core concept #2", "description": "Deep dive into the second major concept", "task_type": "lesson", "order_index": 2, "estimated_minutes": 45},
                                {"title": "Mini-project: Apply concepts", "description": "Build something small to reinforce learning", "task_type": "project", "order_index": 3, "estimated_minutes": 90},
                            ],
                        },
                    ],
                },
                {
                    "title": "Phase 2: Building Skills",
                    "description": f"Develop practical {skill} skills",
                    "order_index": 1,
                    "duration_weeks": max(3, duration_weeks // 3),
                    "topics": [
                        {
                            "title": "Intermediate Concepts",
                            "description": "Take your skills to the next level",
                            "order_index": 0,
                            "estimated_hours": 6.0,
                            "tasks": [
                                {"title": "Advanced topic introduction", "description": "Learn intermediate-level concepts", "task_type": "lesson", "order_index": 0, "estimated_minutes": 60},
                                {"title": "Hands-on implementation", "description": "Build and experiment", "task_type": "practice", "order_index": 1, "estimated_minutes": 90},
                                {"title": "Problem-solving exercises", "description": "Tackle real challenges", "task_type": "practice", "order_index": 2, "estimated_minutes": 60},
                                {"title": "Revision checkpoint", "description": "Review all learned material so far", "task_type": "revision", "order_index": 3, "estimated_minutes": 30},
                            ],
                        },
                        {
                            "title": "Project Work",
                            "description": "Apply skills in a real project",
                            "order_index": 1,
                            "estimated_hours": 8.0,
                            "tasks": [
                                {"title": "Plan your project", "description": "Design and architect your project", "task_type": "project", "order_index": 0, "estimated_minutes": 45},
                                {"title": "Implement core features", "description": "Build the main functionality", "task_type": "project", "order_index": 1, "estimated_minutes": 120},
                                {"title": "Test and refine", "description": "Polish and improve your work", "task_type": "project", "order_index": 2, "estimated_minutes": 60},
                                {"title": "Document and present", "description": "Write documentation and showcase", "task_type": "project", "order_index": 3, "estimated_minutes": 45},
                            ],
                        },
                    ],
                },
                {
                    "title": "Phase 3: Mastery",
                    "description": f"Achieve mastery and reach your goal: {goal}",
                    "order_index": 2,
                    "duration_weeks": max(2, duration_weeks // 4),
                    "topics": [
                        {
                            "title": "Advanced Topics",
                            "description": "Master advanced concepts",
                            "order_index": 0,
                            "estimated_hours": 7.0,
                            "tasks": [
                                {"title": "Advanced concept study", "description": "Expert-level knowledge", "task_type": "lesson", "order_index": 0, "estimated_minutes": 75},
                                {"title": "Complex problem solving", "description": "Tackle advanced challenges", "task_type": "practice", "order_index": 1, "estimated_minutes": 90},
                                {"title": "Final comprehensive project", "description": "Showcase everything you've learned", "task_type": "project", "order_index": 2, "estimated_minutes": 180},
                                {"title": "Final revision and review", "description": "Consolidate all knowledge", "task_type": "revision", "order_index": 3, "estimated_minutes": 60},
                            ],
                        },
                    ],
                },
            ],
        }


ai_service = AIService()
