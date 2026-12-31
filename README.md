# Soil Sista — GrowersPlatform

Farm onboarding, mapping, and pilot-feedback platform for Soil Sista. Phase 1 targets 25 farms across The Bahamas and the Caribbean, capturing essential farm information, satellite-mapped land boundaries and use, problem evidence, an auto-generated Farm Overview and Farm Needs Summary, and farmer feedback — with an authorized staff view for follow-up tracking and data export.

**GitHub:** https://github.com/soilsista242/GrowersPlatform

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | Express.js, TypeScript |
| ORM / DB | Prisma (PostgreSQL) |
| Database | PostgreSQL (Amazon RDS or local Docker) |
| File storage | Amazon S3 (photos, soil-test PDFs) |
| Auth | JWT access + refresh tokens (HttpOnly cookies) |
| AI | AWS Bedrock (Claude) via backend proxy |
| Maps | Leaflet + Esri World Imagery satellite basemap |
| Deployment | Docker Compose (local) or AWS Amplify (production) |
| IaC | Terraform (AWS) |
| CI/CD | GitHub Actions (ECS) or AWS Amplify console |

## Repository Layout

```
packages/
  shared/      # TypeScript types, Zod schemas, Prisma schema (shared)
  backend/     # Express.js API (layered: routes → controllers → services)
  frontend/    # Next.js 14 App Router
infrastructure/
  terraform/   # AWS IaC (VPC, RDS, S3, ECS, security groups)
.github/
  workflows/   # GitHub Actions CI/CD pipeline
amplify.yml    # AWS Amplify build specification
docs/          # Architecture, API spec, user flows, AI plan, deployment guide
postman/       # Postman collection for API testing
```

## Documentation

| Document | Path | Description |
|----------|------|-------------|
| Architecture | `docs/ARCHITECTURE.md` | Service boundaries, layered backend, data model, security, AI guardrails |
| API Specification | `docs/API_SPEC.md` | JSON request/response spec for all endpoints |
| User Flows | `docs/USER_FLOWS.md` | Farmer onboarding, mapping, feedback, staff dashboard |
| User Flows & Postman Tests | `docs/USER_FLOWS_POSTMAN.md` | End-to-end user flows, Postman test cases |
| AI Integration | `docs/AI_INTEGRATION.md` | Bedrock Claude use cases and human-in-the-loop design |
| Deployment | `docs/DEPLOYMENT.md` | AWS setup: VPC, RDS, S3, ECS, CloudFront, custom domain |
| AWS IAM Setup | `docs/AWS_IAM_SETUP.md` | Step-by-step IAM user creation, access keys, GitHub Secrets |
| Setup | `docs/SETUP.md` | Local development (Docker Compose), Amplify deploy, env vars |
| Endpoints & Testing | `docs/ENDPOINTS_TESTING.md` | Backend endpoint reference and testing flows |

## Quick Start

### Option A: Docker Compose (recommended for local development)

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

### Option B: AWS Amplify (production deployment)

1. Push code to a GitHub repository
2. Connect the repo in the AWS Amplify console
3. Amplify detects `amplify.yml` and builds:
   - Frontend: Next.js static export → Amplify Hosting (S3 + CloudFront)
   - Backend: Express → AWS Lambda via `serverless-http`
4. Set environment variables in the Amplify console (see `docs/SETUP.md`)
5. Run Prisma migrations against your RDS database

## Phase 1 Scope

1. **Collect essential farm information** — farmer/site details, goals, resources, challenges
2. **Locate and visually document the farm** — satellite map boundary drawing, land-use area classification, feature/problem markers
3. **Farm Overview & Needs Summary** — auto-generated map, area percentages, production/resources/challenges, editable next action
4. **Farmer feedback** — usefulness rating, feature interest, trials/training, willingness to pay
5. **Staff views & export** — authorized view of all farms, follow-up status tracking, CSV/JSON export

## Contributing

This is a Phase 1 pilot build. All backend API contracts are specified in `docs/API_SPEC.md`. All commits go through feature branches → PR → main.
