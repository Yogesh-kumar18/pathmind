# PathMind

PathMind is an AI-powered learning execution operating system. It helps learners turn long-term goals into daily execution, revision, consistency, and portfolio progress.

## Stack

- Frontend: Next.js on Vercel
- Backend: FastAPI on Render
- Database: Neon PostgreSQL
- AI: Gemini 2.5 Flash API
- Auth: JWT

## Core Product Direction

PathMind is no longer only a roadmap generator. The roadmap is the starting point; the product value is helping users continue, revise, recover from missed days, and execute consistently.

Current backend capabilities include:

- Gemini-powered roadmap generation
- Manual user-created roadmaps
- Editable phases, topics, tasks, milestones, and reorder APIs
- Daily execution plan endpoint
- Weekly revision and weak-topic endpoint
- Streak and XP tracking
- Mentor chat with roadmap, progress, and revision context
- Profile/settings API with first and last name fields
- Forgot password, reset password, welcome email, and email verification hooks
- Product analytics summary endpoint
- Render deployment config and Neon-ready database URL handling

## Backend Environment

Create `backend/.env` from the example values:

```env
DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@HOST.neon.tech/pathmind?ssl=require
SECRET_KEY=replace-with-a-long-random-secret
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
FRONTEND_URL=https://your-vercel-app.vercel.app
CORS_ORIGINS=["http://localhost:3000","https://your-vercel-app.vercel.app"]
```

Optional email settings:

```env
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USERNAME=apikey-or-user
SMTP_PASSWORD=secret
SMTP_FROM_EMAIL=hello@pathmind.ai
SMTP_USE_TLS=true
```

## Local Development

Backend:

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` for local frontend development.

## Deployment

Render:

- Use `render.yaml`.
- Set `DATABASE_URL` to the Neon pooled or direct async PostgreSQL URL.
- Set `GEMINI_API_KEY`, `FRONTEND_URL`, and `CORS_ORIGINS`.
- Build runs `pip install -r requirements.txt && alembic upgrade head`.
- Start runs `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

Vercel:

- Deploy `frontend`.
- Set `NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com/api/v1`.

Neon:

- Create a Neon project and database.
- Copy the PostgreSQL connection string.
- Convert it to the SQLAlchemy async form: `postgresql+asyncpg://...?...ssl=require`.
