# PathMind — Complete Local Setup Guide

## Prerequisites

| Requirement | Version | Notes |
|------------|---------|-------|
| Python | 3.11+ | Used for FastAPI backend |
| Node.js | 18+ | Used for Next.js frontend |
| PostgreSQL | 14+ | Already installed locally |
| Ollama | Latest | For local AI inference |

---

## Step 1: PostgreSQL Setup

Open a terminal and run:

```bash
# Connect to PostgreSQL as superuser
psql -U postgres

# Inside psql, run these commands:
CREATE DATABASE pathmind;
CREATE USER pathmind_user WITH PASSWORD 'pathmind_pass';
GRANT ALL PRIVILEGES ON DATABASE pathmind TO pathmind_user;
\q
```

Verify connection:
```bash
psql -U pathmind_user -d pathmind -c "SELECT 1;"
# Should print: ?column? = 1
```

---

## Step 2: Ollama + Qwen2.5 Setup

### Install Ollama
```bash
# Linux/macOS
curl -fsSL https://ollama.ai/install.sh | sh

# Windows: Download from https://ollama.ai/download
```

### Pull Qwen2.5 model
```bash
ollama pull qwen2.5
# This downloads ~4GB — takes a few minutes
```

### Start Ollama server
```bash
ollama serve
# Runs on http://localhost:11434
# Keep this terminal open
```

### Test Ollama
```bash
curl http://localhost:11434/api/generate \
  -d '{"model":"qwen2.5","prompt":"Hello","stream":false}'
```

---

## Step 3: Backend Setup

```bash
cd pathmind/backend

# Create virtual environment
python -m venv venv

# Activate (Linux/macOS)
source venv/bin/activate
# Activate (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
```

Edit `.env` if your PostgreSQL credentials differ:
```env
DATABASE_URL=postgresql+asyncpg://pathmind_user:pathmind_pass@localhost:5432/pathmind
SECRET_KEY=your-super-secret-key-change-me-32chars
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5
```

### Initialize Database

The app auto-creates tables on startup. Or run migrations:
```bash
alembic upgrade head
```

### Start Backend
```bash
uvicorn app.main:app --reload --port 8000

# Or use the start script:
./start.sh
```

Backend runs at: http://localhost:8000
API docs at: http://localhost:8000/docs

---

## Step 4: Frontend Setup

Open a new terminal:

```bash
cd pathmind/frontend

# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
```

`.env.local` content:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

### Start Frontend
```bash
npm run dev

# Or use the start script:
./start.sh
```

Frontend runs at: http://localhost:3000

---

## Step 5: Full System Startup (Order Matters)

```
Terminal 1: ollama serve
Terminal 2: cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 8000
Terminal 3: cd frontend && npm run dev
```

Then open: **http://localhost:3000**

---

## Step 6: First Run

1. Go to http://localhost:3000
2. Click "Create one" to register
3. Fill in email, username, password
4. You're redirected to the dashboard
5. Click "New Roadmap" to generate your first AI roadmap
6. Choose a skill (e.g., "Machine Learning")
7. Set your goal and timeline
8. Click "Generate Roadmap" — Qwen2.5 creates your roadmap!
9. Start marking tasks complete to build your streak

---

## Troubleshooting

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
pg_ctl status
# or
sudo systemctl status postgresql

# Start if stopped
sudo systemctl start postgresql
```

### "Ollama connection refused"
```bash
# Start Ollama
ollama serve

# Check model is downloaded
ollama list
# Should show: qwen2.5
```

### "Module not found" errors
```bash
# Ensure venv is activated
which python  # Should point to venv/bin/python
pip install -r requirements.txt
```

### CORS errors in browser
- Ensure backend is running on port 8000
- Ensure `NEXT_PUBLIC_API_URL` in `.env.local` matches
- Check `CORS_ORIGINS` in backend `.env` includes `http://localhost:3000`

### Roadmap generation is slow
- Qwen2.5 on CPU can take 1–3 minutes for roadmap generation
- For faster results: use a GPU machine or try `qwen2.5:1.5b` (smaller model)
- The app shows a loading screen while generating

---

## Project Structure

```
pathmind/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── auth.py       # Login, Register, /me
│   │   │       ├── roadmaps.py   # CRUD + task completion
│   │   │       ├── dashboard.py  # Dashboard data
│   │   │       └── mentor.py     # AI chat
│   │   ├── core/
│   │   │   ├── config.py         # Settings from .env
│   │   │   ├── database.py       # Async SQLAlchemy engine
│   │   │   ├── security.py       # JWT + bcrypt
│   │   │   └── deps.py           # FastAPI dependencies
│   │   ├── models/
│   │   │   ├── user.py           # User ORM model
│   │   │   ├── roadmap.py        # Roadmap/Phase/Topic/Task
│   │   │   └── progress.py       # DailyProgress/Achievement/Chat
│   │   ├── schemas/
│   │   │   ├── user.py           # Pydantic request/response
│   │   │   ├── roadmap.py
│   │   │   └── progress.py
│   │   ├── services/
│   │   │   ├── ai_service.py     # Ollama integration
│   │   │   ├── roadmap_service.py# Business logic
│   │   │   └── user_service.py   # Auth, XP, streak, dashboard
│   │   └── main.py               # FastAPI app entry
│   ├── alembic/                  # DB migrations
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/
    └── src/
        ├── app/
        │   ├── (auth)/           # Login, Register
        │   ├── (app)/            # Protected pages
        │   │   ├── dashboard/    # Main dashboard
        │   │   ├── roadmaps/     # List + detail + new
        │   │   ├── mentor/       # AI chat
        │   │   ├── analytics/    # Charts
        │   │   ├── achievements/ # Gamification
        │   │   └── settings/     # Profile
        │   ├── layout.tsx
        │   └── globals.css
        ├── lib/
        │   ├── api.ts            # Axios client + all endpoints
        │   ├── store.ts          # Zustand auth store
        │   └── utils.ts          # cn(), formatMinutes(), etc.
        └── types/
            └── index.ts          # TypeScript interfaces
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Create account |
| POST | `/api/v1/auth/login` | Get JWT token |
| GET | `/api/v1/auth/me` | Current user |
| POST | `/api/v1/roadmaps/generate` | AI roadmap generation |
| GET | `/api/v1/roadmaps/` | List user roadmaps |
| GET | `/api/v1/roadmaps/{id}` | Roadmap with all phases/tasks |
| POST | `/api/v1/roadmaps/tasks/{id}/complete` | Mark task done |
| GET | `/api/v1/roadmaps/today/tasks` | Today's task list |
| GET | `/api/v1/dashboard/` | Full dashboard data |
| POST | `/api/v1/mentor/chat` | Chat with AI mentor |
| GET | `/api/v1/mentor/chats` | Chat history |

Full interactive docs: http://localhost:8000/docs

---

## Environment Variables Reference

### Backend `.env`
```env
DATABASE_URL=postgresql+asyncpg://USER:PASS@HOST:PORT/DB
SECRET_KEY=min-32-character-random-string
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5
CORS_ORIGINS=["http://localhost:3000"]
DEBUG=true
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```
