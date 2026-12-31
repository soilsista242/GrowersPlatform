# Soil Sista — Backend Endpoints & Testing Flows

Base URL (local dev): `http://localhost:8080/api`
Base URL (Amplify): `https://<amplify-app-id>.amplifyapp.com/api`
Content-Type: `application/json`
Auth: `Authorization: Bearer <access_token>` or HttpOnly cookie (`access_token`)

## Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register a new user (farmer or staff) | None |
| POST | `/auth/login` | Log in, set access + refresh cookies | None |
| POST | `/auth/logout` | Clear auth cookies | None |
| POST | `/auth/refresh` | Refresh access token via refresh cookie | None |
| GET | `/auth/me` | Get current user profile | Required |

## Farms (farmer-owned; staff can view all)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/farms` | Create farm record (onboarding step 1) | Required |
| GET | `/farms/:id` | Get full farm record with nested data | Required |
| PUT | `/farms/:id` | Update essential farm info | Required |
| GET | `/farms/:id/overview` | Auto-generated Farm Overview | Required |
| GET | `/farms/:id/needs` | Farm Needs Summary | Required |
| POST | `/farms/:id/boundary` | Save property boundary polygon | Required |
| POST | `/farms/:id/areas` | Upsert land-use areas | Required |
| POST | `/farms/:id/features` | Add map features (water, problems, etc.) | Required |
| POST | `/farms/:id/photos` | Initiate photo upload (presigned URL) | Required |
| POST | `/farms/:id/feedback` | Submit farmer feedback | Required (farm owner) |
| GET | `/farms/:id/feedback` | Get feedback for a farm | Required |

## Staff (staff/admin role required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/staff/farms` | List all farms (pagination, filters) |
| GET | `/staff/farms/:id` | Get a specific farm (full record) |
| PUT | `/staff/farms/:id/follow-up` | Update follow-up next action + status |

## Export (staff/admin role required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/export/farms` | Export farms as CSV or JSON |

## AI

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/ai/chat` | Onboarding assistant chat |
| POST | `/ai/analyze-photo` | Analyze farm photo for problems |
| POST | `/ai/summarize-feedback` | Staff-only: summarize feedback themes |
| POST | `/ai/suggest-next-action` | Suggest next action for a farm |

## Health

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Service + database health check |

---

## Backend Testing Flows

All tests run with Jest against mocked Prisma. No live AWS services required.

### Run tests

```bash
cd packages/backend
npm test          # all test suites
npm run lint      # ESLint
npm run typecheck # TypeScript
```

### Test suites

| File | Coverage |
|------|----------|
| `src/__tests__/authService.test.ts` | User registration, login, refresh, get-me |
| `src/__tests__/farmService.test.ts` | Farm creation, boundary, areas, features, needs summary |
| `src/__tests__/farmServiceOverview.test.ts` | Farm Overview computation (percentages, production, resources) |
| `src/__tests__/feedbackService.test.ts` | Feedback creation, ownership authorization |

### Expected results

```
Test Suites: 4 passed, 4 total
Tests:       23 passed, 23 total
```

### Manual testing with Postman

A Postman collection is provided at `postman/soilsista-local.postman_collection.json` with environment `soilsista-local.postman_environment.json`.

Key flows to test:

1. **Register farmer** → `POST /auth/register` → receive cookies
2. **Create farm** → `POST /farms` (with farmer details) → returns farm + overview
3. **Save boundary** → `POST /farms/:id/boundary` (GeoJSON polygon) → `mapped: true`
4. **Save areas** → `POST /farms/:id/areas` (land-use polygons) → percentages computed
5. **Save features** → `POST /farms/:id/features` (map markers)
6. **View overview** → `GET /farms/:id/overview`
7. **View needs** → `GET /farms/:id/needs`
8. **Submit feedback** → `POST /farms/:id/feedback`
9. **Staff login** → `POST /auth/login` (staff credentials)
10. **List farms** → `GET /staff/farms` (staff only)
11. **Update follow-up** → `PUT /staff/farms/:id/follow-up` (staff only)

### Error responses

All errors follow this shape:

```json
{ "error": "string", "code": "VALIDATION_ERROR|NOT_FOUND|UNAUTHORIZED|FORBIDDEN|RATE_LIMITED|SERVER_ERROR", "details": "object|null" }
```

| Status | Code | Meaning |
|--------|------|---------|
| 400 | VALIDATION_ERROR | Zod schema validation failed |
| 401 | UNAUTHORIZED | Missing or invalid token |
| 403 | FORBIDDEN | User lacks role or doesn't own the farm |
| 404 | NOT_FOUND | Resource not found |
| 429 | RATE_LIMITED | Auth endpoint rate limit exceeded |
| 500 | SERVER_ERROR | Internal server error |

### Preview links

After deploying to Amplify:

- Frontend: `https://<app-id>.amplifyapp.com`
- Backend API: `https://<app-id>.amplifyapp.com/api`
- Health check: `https://<app-id>.amplifyapp.com/api/health`

The Amplify console provides a preview URL for every branch and pull request.
