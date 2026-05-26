# PathMind — AI-Powered Learning Execution System

> "Students already have resources. They lack structure, execution, and consistency."

## Stack
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion
- **Backend**: FastAPI, Python 3.12, async SQLAlchemy, asyncpg
- **Database**: PostgreSQL (local)
- **AI**: Ollama + Qwen2.5 (local inference)
- **Auth**: JWT

## Quick Start

### 1. PostgreSQL Setup
```bash
# Create database
psql -U postgres -c "CREATE DATABASE pathmind;"
psql -U postgres -c "CREATE USER pathmind_user WITH PASSWORD 'pathmind_pass';"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE pathmind TO pathmind_user;"
```

### 2. Ollama Setup
```bash
# Install Ollama from https://ollama.ai
ollama pull qwen2.5
ollama serve  # runs on localhost:11434
```

### 3. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # edit DB credentials
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend Setup
```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev   # runs on localhost:3000
```

## Architecture
```
pathmind/
├── backend/
│   ├── app/
│   │   ├── api/routes/      # FastAPI routers
│   │   ├── core/            # config, security, db
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # business logic
│   │   └── main.py
│   ├── alembic/             # DB migrations
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── app/             # Next.js App Router
    │   ├── components/      # React components
    │   ├── lib/             # utilities, API client
    │   └── types/           # TypeScript types
    └── package.json
```
