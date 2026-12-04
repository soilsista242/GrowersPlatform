# Soil Sista — API Request/Response Specification (JSON)

Base URL: `https://api.soilsista.example.com/api`
Content-Type: `application/json`
Auth: `Authorization: Bearer <access_token>` (or HttpOnly cookie)

## Conventions
- Dates: ISO-8601 strings (`YYYY-MM-DDTHH:mm:ss.sssZ`)
- Geometry: GeoJSON (RFC 7946) — Polygons for boundaries/areas, Points for features
- All farmer-writable fields optional except those marked required; unknown answers never block onboarding
- `nullable` fields may be omitted or `null`

---

## Auth

### POST /auth/register
Request:
```json
{ "name": "string", "email": "string", "phone": "string|null", "whatsapp_pref": boolean, "password": "string", "role": "farmer" }
```
Response (201): `{ "user": { "id", "name", "email", "role" } }` + set auth cookies

### POST /auth/login
Request: `{ "email": "string", "password": "string" }`
Response (200): `{ "user": { ... } }` + set auth cookies

### POST /auth/logout
Response (200): `{ "ok": true }` + clear cookies

### GET /auth/me
Response (200): `{ "user": { "id", "name", "email", "phone", "role" } }`

---

## Farms — Essential Information (Section 1)

### POST /farms
Create a farm record (onboarding step 1). Returns farm + generated overview.
Request:
```json
{
  "farmer_name": "string",
  "email": "string|null",
  "phone": "string|null",
  "whatsapp_pref": boolean,
  "age_range": "18-25|26-35|36-45|46-55|56-65|66+|null",
  "farm_name": "string|null",
  "island": "string|null",
  "settlement": "string|null",
  "producer_type": "smallholder|commercial|backyard|community|institution|other|null",
  "land_access": "own|lease|manage|permission|host|null",
  "goal": "start|expand|increase_yield|increase_sales|other|null",
  "goal_description": "string|null",
  "production_status": "not_started|active|expanded|idle|null",
  "water_source": "rain|well|pond|municipal|other|null",
  "water_reliability": "reliable|seasonal|unreliable|null",
  "water_storage": "string|null",
  "electricity": boolean|null,
  "soil_conditions": "string|null",
  "land_prep_method": "manual|tractor|animal|null",
  "equipment_access": "own|rent|borrow|none|null"
}
```
Response (201):
```json
{
  "farm": { "id", "farmer_name", "farm_name", "island", "settlement", "producer_type", "land_access",
            "boundary_geojson": null, "total_acres": null, "total_sq_ft": null, "estimated_size": false,
            "mapped": false, "created_at", "updated_at" },
  "overview": { ... see GET /farms/:id/overview ... }
}
```

### GET /farms/:id
Response (200): full farm record with nested areas, features, photos, goals, resources, challenges, production_status.

### PUT /farms/:id
Update essential info. Same body shape as POST (partial allowed).

---

## Farm Boundary & Map (Section 2)

### POST /farms/:id/boundary
Save/draw property boundary.
Request:
```json
{
  "geojson": { "type": "Polygon", "coordinates": [[[lng,lat],...]] },
  "total_acres": number|null,
  "total_sq_ft": number|null,
  "estimated_size": boolean,
  "center_lat": number|null,
  "center_lng": number|null
}
```
Response (200): `{ "farm": { "id", "boundary_geojson", "total_acres", "total_sq_ft", "estimated_size", "mapped": true } }`

### POST /farms/:id/areas
Upsert land-use areas (non-overlapping).
Request body: `{ "areas": [ { "type": "cultivated|unused_potential|limited_unusable|infrastructure|unclassified", "area_sq_ft": number, "geojson": Polygon } ] }`
Response (200): `{ "areas": [ ... ], "total_mapped_sq_ft": number }`

Percentages computed server-side: area / total_mapped_sq_ft, no double counting.

### POST /farms/:id/features
Add map features (water, electricity, equipment, access, soil sampling, problem areas).
Request:
```json
{
  "features": [ {
    "type": "water|electricity|equipment|access|soil_sampling|problem",
    "sub_type": "irrigation_tank|solar_panel|tractor_shed|gate|soil_probe|rockiness|flooding|poor_drainage|dry_soil|erosion|null",
    "location": { "type": "Point", "coordinates": [lng, lat] },
    "description": "string|null",
    "status": "farmer_reported|staff_observed|verified",
    "photo_url": "string|null"
  } ]
}
```

### POST /farms/:id/photos
Initiate photo upload. Returns presigned S3 PUT URL.
Request: `{ "filename": "string", "content_type": "image/jpeg", "caption": "string|null" }`
Response (200): `{ "upload_url": "string", "s3_key": "string", "photo_url": "string|null" }`
After upload, client calls `POST /farms/:id/photos` again with `s3_key` to register, or backend is notified via S3 event.

