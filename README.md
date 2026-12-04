# Soil Sista — GrowersPlatform

Farm onboarding, mapping, and pilot-feedback platform for Soil Sista. Phase 1 targets 25 farms across The Bahamas and the Caribbean, capturing essential farm information, satellite-mapped land boundaries and use, problem evidence, an auto-generated Farm Overview and Farm Needs Summary, and farmer feedback — with an authorized staff view for follow-up tracking and data export.

**GitHub:** https://github.com/soilsista242/GrowersPlatform

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | Express.js, TypeScript |
| ORM / DB | Prisma (PostgreSQL) |
| File storage | Amazon S3 (photos, soil-test PDFs) |
| Auth | JWT access + refresh tokens (HttpOnly cookies) |
| AI | AWS Bedrock (Claude) via backend proxy |
| Maps | Leaflet + Esri World Imagery satellite basemap |
| Deployment | AWS ECS Fargate, RDS, S3, CloudFront |
| IaC | Terraform |
| CI/CD | GitHub Actions |

## Repository Layout

```
packages/
  shared/      # TypeScript types, Zod schemas, Prisma schema (shared)
  backend/     # Express.js API (layered: routes → controllers → services)
  frontend/    # Next.js 14 App Router (boilerplate — UI designs pending)
infrastructure/
  terraform/   # AWS IaC (VPC, RDS, S3, ECS, security groups)
docs/          # Architecture, API spec, user flows, AI plan, deployment guide
.github/
  workflows/   # CI/CD pipeline
```

## Documentation

| Document | Path | Description |
|----------|------|-------------|
| Architecture | `docs/ARCHITECTURE.md` | Service boundaries, layered backend, data model, security, AI guardrails |
| API Specification | `docs/API_SPEC.md` | JSON request/response spec for all endpoints |
| User Flows | `docs/USER_FLOWS.md` | Farmer onboarding, mapping, feedback, staff dashboard |
| User Flows & Postman Tests | `docs/USER_FLOWS_POSTMAN.md` | End-to-end user flows, Postman test cases, request/response payloads for all actors |
| AI Integration | `docs/AI_INTEGRATION.md` | Bedrock Claude use cases and human-in-the-loop design |
| Deployment | `docs/DEPLOYMENT.md` | AWS setup: VPC, RDS, S3, ECS, CloudFront, custom domain setup |
| AWS IAM Setup | `docs/AWS_IAM_SETUP.md` | Step-by-step IAM user creation, access keys, GitHub Secrets setup (for beginners) |
| Setup | `docs/SETUP.md` | Local development, Docker, environment variables, test accounts |

## Quick Start

### Option A: Docker Compose (recommended)

```bash
# Clone the repo
git clone https://github.com/soilsista242/GrowersPlatform.git
cd GrowersPlatform

# Build and start all services (PostgreSQL + backend + frontend)
docker compose up --build

# Run database migrations
docker compose exec backend npx prisma migrate deploy

# Seed the database (creates staff account)
docker compose exec backend npx tsx prisma/seed.ts
```

The app is available at:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080/api`

**Staff test account:** `staff@soilsista.example.com` / `Staff123!`

Stop services:
```bash
docker compose down
```

### Option B: Native Node.js

Prerequisites: Node.js >= 20, PostgreSQL >= 15.

```bash
# Install dependencies
cd packages/shared && npm install
cd ../backend && npm install
cd ../frontend && npm install

# Set up environment files (see docs/SETUP.md for full contents)
# packages/backend/.env and packages/frontend/.env.local

# Generate Prisma client and run migrations
cd packages/shared && npx prisma generate
cd ../backend && npx prisma migrate dev --name init

# Start dev servers
cd packages/backend && npm run dev      # :8080
cd packages/frontend && npm run dev     # :3000
```

See `docs/SETUP.md` for complete environment variable reference.

## Deployment to AWS

See `docs/DEPLOYMENT.md` for the full Terraform + GitHub Actions deployment pipeline.

See `docs/AWS_IAM_SETUP.md` for step-by-step IAM user creation, access key retrieval, and GitHub Secrets configuration (for beginners).

Required GitHub Secrets:
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`
- `ECR_REGISTRY`
- `ECS_CLUSTER`, `ECS_SERVICE_BACKEND`, `ECS_SERVICE_FRONTEND`
- `DB_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `BEDROCK_MODEL_ID`

Push to `main` triggers: lint/typecheck/test → build & push images to ECR → Prisma migrations → ECS service deployment.

## Phase 1 Scope

1. **Collect essential farm information** — farmer/site details, goals, resources, challenges (unknown answers never block onboarding)
2. **Locate and visually document the farm** — satellite map boundary drawing, land-use area classification, feature/problem markers, photo attachments
3. **Farm Overview & Needs Summary** — auto-generated map, area percentages, production/resources/challenges, editable next action
4. **Farmer feedback** — usefulness rating, feature interest, trials/training, willingness to pay
5. **Staff views & export** — authorized view of all farms, follow-up status tracking, CSV/JSON export

Data protection: farm boundaries, photos, and contact details are not public; anonymized reporting is opt-in.

## Contributing

This is a Phase 1 pilot build. The frontend is intentionally a boilerplate — UI designs will be added in a subsequent phase. All backend API contracts are specified in `docs/API_SPEC.md`. All commits go through feature branches → CI → PR → main (production).
