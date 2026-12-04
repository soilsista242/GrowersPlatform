# Soil Sista — Software Architecture (Phase 1)

## 1. Overview
Soil Sista Phase 1 is a farm onboarding and pilot-feedback application for 25 farms across The Bahamas and the Caribbean. It captures essential farm information, satellite-mapped property boundaries and land-use areas, problem evidence, an auto-generated Farm Overview and Farm Needs Summary, and farmer feedback. Soil Sista staff maintain an authorized view of all farms with follow-up tracking and data export.

## 2. Tech Stack
| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, React Leaflet (map drawing) |
| Backend | Express.js, TypeScript |
| ORM / DB client | Prisma (PostgreSQL) |
| Database | PostgreSQL (Amazon RDS) |
| File storage | Amazon S3 (photos, soil-test PDFs) |
| Auth | JWT access tokens + refresh tokens (HttpOnly cookies) |
| AI | AWS Bedrock (Claude) via AWS SDK |
| Maps | Leaflet + Esri World Imagery satellite basemap |
| Deployment | AWS ECS Fargate (containers), RDS, S3, CloudFront, CodePipeline/GitHub Actions |
| IaC | Terraform |
| CI/CD | GitHub Actions |

## 3. High-Level Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                      Clients (Web / Mobile web)             │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS (TLS 1.2+)
         ┌───────────────▼───────────────┐
         │       Amazon CloudFront       │  (CDN + edge TLS)
         └───────────────┬───────────────┘
                         │
         ┌───────────────▼───────────────┐
         │   Next.js (frontend, SSR/SSG) │  ECS Fargate
         └───────────────┬───────────────┘
                         │ API calls (JSON)
         ┌───────────────▼───────────────┐
         │   Express.js (backend API)    │  ECS Fargate
         └───────────┬───────┬───────────┘
                     │       │
      ┌──────────────┘       └──────────────┐
      │                                     │
┌─────▼─────────┐                 ┌────────▼─────────┐
│  PostgreSQL   │                 │  Amazon S3       │
│  (Amazon RDS) │                 │  (photos/PDFs)   │
└───────────────┘                 └──────────────────┘
      │
