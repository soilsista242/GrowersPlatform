# Soil Sista — Setup Instructions

## Repo
`https://github.com/soilsista242/GrowersPlatform`

## Monorepo Layout

```
packages/
  shared/      # TypeScript types, Zod schemas, Prisma schema (shared)
  backend/     # Express.js API + AWS Lambda handler
  frontend/    # Next.js 14 App Router (static export)
amplify.yml    # Amplify build specification
docs/          # Architecture, API spec, user flows, AI plan
postman/       # Postman collection for API testing
```

## Prerequisites

- Node.js >= 20, npm >= 10
- PostgreSQL >= 15 (local dev — install directly or via Docker)
- AWS account (for Amplify deployment)

## Local Development

### 1. Install dependencies

```bash
# root
npm install
# each package
cd packages/shared && npm install
cd ../backend && npm install
cd ../frontend && npm install
```

### 2. Database (local PostgreSQL)

Install PostgreSQL locally, or run via Docker:

```bash
docker run --name soilsista-db -e POSTGRES_USER=soilsista -e POSTGRES_PASSWORD=soilsista -e POSTGRES_DB=soilsista -p 5432:5432 -d postgres:15
```

### 3. Environment files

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
CORS_ORIGIN=http://localhost:3000
```

`packages/frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_MAP_TILES=https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
```

### 4. Prisma setup

```bash
cd packages/shared
npx prisma generate
cd ../backend
npx prisma migrate dev --name init
```

### 5. Run dev servers

```bash
# backend (terminal 1)
cd packages/backend && npm run dev      # :8080

# frontend (terminal 2)
cd packages/frontend && npm run dev     # :3000
```

Frontend: `http://localhost:3000`
Backend API: `http://localhost:8080/api`

## Test Accounts

Seed script creates one staff account:

```bash
cd packages/backend
npx prisma db seed
```

- Staff: `staff@soilsista.example.com` / `Staff123!`

## Scripts (root package.json)

- `npm run dev:backend` / `npm run dev:frontend` — run dev servers
- `npm run build` — build all packages
- `npm run lint` — lint all packages
- `npm run typecheck` — TypeScript check all packages
- `npm run test --workspace=@soilsista/backend` — run backend tests

## Deploy to AWS Amplify

1. Push code to a GitHub repository
2. Connect the repo in the AWS Amplify console
3. Amplify detects `amplify.yml` and builds:
   - Frontend: Next.js static export → Amplify Hosting (S3 + CloudFront)
   - Backend: Express → AWS Lambda via `serverless-http`
4. Add environment variables in the Amplify console (see the `.env` example above)
5. Run Prisma migrations against your RDS database (via Amplify build or one-off task)

## AI (Bedrock)

Backend proxies Bedrock. Set `AWS_REGION` and `BEDROCK_MODEL_ID`; ensure the Lambda execution role has `bedrock:InvokeModel`. If you don't have Bedrock access, AI routes return a graceful "AI unavailable" response without breaking onboarding.
