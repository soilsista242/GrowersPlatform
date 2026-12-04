# Soil Sista — End-to-End User Flows & API Testing Guide

This document captures **every backend scenario end to end**, for all player types in the system, with complete request/response payloads and Postman test instructions.

---

## Table of Contents

1. [System Actors (Players)](#system-actors)
2. [Authentication Model](#authentication-model)
3. [Postman Setup](#postman-setup)
4. [User Flow A: Farmer — Complete Onboarding (1–5 min essential + mapping + feedback)](#user-flow-a-farmer-complete-onboarding)
5. [User Flow B: Farmer — View & Edit Own Farm Record](#user-flow-b-farmer-view-edit-own-farm)
6. [User Flow C: Staff — View All Farms & Follow-Up Tracking](#user-flow-c-staff-view-all-farms-follow-up)
7. [User Flow D: Staff — Export Farm Data](#user-flow-d-staff-export-farm-data)
8. [User Flow E: Staff — AI-Powered Feedback Summarization](#user-flow-e-staff-ai-feedback-summarization)
9. [User Flow F: AI — Onboarding Chat Assistant](#user-flow-f-ai-onboarding-chat-assistant)
10. [User Flow G: AI — Photo Problem Analysis](#user-flow-g-ai-photo-problem-analysis)
11. [User Flow H: AI — Suggest Next Action](#user-flow-h-ai-suggest-next-action)
12. [Error Scenarios & Validation](#error-scenarios)
13. [Complete API Specification](#complete-api-specification)

---

## System Actors (Players)

| Actor | Role | Capabilities |
|-------|------|--------------|
| **Unauthenticated** | None | Register, login, health check |
| **Farmer** | `farmer` | Create/edit own farm, map boundary/areas/features, submit feedback, chat AI, analyze photos, suggest next action |
| **Staff** | `staff` | All farmer capabilities + view all pilot farms, update follow-up status, export data, summarize feedback |
| **Admin** | `admin` | Same as staff (role-based access includes `staff`) |

---

## Authentication Model

The backend uses **JWT access tokens** (short-lived, 15 min) + **JWT refresh tokens** (7 days), both stored in **HttpOnly cookies**.

### Authentication Methods Supported

| Method | Header/Cookie | Postman Configuration |
|--------|--------------|----------------------|
| Bearer token | `Authorization: Bearer <access_token>` | Auth tab → Type: Bearer Token |
| Cookie | `access_token` cookie (HttpOnly) | Automatically handled if "Send cookies" is enabled in Postman |

**Important:** Since access/refresh tokens are HttpOnly cookies, Postman must have cookies enabled. Alternatively, you can capture the `access_token` from the `Set-Cookie` header and pass it as a Bearer token in subsequent requests.

---

## Postman Setup

### 1. Create Environment

Create a Postman environment named `soilsista-dev` with these variables:

| Variable | Value (Local Dev) | Value (Docker) | Value (Production) |
|----------|-------------------|----------------|--------------------|
| `baseUrl` | `http://localhost:8080` | `http://localhost:8080` | `https://api.soilsista.example.com` |
| `accessToken` | (auto) | (auto) | (auto) |
| `refreshToken` | (auto) | (auto) | (auto) |
| `farmId` | (auto) | (auto) | (auto) |

### 2. Enable Cookies

In Postman settings, ensure **"Send cookies"** is enabled so HttpOnly cookies are automatically sent with requests.

### 3. Collection Variables

Set up a collection variable `{{baseUrl}}` pointing to your environment's `baseUrl`.

---

## User Flow A: Farmer — Complete Onboarding (1–5 min essential + mapping + feedback)

**Actor:** Farmer (new user, registers and completes full onboarding)

**End-to-end steps:** Register → Login → Create Farm (essential info) → Save Boundary → Save Areas → Save Features → Initiate Photo → Submit Feedback

### Step A1: Farmer Registration

**Request:**
```
POST {{baseUrl}}/api/auth/register
Content-Type: application/json
```

**Body:**
```json
{
  "name": "Maria Thompson",
  "email": "maria@example.com",
  "phone": "+1-242-555-0123",
  "whatsapp_pref": true,
  "age_range": "36-45",
  "password": "SecurePass123!",
  "role": "farmer"
}
```

**Expected Response (201):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "maria@example.com",
    "name": "Maria Thompson",
    "role": "farmer"
  }
}
```

**Side effects:** `access_token` and `refresh_token` HttpOnly cookies are set.

**Postman test:** Status code = 201, response body contains `user.id`, `Set-Cookie` header contains `access_token`.

---

### Step A2: Farmer Login

**Request:**
```
POST {{baseUrl}}/api/auth/login
Content-Type: application/json
```

**Body:**
```json
{
  "email": "maria@example.com",
  "password": "SecurePass123!"
}
```

**Expected Response (200):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "maria@example.com",
    "name": "Maria Thompson",
    "role": "farmer"
  }
}
```

**Postman test:** Status code = 200, `user.role` = `"farmer"`.

---

### Step A3: Create Farm (Essential Information — Section 1)

**Request:**
```
POST {{baseUrl}}/api/farms
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "farmer_name": "Maria Thompson",
  "email": "maria@example.com",
  "phone": "+1-242-555-0123",
  "whatsapp_pref": true,
  "age_range": "36-45",
  "farm_name": "Thompson Family Farm",
  "island": "New Providence",
  "settlement": "Cable Beach",
  "producer_type": "smallholder",
  "land_access": "own",
  "goal": "expand",
  "goal_description": "Want to expand cultivation to increase revenue",
  "production_status": "active",
  "water_source": "well",
  "water_reliability": "seasonal",
  "water_storage": "Two 5000-gallon tanks",
  "electricity": true,
  "soil_conditions": "Sandy loam, some rockiness",
  "land_prep_method": "manual",
  "equipment_access": "rent",
  "constraint": "Water access during dry season",
  "urgent_need": "Irrigation system",
  "barrier": "cost",
  "estimated_size": false
}
```

**Expected Response (201):**
```json
{
  "farm": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "farmerId": "550e8400-e29b-41d4-a716-446655440000",
    "farmName": "Thompson Family Farm",
    "island": "New Providence",
    "settlement": "Cable Beach",
    "producerType": "smallholder",
    "landAccess": "own",
    "boundaryGeojson": null,
    "totalAcres": null,
    "totalSqFt": null,
    "estimatedSize": false,
    "centerLat": null,
    "centerLng": null,
    "mapped": false,
    "createdAt": "2026-12-04T08:00:00.000Z",
    "updatedAt": "2026-12-04T08:00:00.000Z"
  },
  "overview": {
    "farm": { "id": "...", "name": "Thompson Family Farm", "island": "New Providence", "settlement": "Cable Beach" },
    "map": { "boundary_geojson": null, "center_lat": null, "center_lng": null, "total_acres": null, "total_sq_ft": null },
    "land_use": { "total_mapped_sq_ft": 0, "areas": [], "percent_cultivated": 0, "percent_unused_potential": 0, "percent_limited_unusable": 0, "percent_infrastructure": 0, "percent_unclassified": 0 },
    "production": { "status": "active", "goal": "expand", "goal_description": "Want to expand cultivation to increase revenue" },
    "resources": { "water_source": "well", "water_reliability": "seasonal", "water_storage": "Two 5000-gallon tanks", "electricity": true, "soil_conditions": "Sandy loam, some rockiness", "land_prep_method": "manual", "equipment_access": "rent" },
    "challenges": [ { "constraint": "Water access during dry season", "urgent_need": "Irrigation system", "barrier": "cost" } ],
    "urgent_need": "Irrigation system",
    "features": [],
    "generated_at": "2026-12-04T08:00:00.000Z"
  }
}
```

**Postman test:** Status code = 201, `farm.mapped` = `false`, capture `farm.id` as `{{farmId}}`.

---

### Step A4: Save Farm Boundary (Section 2 — Map)

**Request:**
```
POST {{baseUrl}}/api/farms/{{farmId}}/boundary
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "geojson": {
    "type": "Polygon",
    "coordinates": [[
      [-77.3500, 25.0500],
      [-77.3400, 25.0500],
      [-77.3400, 25.0400],
      [-77.3500, 25.0400],
      [-77.3500, 25.0500]
    ]]
  },
  "total_acres": 2.5,
  "total_sq_ft": 108900,
  "estimated_size": false,
  "center_lat": 25.045,
  "center_lng": -77.345
}
```

**Expected Response (200):**
```json
{
  "farm": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "mapped": true,
    "boundaryGeojson": { "type": "Polygon", "coordinates": [...] },
    "total_acres": 2.5,
    "total_sq_ft": 108900,
    ...
  },
  "overview": { ... updated with map data ... }
}
```

**Postman test:** Status code = 200, `farm.mapped` = `true`.

---

### Step A5: Save Land-Use Areas (Section 2 — Areas)

**Request:**
```
POST {{baseUrl}}/api/farms/{{farmId}}/areas
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "areas": [
    {
      "type": "cultivated",
      "area_sq_ft": 50000,
      "geojson": {
        "type": "Polygon",
        "coordinates": [[
          [-77.3480, 25.0480],
          [-77.3440, 25.0480],
          [-77.3440, 25.0440],
          [-77.3480, 25.0440],
          [-77.3480, 25.0480]
        ]]
      }
    },
    {
      "type": "unused_potential",
      "area_sq_ft": 30000,
      "geojson": {
        "type": "Polygon",
        "coordinates": [[
          [-77.3460, 25.0460],
          [-77.3420, 25.0460],
          [-77.3420, 25.0420],
          [-77.3460, 25.0420],
          [-77.3460, 25.0460]
        ]]
      }
    },
    {
      "type": "infrastructure",
      "area_sq_ft": 5000,
      "geojson": {
        "type": "Polygon",
        "coordinates": [[
          [-77.3490, 25.0490],
          [-77.3470, 25.0490],
          [-77.3470, 25.0470],
          [-77.3490, 25.0470],
          [-77.3490, 25.0490]
        ]]
      }
    }
  ]
}
```

**Expected Response (200):**
```json
{
  "areas": [ ... ],
  "total_mapped_sq_ft": 85000
}
```

**Postman test:** Status code = 200, `total_mapped_sq_ft` = 85000.

---

### Step A6: Save Map Features (Section 2 — Features)

**Request:**
```
POST {{baseUrl}}/api/farms/{{farmId}}/features
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "features": [
    {
      "type": "water",
      "sub_type": "irrigation_tank",
      "location": { "type": "Point", "coordinates": [-77.3460, 25.0460] },
      "description": "Main water storage tank",
      "status": "farmer_reported",
      "photo_url": null
    },
    {
      "type": "problem",
      "sub_type": "rockiness",
      "location": { "type": "Point", "coordinates": [-77.3470, 25.0450] },
      "description": "Rocky patch in north field",
      "status": "farmer_reported",
      "photo_url": null
    },
    {
      "type": "soil_sampling",
      "sub_type": null,
      "location": { "type": "Point", "coordinates": [-77.3450, 25.0450] },
      "description": "Soil sample point 1",
      "status": "farmer_reported",
      "photo_url": null
    }
  ]
}
```

**Expected Response (200):**
```json
{
  "features": [ ... same as input ... ]
}
```

**Postman test:** Status code = 200, `features` array contains 3 items.

---

### Step A7: Initiate Photo Upload (Section 2 — Photos)

**Request:**
```
POST {{baseUrl}}/api/farms/{{farmId}}/photos
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "filename": "farm_north_field.jpg",
  "content_type": "image/jpeg",
  "caption": "North field showing rockiness"
}
```

**Expected Response (200):**
```json
{
  "upload_url": "https://soilsista-uploads.s3.us-east-1.amazonaws.com/uploads/farms/a1b2c3d4-e5f6-7890-abcd-ef1234567890/1733300000_farm_north_field.jpg",
  "s3_key": "farms/a1b2c3d4-e5f6-7890-abcd-ef1234567890/1733300000_farm_north_field.jpg",
  "photo_url": null
}
```

**Next step:** Client uploads the photo file to `upload_url` via S3 PUT, then registers it (not implemented as separate endpoint — photo_url is returned null until backend processes S3 event).

**Postman test:** Status code = 200, `upload_url` and `s3_key` are returned.

---

### Step A8: Submit Farmer Feedback (Section 4)

**Request:**
```
POST {{baseUrl}}/api/feedback/{{farmId}}
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "overview_usefulness": 4,
  "most_useful": "The map and land-use percentages helped me see my farm clearly",
  "unclear": null,
  "incorrect": null,
  "missing": "Would like to see crop recommendations",
  "top3_features": ["Soil test requests", "Crop planning", "Solution matching"],
  "interested_in_trials": true,
  "training_wanted": "Irrigation system maintenance",
  "training_format": "in_person",
  "willing_to_pay": true,
  "price_range": "$25-$50",
  "payment_value_explanation": "Worth it if it includes soil health reports",
  "anonymized_reporting_opt_in": true
}
```

**Expected Response (201):**
```json
{
  "feedback": {
    "id": "f1e2d3c4-b5a6-7890-abcd-ef1234567890",
    "createdAt": "2026-12-04T08:30:00.000Z"
  }
}
```

**Postman test:** Status code = 201, `feedback.id` is present.

---

## User Flow B: Farmer — View & Edit Own Farm Record

**Actor:** Farmer (authenticated, owns the farm)

### Step B1: Get Own Farm Record

**Request:**
```
GET {{baseUrl}}/api/farms/{{farmId}}
Authorization: Bearer {{accessToken}}
```

**Expected Response (200):**
```json
{
  "farm": {
    "id": "...",
    "farmerId": "...",
    "farmName": "Thompson Family Farm",
    "island": "New Providence",
    "settlement": "Cable Beach",
    "producerType": "smallholder",
    "landAccess": "own",
    "boundaryGeojson": { ... },
    "totalAcres": 2.5,
    "totalSqFt": 108900,
    "estimatedSize": false,
    "mapped": true,
    "goals": [ { "id": "...", "type": "expand", "description": "..." } ],
    "resources": { ... },
    "challenges": [ ... ],
    "productionStatus": { ... },
    "landUseAreas": [ ... ],
    "features": [ ... ],
    "photos": [ ... ],
    "feedback": { ... },
    "followUps": [ ... ],
    "overview": { ... complete Farm Overview ... }
  }
}
```

**Postman test:** Status code = 200, `farm.farmerId` matches authenticated user ID.

### Step B2: Farmer Cannot Access Another Farmer's Farm

**Request:**
```
GET {{baseUrl}}/api/farms/{{otherFarmId}}
Authorization: Bearer {{accessToken}}
```

**Expected Response (403):**
```json
{
  "error": "Forbidden",
  "code": "FORBIDDEN",
  "details": null
}
```

**Postman test:** Status code = 403.

---

## User Flow C: Staff — View All Farms & Follow-Up Tracking

**Actor:** Staff (authenticated, role = `staff` or `admin`)

### Step C1: Staff Login

**Request:**
```
POST {{baseUrl}}/api/auth/login
Content-Type: application/json
```

**Body:**
```json
{
  "email": "staff@soilsista.example.com",
  "password": "Staff123!"
}
```

**Expected Response (200):**
```json
{
  "user": {
    "id": "s1t2a3f4-f5e6-7890-abcd-ef1234567890",
    "email": "staff@soilsista.example.com",
    "name": "Soil Sista Staff",
    "role": "staff"
  }
}
```

**Postman test:** Status code = 200, `user.role` = `"staff"`.

---

### Step C2: List All Pilot Farms

**Request:**
```
GET {{baseUrl}}/api/staff/farms?page=1&limit=20&island=New Providence&follow_up_status=pending
Authorization: Bearer {{accessToken}}
```

**Expected Response (200):**
```json
{
  "farms": [
    {
      "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "farm_name": "Thompson Family Farm",
      "farmer_name": "550e8400-e29b-41d4-a716-446655440000",
      "island": "New Providence",
      "producer_type": "smallholder",
      "land_access": "own",
      "mapped": true,
      "total_acres": 2.5,
      "urgent_need": "Irrigation system",
      "follow_up_status": "pending",
      "created_at": "2026-12-04T08:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

**Postman test:** Status code = 200, `farms` array contains farm records, `meta.total_pages` is correct.

---

### Step C3: Staff Views Full Farm Record

**Request:**
```
GET {{baseUrl}}/api/staff/farms/{{farmId}}
Authorization: Bearer {{accessToken}}
```

**Expected Response (200):**
Same as farmer's get farm (Step B1), but accessible by staff regardless of farm ownership.

**Postman test:** Status code = 200, full farm record with overview returned.

---

### Step C4: Staff Updates Follow-Up Status

**Request:**
```
PUT {{baseUrl}}/api/staff/farms/{{farmId}}/follow-up
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "next_action": "Schedule site visit to assess irrigation needs",
  "status": "in_progress",
  "notes": "Farmer reported water access as top constraint. Need to visit site before recommending solutions."
}
```

**Expected Response (200):**
```json
{
  "follow_up": {
    "id": "fu1a2b3c-d4e5-6789-abcd-ef1234567890",
    "farmId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "staffId": "s1t2a3f4-f5e6-7890-abcd-ef1234567890",
    "nextAction": "Schedule site visit to assess irrigation needs",
    "status": "in_progress",
    "notes": "Farmer reported water access as top constraint...",
    "updatedAt": "2026-12-04T09:00:00.000Z"
  }
}
```

**Postman test:** Status code = 200, `follow_up.status` = `"in_progress"`.

---

## User Flow D: Staff — Export Farm Data

**Actor:** Staff

### Step D1: Export Farms as JSON (no PII)

**Request:**
```
GET {{baseUrl}}/api/export/farms?format=json&include_pii=false
Authorization: Bearer {{accessToken}}
```

**Expected Response (200):**
```json
[
  {
    "farm_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "farm_name": "Thompson Family Farm",
    "island": "New Providence",
    "settlement": "Cable Beach",
    "producer_type": "smallholder",
    "land_access": "own",
    "total_acres": 2.5,
    "total_sq_ft": 108900,
    "mapped": true,
    "estimated_size": false,
    "created_at": "2026-12-04T08:00:00.000Z",
    "urgent_need": "Irrigation system",
    "barrier": "cost",
    "overview_usefulness": 4,
    "willing_to_pay": true,
    "price_range": "$25-$50",
    "anonymized_reporting_opt_in": true,
    "follow_up_status": "in_progress",
    "next_action": "Schedule site visit to assess irrigation needs"
  }
]
```

**Postman test:** Status code = 200, `Content-Type` = `application/json`, no `farmer_id` or contact fields.

### Step D2: Export Farms as CSV (with PII, staff authorized)

**Request:**
```
GET {{baseUrl}}/api/export/farms?format=csv&include_pii=true
Authorization: Bearer {{accessToken}}
```

**Expected Response (200):**
```
Content-Type: text/csv
Content-Disposition: attachment; filename=soilsista_farms.csv

farm_id,farm_name,island,...,farmer_id,water_source,electricity,urgent_need,...,follow_up_status,next_action
a1b2c3d4-...,Thompson Family Farm,New Providence,...,550e8400-...,well,true,Irrigation system,...,in_progress,Schedule site visit...
```

**Postman test:** Status code = 200, `Content-Type` = `text/csv`, contains `farmer_id` column.

---

## User Flow E: Staff — AI-Powered Feedback Summarization

**Actor:** Staff

### Step E1: Summarize Feedback Across Pilot Farms

**Request:**
```
POST {{baseUrl}}/api/ai/summarize-feedback
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "farm_ids": ["a1b2c3d4-e5f6-7890-abcd-ef1234567890", "b2c3d4e5-f6a7-8901-bcde-f23456789012"]
}
```

**Expected Response (200):**
```json
{
  "themes": [
    {
      "theme": "General feedback",
      "count": 2,
      "example_quotes": ["AI-generated summary of feedback themes..."]
    }
  ]
}
```

**Postman test:** Status code = 200, `themes` array present.

**Note:** If AWS Bedrock is not configured, returns `themes: []` gracefully.

---

## User Flow F: AI — Onboarding Chat Assistant

**Actor:** Farmer or Staff

### Step F1: Chat with AI Assistant

**Request:**
```
POST {{baseUrl}}/api/ai/chat
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "message": "What does land access mean and what are my options?",
  "farm_id": null,
  "context": null
}
```

**Expected Response (200):**
```json
{
  "reply": "Land access describes how you legally use the farm land. Options: own (you own it), lease (you rent it), manage (you manage it for someone else), permission (you have permission to use it), host (you host someone else's farming).",
  "suggestions": []
}
```

**Postman test:** Status code = 200, `reply` contains helpful text.

**Note:** Falls back to "AI assistant unavailable" if Bedrock not configured.

---

## User Flow G: AI — Photo Problem Analysis

**Actor:** Farmer or Staff

### Step G1: Analyze Uploaded Photo

**Request:**
```
POST {{baseUrl}}/api/ai/analyze-photo
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "photo_url": "https://soilsista-uploads.s3.us-east-1.amazonaws.com/uploads/farms/.../photo.jpg",
  "farm_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Expected Response (200):**
```json
{
  "suggested_sub_type": null,
  "confidence": 0,
  "description": "AI-generated analysis of visible problems in the photo..."
}
```

**Postman test:** Status code = 200, `suggested_sub_type` is a problem type or null.

**Note:** Falls back to all null values if Bedrock not configured.

---

## User Flow H: AI — Suggest Next Action

**Actor:** Farmer or Staff

### Step H1: Get AI Suggested Next Action

**Request:**
```
POST {{baseUrl}}/api/ai/suggest-next-action
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Body:**
```json
{
  "farm_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Expected Response (200):**
```json
{
  "suggested_next_action": "Contact local agricultural extension office about irrigation grant programs",
  "reasoning": null
}
```

**Postman test:** Status code = 200, `suggested_next_action` contains actionable text.

---

## Refresh Token Flow

### Step: Refresh Access Token

When the access token expires (15 min), use the refresh token:

**Request:**
```
POST {{baseUrl}}/api/auth/refresh
Content-Type: application/json
```

**Headers:** Cookie `refresh_token` must be sent (automatic if cookies enabled)

**Expected Response (200):**
```json
{
  "ok": true
}
```

**Side effects:** New `access_token` and `refresh_token` cookies are set.

**Postman test:** Status code = 200, new cookies set.

---

### Step: Logout

**Request:**
```
POST {{baseUrl}}/api/auth/logout
Content-Type: application/json
```

**Expected Response (200):**
```json
{
  "ok": true
}
```

**Side effects:** Both cookies cleared.

**Postman test:** Status code = 200.

---

## Error Scenarios & Validation

| Scenario | Request | Expected Response |
|----------|---------|-------------------|
| Missing required field | `POST /api/auth/register` with no `name` | 400 `VALIDATION_ERROR` |
| Invalid email | `POST /api/auth/register` with `email: "bad"` | 400 `VALIDATION_ERROR` |
| Weak password | `POST /api/auth/register` with `password: "123"` | 400 `VALIDATION_ERROR` |
| Duplicate email | `POST /api/auth/register` with existing email | 400 `VALIDATION_ERROR` (code: custom) |
| Wrong credentials | `POST /api/auth/login` with wrong password | 401 `UNAUTHORIZED` |
| Missing token | `GET /api/farms/:id` without auth | 401 `UNAUTHORIZED` |
| Expired token | `GET /api/farms/:id` with expired token | 401 `UNAUTHORIZED` |
| Farmer accessing other's farm | `GET /api/farms/:otherId` as farmer | 403 `FORBIDDEN` |
| Non-staff accessing staff endpoint | `GET /api/staff/farms` as farmer | 403 `FORBIDDEN` |
| Farm not found | `GET /api/farms/:nonexistentId` | 404 `NOT_FOUND` |
| Invalid boundary GeoJSON | `POST /api/farms/:id/boundary` with bad geometry | 400 `VALIDATION_ERROR` |
| Feedback rating out of range | `POST /api/feedback/:id` with `overview_usefulness: 6` | 400 `VALIDATION_ERROR` |
| More than 3 top features | `POST /api/feedback/:id` with 4 items in `top3_features` | 400 `VALIDATION_ERROR` |

**Error response format:**
```json
{
  "error": "Human readable message",
  "code": "VALIDATION_ERROR|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|SERVER_ERROR",
  "details": null
}
```

For validation errors:
```json
{
  "error": "Validation error",
  "code": "VALIDATION_ERROR",
  "details": { "fieldErrors": { ... }, "formErrors": [ ... ] }
}
```

---

## Complete API Specification

Base URL: `{{baseUrl}}/api`
Content-Type: `application/json`
Auth: `Authorization: Bearer <access_token>` OR HttpOnly cookie

### Conventions
- Dates: ISO-8601 strings
- Geometry: GeoJSON (RFC 7946) — Polygons for boundaries/areas, Points for features
- All farmer-writable fields optional except `farmer_name` and `phone`; unknown answers never block onboarding
- `nullable` fields may be omitted or `null`

---

### Authentication

#### POST /auth/register
Register a new user (farmer or staff).

**Request:**
```json
{
  "name": "string (required)",
  "email": "string (required, email format)",
  "phone": "string (optional, nullable)",
  "whatsapp_pref": "boolean (optional)",
  "password": "string (required, min 6)",
  "role": "farmer\|staff (optional, default: farmer)"
}
```

**Response (201):** `{ "user": { "id", "email", "name", "role" } }` + Set-Cookie headers  
**Response (400):** `{ "error", "code": "VALIDATION_ERROR", "details" }`

#### POST /auth/login
Authenticate and receive tokens.

**Request:**
```json
{ "email": "string", "password": "string" }
```

**Response (200):** `{ "user": { ... } }` + Set-Cookie headers  
**Response (401):** `{ "error": "Invalid credentials", "code": "UNAUTHORIZED" }`

#### POST /auth/logout
Clear auth cookies.

**Response (200):** `{ "ok": true }`

#### POST /auth/refresh
Refresh access token using refresh token cookie.

**Response (200):** `{ "ok": true }` + new Set-Cookie headers  
**Response (401):** `{ "error", "code": "UNAUTHORIZED" }`

#### GET /auth/me
Get current authenticated user.

**Response (200):** `{ "user": { "id", "email", "name", "phone", "role" } }`  
**Response (401):** `{ "error", "code": "UNAUTHORIZED" }`

---

### Farms — Essential Information (Section 1)

#### POST /farms
Create a farm record (onboarding step 1). Requires authentication.

**Request:**
```json
{
  "farmer_name": "string (required)",
  "email": "string (optional)",
  "phone": "string (required)",
  "whatsapp_pref": "boolean (optional)",
  "age_range": "18-25\|26-35\|36-45\|46-55\|56-65\|66+ (optional)",
  "farm_name": "string (optional)",
  "island": "string (optional)",
  "settlement": "string (optional)",
  "producer_type": "smallholder\|commercial\|backyard\|community\|institution\|other (optional)",
  "land_access": "own\|lease\|manage\|permission\|host (optional)",
  "goal": "start\|expand\|increase_yield\|increase_sales\|other (optional)",
  "goal_description": "string (optional)",
  "production_status": "not_started\|active\|expanded\|idle (optional)",
  "water_source": "rain\|well\|pond\|municipal\|other (optional)",
  "water_reliability": "reliable\|seasonal\|unreliable (optional)",
  "water_storage": "string (optional)",
  "electricity": "boolean (optional)",
  "soil_conditions": "string (optional)",
  "land_prep_method": "manual\|tractor\|animal (optional)",
  "equipment_access": "own\|rent\|borrow\|none (optional)",
  "constraint": "string (optional)",
  "urgent_need": "string (optional)",
  "barrier": "cost\|access\|skills\|labor\|other (optional)",
  "estimated_size": "boolean (optional)"
}
```

**Response (201):** `{ "farm": { ...full farm record... }, "overview": { ...Farm Overview... } }`  
**Response (400):** Validation error  
**Response (401):** Unauthorized

#### GET /farms/:id
Get a farm record by ID. Farmer can access own farm; staff/admin can access any.

**Response (200):** `{ "farm": { ...full record with nested goals, resources, challenges, productionStatus, landUseAreas, features, photos, feedback, followUps, overview... } }`  
**Response (403):** Forbidden (farmer accessing other's farm)  
**Response (404):** Farm not found

#### PUT /farms/:id
Update farm essential info. Partial update allowed.

**Request:** Same fields as POST (all optional)

**Response (200):** `{ "farm": { ...updated... }, "overview": { ...updated overview... } }`

#### POST /farms/:id/boundary
Save/draw property boundary polygon.

**Request:**
```json
{
  "geojson": { "type": "Polygon", "coordinates": [[[lng,lat],...]] },
  "total_acres": "number (optional)",
  "total_sq_ft": "number (optional)",
  "estimated_size": "boolean (optional)",
  "center_lat": "number (optional)",
  "center_lng": "number (optional)"
}
```

**Response (200):** `{ "farm": { ...with mapped=true... }, "overview": { ... } }`

#### POST /farms/:id/areas
Save land-use areas (non-overlapping polygons). Replaces all existing areas.

**Request:**
```json
{
  "areas": [
    {
      "type": "cultivated\|unused_potential\|limited_unusable\|infrastructure\|unclassified",
      "area_sq_ft": "number (>= 0)",
      "geojson": { "type": "Polygon", "coordinates": [...] }
    }
  ]
}
```

**Response (200):** `{ "areas": [ ... ], "total_mapped_sq_ft": number }`

#### POST /farms/:id/features
Add map features (water, electricity, equipment, access, soil_sampling, problem).

**Request:**
```json
{
  "features": [
    {
      "type": "water\|electricity\|equipment\|access\|soil_sampling\|problem",
      "sub_type": "rockiness\|flooding\|poor_drainage\|dry_soil\|erosion (optional)",
      "location": { "type": "Point", "coordinates": [lng, lat] },
      "description": "string (optional)",
      "status": "farmer_reported\|staff_observed\|verified (optional, default: farmer_reported)",
      "photo_url": "string (optional)"
    }
  ]
}
```

**Response (200):** `{ "features": [ ... ] }`

#### POST /farms/:id/photos
Initiate photo upload. Returns presigned S3 upload URL.

**Request:**
```json
{
  "filename": "string",
  "content_type": "string",
  "caption": "string (optional)"
}
```

**Response (200):** `{ "upload_url": "string", "s3_key": "string", "photo_url": null }`

---

### Farm Overview & Needs Summary (Section 3)

The Farm Overview is auto-computed and included in all farm GET responses. Percentages are calculated only from mapped areas without double counting.

**Farm Overview Response Shape:**
```json
{
  "farm": { "id", "name", "island", "settlement" },
  "map": { "boundary_geojson", "center_lat", "center_lng", "total_acres", "total_sq_ft" },
  "land_use": {
    "total_mapped_sq_ft": number,
    "areas": [ { "type", "area_sq_ft", "percent_of_mapped" } ],
    "percent_cultivated": number,
    "percent_unused_potential": number,
    "percent_limited_unusable": number,
    "percent_infrastructure": number,
    "percent_unclassified": number
  },
  "production": { "status", "goal", "goal_description" },
  "resources": { "water_source", "water_reliability", "water_storage", "electricity", "soil_conditions", "land_prep_method", "equipment_access" },
  "challenges": [ { "constraint", "urgent_need", "barrier" } ],
  "urgent_need": "string",
  "features": [ { "type", "sub_type", "status", "description" } ],
  "generated_at": "ISO string"
}
```

---

### Farmer Feedback (Section 4)

#### POST /feedback/:farmId
Submit farmer feedback. Farmer can only submit for their own farm.

**Request:**
```json
{
  "overview_usefulness": "1\|2\|3\|4\|5 (required)",
  "most_useful": "string (optional)",
  "unclear": "string (optional)",
  "incorrect": "string (optional)",
  "missing": "string (optional)",
  "top3_features": "string[] (max 3)",
  "interested_in_trials": "boolean (optional)",
  "training_wanted": "string (optional)",
  "training_format": "in_person\|online\|video\|printed (optional)",
  "willing_to_pay": "boolean (optional)",
  "price_range": "<$10\|\$10-$25\|\$25-$50\|\$50-$100\|\$100+ (optional)",
  "payment_value_explanation": "string (optional)",
  "anonymized_reporting_opt_in": "boolean (required)"
}
```

**Response (201):** `{ "feedback": { "id", "createdAt" } }`  
**Response (403):** Forbidden (not farm owner)

#### GET /feedback/:farmId
Get feedback for a farm.

**Response (200):** `{ "feedback": { ... } \| null }`

---

### Staff Views (Section 5)

#### GET /staff/farms
List all pilot farms with pagination and filters. Staff/admin only.

**Query params:** `?page=1&limit=20&island=...&producer_type=...&follow_up_status=...`

**Response (200):**
```json
{
  "farms": [ { "id", "farm_name", "farmer_name", "island", "producer_type", "land_access", "mapped", "total_acres", "urgent_need", "follow_up_status", "created_at" } ],
  "meta": { "page", "limit", "total", "total_pages" }
}
```

#### GET /staff/farms/:id
Get full farm record. Staff/admin only.

**Response (200):** `{ "farm": { ...full record with overview... } }`

#### PUT /staff/farms/:id/follow-up
Staff updates follow-up status and next action.

**Request:**
```json
{
  "next_action": "string (optional)",
  "status": "pending\|in_progress\|resolved (required)",
  "notes": "string (optional)"
}
```

**Response (200):** `{ "follow_up": { "id", "farmId", "staffId", "nextAction", "status", "notes", "updatedAt" } }`

---

### Export (Section 5)

#### GET /export/farms
Export farm + feedback data. Staff/admin only.

**Query params:** `?format=csv\|json&include_pii=true\|false`

**Response (200):** CSV file or JSON array. PII excluded unless `include_pii=true`.

---

### AI Routes

#### POST /ai/chat
Onboarding assistant. Helps farmers fill the form.

**Request:**
```json
{ "message": "string", "farm_id": "uuid (optional)", "context": "object (optional)" }
```

**Response (200):** `{ "reply": "string", "suggestions": [] }`

#### POST /ai/analyze-photo
Analyze farm photo for problems.

**Request:**
```json
{ "photo_url": "string (URL)", "farm_id": "uuid" }
```

**Response (200):** `{ "suggested_sub_type": "string|null", "confidence": "number", "description": "string|null" }`

#### POST /ai/summarize-feedback
Staff-only. Summarize pilot feedback into themes.

**Request:**
```json
{ "farm_ids": ["uuid", ...] }
```

**Response (200):** `{ "themes": [ { "theme", "count", "example_quotes" } ] }`

#### POST /ai/suggest-next-action
Suggest next action for a farm.

**Request:**
```json
{ "farm_id": "uuid" }
```

**Response (200):** `{ "suggested_next_action": "string|null", "reasoning": "string|null" }`

---

### Health Check

#### GET /health

**Response (200):** `{ "ok": true, "service": "soilsista-backend" }`

---

### Request-Response Integrity

Every endpoint follows this contract:
1. **Request validated** by Zod schema → 400 `VALIDATION_ERROR` if invalid
2. **Authentication checked** → 401 `UNAUTHORIZED` if missing/invalid token
3. **Authorization checked** → 403 `FORBIDDEN` if insufficient role/ownership
4. **Resource existence checked** → 404 `NOT_FOUND` if missing
5. **Business logic executed** → 200/201 with JSON response
6. **Errors caught** by global error handler → consistent error JSON shape

The request-response circle is never broken: every request receives a JSON response with a status code, even in error cases.
