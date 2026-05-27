# PathMind Cloud Setup

## 1. Neon PostgreSQL

1. Create a Neon project.
2. Create a database for PathMind.
3. Copy the connection string.
4. Use the async SQLAlchemy format:

```env
DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@HOST.neon.tech/pathmind?ssl=require
```

Run migrations:

```bash
cd backend
alembic upgrade head
```

## 2. Gemini 2.5 Flash

Create a Gemini API key and add it to Render and local `.env`:

```env
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=gemini-2.5-flash
```

## 3. Render Backend

Use the included `render.yaml`.

Required environment variables:

```env
DATABASE_URL=postgresql+asyncpg://USER:PASSWORD@HOST.neon.tech/pathmind?ssl=require
SECRET_KEY=replace-with-a-long-random-secret
GEMINI_API_KEY=your_api_key
FRONTEND_URL=https://your-vercel-app.vercel.app
CORS_ORIGINS=["https://your-vercel-app.vercel.app"]
```

Optional email variables:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=hello@pathmind.ai
SMTP_USE_TLS=true
```

## 4. Vercel Frontend

Set:

```env
NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com/api/v1
```

Deploy the `frontend` directory.

## 5. Local Development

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

## 6. Key API Areas

- `POST /api/v1/roadmaps/generate`: Gemini roadmap generation
- `POST /api/v1/roadmaps/`: manual roadmap creation
- `PATCH /api/v1/roadmaps/{id}`: edit roadmap metadata
- `POST /api/v1/roadmaps/{id}/phases`: add phase
- `POST /api/v1/roadmaps/phases/{id}/topics`: add topic
- `POST /api/v1/roadmaps/topics/{id}/tasks`: add task
- `GET /api/v1/execution/today`: daily execution plan
- `GET /api/v1/execution/revision`: revision and weak-topic plan
- `POST /api/v1/mentor/chat`: mentor with execution context
- `GET /api/v1/analytics/`: product analytics summary
- `PATCH /api/v1/auth/me`: settings/profile updates
- `POST /api/v1/auth/forgot-password`: password reset email
- `POST /api/v1/auth/verify-email`: email verification
