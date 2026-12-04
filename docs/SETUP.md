# Soil Sista — Setup Instructions

## Repo
`https://github.com/soilsista242/GrowersPlatform`

## Monorepo Layout
```
packages/
  shared/      # TypeScript types, Zod schemas, Prisma schema (shared)
  backend/     # Express.js API
  frontend/    # Next.js 14 App Router
infrastructure/
  terraform/   # AWS IaC
docs/          # Architecture, API spec, user flows, AI plan, deployment guide
```

## Prerequisites

### Option A: Native (Node.js)
- Node.js >= 20, npm >= 10
- PostgreSQL >= 15 (local dev, or use provided docker-compose)
- AWS CLI + Terraform (for deployment only)

### Option B: Docker (recommended for local dev)
- Docker + Docker Compose

No Node.js installation is required when using Docker.

## Local Development

### Option A: Native

#### 1. Install dependencies
```bash
cd packages/shared && npm install
cd ../backend && npm install
cd ../frontend && npm install
```

#### 2. Database (local Postgres via Docker)
```bash
docker run --name soilsista-db -e POSTGRES_USER=soilsista -e POSTGRES_PASSWORD=soilsista -e POSTGRES_DB=soilsista -p 5432:5432 -d postgres:15
```

#### 3. Environment files

`packages/backend/.env`:
```
PORT=8080
DATABASE_URL="postgresql://soilsista:soilsista@localhost:5432/soilsista?schema=public"
JWT_ACCESS_SECRET=dev-access-secret-change-me
JWT_REFRESH_SECRET=dev-refresh-secret-change-me
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
S3_BUCKET=soilsista-dev-uploads
AWS_REGION=us-east-1
BEDROCK_MODEL_ID=anthropic.claude-3-sonnet-20240229-v1:0
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
```

`packages/frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_MAP_TILES=https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
```

#### 4. Prisma setup
```bash
cd packages/shared
npx prisma generate
cd ../backend
npx prisma migrate dev --name init
```

#### 5. Run dev servers
```bash
# backend (terminal 1)
cd packages/backend && npm run dev

# frontend (terminal 2)
cd packages/frontend && npm run dev
```
Frontend: `http://localhost:3000`
Backend API: `http://localhost:8080/api`

### Option B: Docker Compose

#### 1. Start all services (PostgreSQL + backend + frontend)
```bash
docker compose up --build
```

This builds and starts:
- `db` — PostgreSQL 15 on port 5432
- `backend` — Express API on port 8080
- `frontend` — Next.js on port 3000

Access the app at `http://localhost:3000`.

#### 2. Run Prisma migrations (against the Docker database)
```bash
docker compose exec backend npx prisma migrate deploy
```

#### 3. Seed the database (creates staff account)
```bash
docker compose exec backend npx tsx prisma/seed.ts
```
Staff account: `staff@soilsista.example.com` / `Staff123!`

#### 4. Stop services
```bash
docker compose down
```

#### 5. Rebuild after code changes
```bash
docker compose up --build
```

## Test Accounts
Seed script creates one staff account:
- Staff: `staff@soilsista.example.com` / `Staff123!`

## Scripts (root package.json)
- `npm run dev:backend` / `npm run dev:frontend` — run dev servers (native)
- `npm run build` — build all packages
- `npm run lint` — lint all packages
- `npm run typecheck` — TypeScript check all packages

## Deployment
See `docs/DEPLOYMENT.md` for full AWS + Terraform + GitHub Actions steps.

## AI (Bedrock)
Backend proxies Bedrock. Set `AWS_REGION` and `BEDROCK_MODEL_ID`; ensure the ECS task role has `bedrock:InvokeModel`. If you don't have Bedrock access, AI routes return a graceful "AI unavailable" response without breaking onboarding.