┌─────▼─────────┐
│  AWS Bedrock  │  (Claude — AI chat, photo analysis, summarization)
└───────────────┘
```

## 4. Backend Layered Architecture
The Express backend follows a clean layered separation of concerns. Each layer has a single responsibility and depends only on the layer below it.

```
┌─────────────────────────────────────────────────────────────────┐
│                         Routes Layer                            │
│  (src/routes/*.ts)                                                │
│  • Express routers                                                │
│  • Input validation with Zod schemas                             │
│  • Authentication & authorization middleware                      │
│  • Thin — delegates to controllers, no business logic             │
└──────────────────────────┬───────────────────────────────────────┘
                           │ delegates to
┌──────────────────────────▼───────────────────────────────────────┐
│                      Controllers Layer                           │
│  (src/controllers/*.ts)                                           │
│  • Request / response handling                                     │
│  • Parse validated input, call services                            │
│  • Format JSON responses, set status codes                         │
│  • No data access — delegates to services                          │
└──────────────────────────┬───────────────────────────────────────┘
                           │ calls
┌──────────────────────────▼───────────────────────────────────────┐
│                      Services Layer                               │
│  (src/services/*.ts)                                              │
│  • Business logic and domain rules                                 │
│  • All Prisma data access (database queries)                       │
│  • External API calls (AWS Bedrock, S3)                            │
│  • No HTTP knowledge — plain TypeScript functions                  │
└──────────────────────────┬───────────────────────────────────────┘
                           │ uses
┌──────────────────────────▼───────────────────────────────────────┐
│                      Lib / Middleware                             │
│  (src/lib/prisma.ts, src/lib/auth.ts)                             │
│  (src/middleware/error.ts, src/middleware/auth.ts)                │
│  • Prisma client singleton                                         │
│  • JWT sign/verify, cookie helpers                                 │
│  • Global error handler, auth middleware, role guard               │
└───────────────────────────────────────────────────────────────────┘
```

Request flow: `routes` → `controllers` → `services` → `lib` (Prisma / Bedrock). Routes are thin; controllers orchestrate; services contain all data access and business logic; lib provides shared infrastructure.

### Layers summary

| Layer | Directory | Responsibility |
|-------|-----------|----------------|
| Routes | `src/routes/` | Express routing, Zod validation, auth middleware, delegation |
| Controllers | `src/controllers/` | HTTP request/response, status codes, JSON formatting |
| Services | `src/services/` | Business logic, Prisma queries, Bedrock/S3 calls |
| Lib | `src/lib/` | Prisma client, JWT, cookie utilities |
| Middleware | `src/middleware/` | Error handling, authentication, role-based access |

### Current services
- `authService` — registration, login, logout, token refresh, get-me
- `farmService` — farm CRUD, boundary, areas, features, photo upload, Farm Overview computation
- `feedbackService` — farmer feedback create/read
- `staffService` — farm list, follow-up create/update
- `exportService` — CSV/JSON farm export with PII control
- `aiService` — Bedrock chat, photo analysis, feedback summarization, next-action suggestion

## 5. Data Model (logical)
```
farmer                id, name, email, phone, whatsapp_pref, age_range, created_at
farm                  id, farmer_id, name, island, settlement, producer_type, land_access,
                      boundary_geojson (JSONB), total_acres, total_sq_ft, estimated_size,
                      mapped (bool), center_lat, center_lng, created_at, updated_at
land_use_area         id, farm_id, type (cultivated|unused_potential|limited_unusable|infrastructure|unclassified),
                      area_sq_ft, geojson (JSONB)
farm_feature          id, farm_id, type (water|electricity|equipment|access|soil_sampling|problem),
                      sub_type, location_geojson (JSONB point), description, status (farmer_reported|staff_observed|verified), photo_url
farm_photo            id, farm_id, s3_key, url, caption, uploaded_at
goal                  id, farm_id, type (start|expand|increase_yield|increase_sales|other), description
resource              id, farm_id, water_source, water_reliability, water_storage, electricity,
                      soil_conditions, soil_test_pdf_key, land_prep_method, equipment_access
challenge             id, farm_id, constraint (top3), urgent_need, barrier (cost|access|skills|labor|other)
production_status     id, farm_id, status
feedback              id, farm_id, overview_usefulness (1-5), most_useful, unclear, incorrect, missing,
                      top3_features, interested_in_trials, training_wanted, training_format,
                      willing_to_pay, price_range, payment_value_explanation,
                      anonymized_reporting_opt_in, created_at
follow_up             id, farm_id, staff_id, next_action, status, notes, updated_at
user (staff)          id, email, password_hash, role (staff|admin), created_at
```

Unknown/optional fields do not block onboarding — all farmer-facing fields except name/contact are nullable.

## 6. Security & Data Protection
- JWT access token (short-lived) + refresh token in HttpOnly, Secure, SameSite=Strict cookies.
- Role-based access: `farmer` owns their farm records; `staff`/`admin` can view all farms and update follow-up status.
- Farm boundaries, photos, contact details are **not public** — no unauthenticated endpoints expose them.
- Anonymized reporting is opt-in (`feedback.anonymized_reporting_opt_in`); export excludes PII unless staff-authorized.
- S3 buckets private; presigned URLs short-lived (5 min).
- Rate limiting on auth and submission endpoints; input validation with Zod; CORS restricted to frontend domain.

## 7. AI Integration (Phase 1)
AI is used to assist, not to replace staff judgement. No automated solution matching in Phase 1.
1. **Onboarding chat assistant** — helps farmers fill the form (text/voice-friendly), answers in local context.
2. **Photo problem analysis** — uploaded farm photos analyzed for rockiness, erosion, flooding, dry soil; returns suggested `sub_type` + confidence; marked `farmer_reported` until staff verify.
3. **Feedback summarization** — aggregates pilot feedback into recurring themes for Soil Sista staff.
4. **Next-action draft suggestion** — from challenges + barriers, drafts an editable `next_action` for staff review.

All AI outputs are clearly labeled as suggestions and require staff/farmer confirmation before being stored as verified.

## 8. CI/CD Pipeline (GitHub Actions)

The pipeline runs on every push and pull request. Deployment to production (`main`) happens only after CI passes.

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│  Push to any │      │   CI Job     │      │  Deploy Job     │
│  branch / PR │─────▶│ (lint,       │─────▶│ (build, push,   │
│              │      │  typecheck,  │      │  deploy ECS)    │
│              │      │  build)      │      │  main only      │
└─────────────┘      └──────────────┘      └─────────────────┘
                                                    │
                                                    ▼
                                          ┌─────────────────┐
                                          │   AWS ECS       │
                                          │   Fargate       │
                                          └─────────────────┘
```

### CI job (runs on all branches and PRs)
1. Checkout code
2. Install Node.js dependencies
3. Run `npm run lint` (ESLint on backend + frontend)
4. Run `npm run typecheck` (TypeScript on all packages)
5. Run `npm run build` (verify all packages compile)

### Build & Deploy job (runs on `main` only, after CI passes)
1. Configure AWS credentials (OIDC role)
2. Login to Amazon ECR
3. Build and push backend Docker image to ECR (`:${GITHUB_SHA}`)
4. Build and push frontend Docker image to ECR (`:${GITHUB_SHA}`)
5. Run Prisma migrations against RDS (`prisma migrate deploy`)
6. Force new deployment on ECS services (backend + frontend)

### Branch strategy
- `main` — production branch. Deploys automatically on push after CI passes.
- `feature/*` — feature branches. CI runs (lint, typecheck, build) but no deploy.
- Pull requests — CI runs before merge; merge to `main` triggers deploy.

## 9. Data Model (logical)