---

## Farm Overview & Needs Summary (Section 3)

### GET /farms/:id/overview
Auto-generated Farm Overview.
Response (200):
```json
{
  "farm": { "id", "name", "island", "settlement" },
  "map": { "boundary_geojson", "center_lat", "center_lng", "total_acres", "total_sq_ft" },
  "land_use": {
    "total_mapped_sq_ft": number,
    "areas": [ { "type", "area_sq_ft", "percent_of_mapped": number } ],
    "percent_cultivated": number,
    "percent_unused_potential": number,
    "percent_limited_unusable": number,
    "percent_infrastructure": number,
    "percent_unclassified": number
  },
  "production": { "status", "goal", "goal_description" },
  "resources": { "water_source", "water_reliability", "water_storage", "electricity", "soil_conditions", "land_prep_method", "equipment_access" },
  "challenges": [ { "constraint", "urgent_need", "barrier" } ],
  "urgent_need": "string|null",
  "features": [ { "type", "sub_type", "status", "description" } ],
  "generated_at": "ISO string"
}
```
Percentages calculated only from mapped areas, no double counting; unclassified shown where mapping incomplete.

### GET /farms/:id/needs
Farm Needs Summary.
Response (200):
```json
{
  "farm_id": "string",
  "main_limitations": [ "string" ],
  "immediate_need": "string|null",
  "underlying_barrier": "cost|access|skills|labor|other|null",
  "next_action": "string|null",
  "next_action_editable": true,
  "follow_up_status": "pending|in_progress|resolved|null",
  "staff_notes": "string|null"
}
```

### PUT /farms/:id/follow-up
Staff updates follow-up. Requires staff role.
Request: `{ "next_action": "string|null", "status": "pending|in_progress|resolved", "notes": "string|null" }`
Response (200): `{ "follow_up": { "id", "next_action", "status", "notes", "updated_at" } }`

---

## Farmer Feedback (Section 4)

### POST /farms/:id/feedback
Request:
```json
{
  "overview_usefulness": 1|2|3|4|5,
  "most_useful": "string|null",
  "unclear": "string|null",
  "incorrect": "string|null",
  "missing": "string|null",
  "top3_features": [ "string", ... ] (max 3),
  "interested_in_trials": boolean|null,
  "training_wanted": "string|null",
  "training_format": "in_person|online|video|printed|null",
  "willing_to_pay": boolean|null,
  "price_range": "<$10|$10-$25|$25-$50|$50-$100|$100+|null",
  "payment_value_explanation": "string|null",
  "anonymized_reporting_opt_in": boolean
}
```
Response (201): `{ "feedback": { "id", "created_at" } }`

---

## Staff Views & Export (Section 5)

### GET /farms
Staff-only. List all pilot farms with pagination and filters.
Query: `?page=1&limit=20&island=...&producer_type=...&follow_up_status=...`
Response (200):
```json
{
  "farms": [ { "id", "farm_name", "farmer_name", "phone", "island", "producer_type", "land_access",
               "mapped", "total_acres", "urgent_need", "follow_up_status", "created_at" } ],
  "meta": { "page", "limit", "total", "total_pages" }
}
```

### GET /export/farms
Staff-only. Export farm + feedback data.
Query: `?format=csv|json&include_pii=true|false`
Response (200): file download or JSON. PII excluded unless `include_pii=true` and staff-authorized.

---

## AI Routes

### POST /ai/chat
Onboarding assistant. Request: `{ "message": "string", "farm_id": "string|null", "context": "object|null" }`
Response: `{ "reply": "string", "suggestions": [ "string" ] }`

### POST /ai/analyze-photo
Request: `{ "photo_url": "string", "farm_id": "string" }`
Response: `{ "suggested_sub_type": "rockiness|flooding|poor_drainage|dry_soil|erosion|null", "confidence": number, "description": "string|null" }`

### POST /ai/summarize-feedback
Staff-only. Request: `{ "farm_ids": [ "string" ] }`
Response: `{ "themes": [ { "theme", "count", "example_quotes" } ] }`

### POST /ai/suggest-next-action
Request: `{ "farm_id": "string" }`
Response: `{ "suggested_next_action": "string", "reasoning": "string|null" }`

---

## Error Responses
```json
{ "error": "string", "code": "VALIDATION_ERROR|NOT_FOUND|UNAUTHORIZED|FORBIDDEN|RATE_LIMITED|SERVER_ERROR", "details": "object|null" }
```
Status codes: 400 validation, 401 unauthorized, 403 forbidden, 404 not found, 429 rate limited, 500 server error.
