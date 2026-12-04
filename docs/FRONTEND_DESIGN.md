# Soil Sista — Frontend Design Expectations (Phase 1)

Single source of truth: `docs/API_SPEC.md` (all request/response shapes) + `docs/USER_FLOWS.md` (all 4 user flows A–D) + `docs/ARCHITECTURE.md` (service boundaries, security).

## Design Principles

1. **Optional everything except name + phone** — All farmer-writable fields are optional per API spec. Unknown answers never block onboarding. Farmer can stop at essential info (`mapped=false`) and return later.
2. **Mobile-first** — Farmers may complete onboarding on phones in the field. Touch-friendly map controls, large tap targets.
3. **Progressive disclosure** — Essential info first (5 min), mapping second (optional). Never show all fields at once.
4. **Offline-tolerant** — Map tiles cached; form data persisted to localStorage before submission; retry on network failure.
5. **No public farm data** — Boundaries, photos, contact details never visible to unauthenticated users. Anonymized reporting opt-in respected.

## Tech Stack (existing boilerplate)

| Layer | Technology |
|-------|------------|
| Framework | Next.js 14 App Router |
| Styling | Tailwind CSS |
| Language | TypeScript |
| Maps | Leaflet + react-leaflet + Esri World Imagery |
| Forms | React Hook Form + Zod (schemas from `@soilsista/shared`) |
| HTTP | Fetch with HttpOnly cookie handling |
| State | URL search params + React state + localStorage cache |
| Icons | Lucide React |

## API Client

Base URL: `https://api.soilsista.org/api` (from `docs/API_SPEC.md` line 3)

- All requests send `Authorization: Bearer <access_token>` OR rely on HttpOnly cookies set by backend
- Cookies: `access_token` (path `/`), `refresh_token` (path `/auth/refresh`)
- 401 → clear cookies, redirect to login
- 403 → show "Not authorized" message
- 429 → show rate-limit retry message
- 500 → show generic error, offer retry

Type safety: Import Zod schemas from `@soilsista/shared` for request validation and response parsing.

## Page Specifications

Each page maps to a user flow step and API endpoint.

### 1. Welcome / Onboarding Entry
- **Route:** `/`
- **Flow:** A Step 1 (public, no account required)
- **Purpose:** Explain purpose (~1 min), data protection notice, anonymized reporting opt-in checkbox
- **Actions:** "Start onboarding" → creates anonymous session, stores in localStorage
- **API:** None (pre-auth)

### 2. Farmer & Site Details
- **Route:** `/onboarding/farmer-details`
- **Flow:** A Step 2 (Section 1)
- **API:** `POST /farms` (creates farm + updates user profile)
- **Fields:** farmer_name (required), phone (required), email, whatsapp_pref, age_range, farm_name, island, settlement, producer_type, land_access
- **Validation:** Zod `CreateFarmSchema` from `@soilsista/shared`
- **Next:** Goals & production OR "Save & finish" (essential only, mapped=false)

### 3. Goals & Production
- **Route:** `/onboarding/goals`
- **Flow:** A Step 3 (Section 1)
- **API:** `PUT /farms/:id` (partial update)
- **Fields:** goal, goal_description, production_status
- **Conditional:** goal_description shown only when goal is set

### 4. Resources
- **Route:** `/onboarding/resources`
- **Flow:** A Step 4 (Section 1)
- **API:** `PUT /farms/:id` (partial update)
- **Fields:** water_source, water_reliability, water_storage, electricity, soil_conditions, soil_test_pdf (optional upload), land_prep_method, equipment_access
- **Optional:** soil test PDF upload → S3 presigned URL via `POST /farms/:id/photos`

### 5. Challenges
- **Route:** `/onboarding/challenges`
- **Flow:** A Step 5 (Section 1)
- **API:** `PUT /farms/:id` (partial update)
- **Fields:** constraint (top 3), urgent_need, barrier (cost/access/skills/labor/other)
- **UI:** Multi-select for constraints, single select for barrier, text for urgent need

### 6. Save Essential Info (branch point)
- **Route:** `/onboarding/summary`
- **Flow:** A Step 6 (Section 1)
- **API:** `GET /farms/:id/overview` (no map data yet)
- **Show:** Farm Overview from essential info only
- **Options:** "Continue to mapping" OR "Finish for now" (mapped=false, can return later)

### 7. Locate Farm (Map)
- **Route:** `/mapping/locate`
- **Flow:** A Step 7 (Section 2)
- **Map:** Leaflet + Esri World Imagery satellite basemap
- **Actions:** Search by address/island/settlement, use GPS, draw/edit property boundary polygon
- **API:** `POST /farms/:id/boundary` (GeoJSON Polygon, total_acres, total_sq_ft, center_lat/lng, estimated_size)
- **Calculated:** System computes total acres/sq ft from drawn polygon

### 8. Classify Land-Use Areas
- **Route:** `/mapping/areas`
- **Flow:** A Step 8 (Section 2)
- **Map:** Same Leaflet map with existing boundary
- **Actions:** Draw non-overlapping polygons: cultivated, unused_potential, limited_unusable, infrastructure, unclassified
- **API:** `POST /farms/:id/areas` (array of {type, area_sq_ft, geojson})
- **Display:** Percentages auto-computed server-side, shown in UI

### 9. Mark Features & Problems
- **Route:** `/mapping/features`
- **Flow:** A Step 9 (Section 2)
- **Map:** Points on the map
- **Feature types:** water, electricity, equipment, access, soil_sampling, problem
- **Problem sub-types:** rockiness, flooding, poor_drainage, dry_soil, erosion
- **Status:** farmer_reported (default), staff_observed, verified
- **Photos:** Optional photo upload per feature
- **API:** `POST /farms/:id/features` + `POST /farms/:id/photos` (initiate + register)

### 10. Review & Save (Farm Overview + Needs)
- **Route:** `/farms/:id`
- **Flow:** A Step 10 (Section 3)
- **API:** `GET /farms/:id` (full record) + `GET /farms/:id/overview` + `GET /farms/:id/needs`
- **Display:** Complete Farm Overview + Farm Needs Summary
- **Editable:** Next action is editable (staff can also edit)
- **Actions:** "Edit any section", "Submit feedback"

### 11. Farmer Feedback
- **Route:** `/farms/:id/feedback`
- **Flow:** B (Section 4)
- **API:** `POST /farms/:id/feedback`
- **Fields:** overview_usefulness (1-5), most_useful, unclear, incorrect, missing, top3_features (max 3), interested_in_trials, training_wanted, training_format, willing_to_pay, price_range, payment_value_explanation, anonymized_reporting_opt_in

### 12. Staff Dashboard
- **Route:** `/staff`
- **Flow:** C Step 1 (Section 5)
- **Auth:** Staff role required
- **API:** `GET /farms` (pagination + filters: island, producer_type, follow_up_status)
- **Display:** Table of all 25 pilot farms (farm name, farmer, island, producer type, mapped status, total acres, urgent need, follow-up status)
- **Actions:** Click farm → detail view

### 13. Staff Farm Detail
- **Route:** `/staff/farms/:id`
- **Flow:** C Step 2 (Section 5)
- **Auth:** Staff role required
- **API:** `GET /farms/:id` (full record with all nested data)
- **Display:** Map, land-use breakdown, features, photos, feedback, needs summary

### 14. Staff Follow-Up Update
- **Route:** `/staff/farms/:id/follow-up`
- **Flow:** C Step 3 (Section 5)
- **Auth:** Staff role required
- **API:** `PUT /farms/:id/follow-up`
- **Fields:** next_action, status (pending/in_progress/resolved), notes

### 15. Export
- **Route:** `/staff/export`
- **Flow:** C Step 4 (Section 5)
- **Auth:** Staff role required
- **API:** `GET /export/farms?format=csv|json&include_pii=true|false`
- **PII toggle:** Default false. When true, includes farmer_id, contact details. Requires staff authorization.
- **Download:** CSV or JSON file

### 16. AI Feedback Themes
- **Route:** `/staff/insights`
- **Flow:** C Step 5 (Section 5)
- **Auth:** Staff role required
- **API:** `POST /ai/summarize-feedback` (farm_ids array)
- **Display:** Themes with counts and anonymized example quotes

### 17. AI Chat (Onboarding Assistant)
- **Route:** Available as floating widget on onboarding pages
- **Flow:** AI section
- **API:** `POST /ai/chat`
- **Fields:** message, farm_id (optional), context (optional)
- **Response:** reply text + suggestions array

### 18. AI Photo Analysis
- **Route:** Available when marking problem features on map
- **Flow:** AI section
- **API:** `POST /ai/analyze-photo`
- **Fields:** photo_url, farm_id
- **Response:** suggested_sub_type, confidence, description

### 19. AI Suggest Next Action
- **Route:** Available on farm detail / needs summary
- **Flow:** AI section
- **API:** `POST /ai/suggest-next-action`
- **Fields:** farm_id
- **Response:** suggested_next_action, reasoning

## Component Library Expectations

### Shared Components
- **FormField** — label, input, error message, helper text
- **SelectField** — searchable dropdown with Zod enum options
- **CheckboxField** — boolean with label
- **MultiSelectField** — tag-style selection for constraints, top3_features
- **MapContainer** — Leaflet map with Esri basemap, draw controls, feature markers
- **PhotoUpload** — drag-drop or click, shows preview, handles presigned URL flow
- **LoadingSpinner** — page-level and inline
- **ErrorBoundary** — catches and displays API errors
- **AuthGuard** — redirects to login if not authenticated
- **StaffGuard** — redirects if not staff/admin role

### Layout Components
- **AppLayout** — sidebar navigation (staff) or top nav (farmer)
- **PageHeader** — title, breadcrumb, actions
- **FarmCard** — summary card for farm list
- **OverviewPanel** — Farm Overview display (map + stats + land use)
- **NeedsPanel** — Farm Needs Summary with editable next action

## State Management

- **Form data:** React Hook Form with Zod validation schemas
- **Draft persistence:** localStorage auto-save on every field change, keyed by farm ID + step
- **Auth state:** HttpOnly cookies (no JS access), checked via `GET /auth/me` on app load
- **Map state:** Leaflet map instance, drawn layers, selected feature
- **Server state:** Fetch with SWR or React Query (optional, not required for Phase 1)

## Auth Flow

1. **Register:** `POST /auth/register` → sets HttpOnly cookies → redirect to onboarding
2. **Login:** `POST /auth/login` → sets HttpOnly cookies → redirect to dashboard
3. **Session check:** `GET /auth/me` on app load → if 401, show login
4. **Logout:** `POST /auth/logout` → clears cookies → redirect to welcome
5. **Token refresh:** `POST /auth/refresh` (called automatically on 401 with expired access token)

## Map Integration (Leaflet + Esri World Imagery)

```javascript
// Basemap: Esri World Imagery (satellite)
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Esri',
  maxZoom: 19
})

// Draw controls: Leaflet.draw for polygons (boundary, areas) and points (features)
// GeoJSON output matches API spec: Polygon for boundary/areas, Point for features
```

## Styling & Design System

- **Colors:** Tailwind palette — primary: green-600 (farming), secondary: slate-600, accent: amber-500 (urgent needs)
- **Typography:** Sans-serif, system fonts
- **Spacing:** Tailwind spacing scale (4, 8, 12, 16, 20, 24, 32, 48)
- **Border radius:** 0.5rem (rounded-lg)
- **Shadows:** subtle elevation for cards
- **Responsive:** Mobile-first, breakpoints at 640px, 768px, 1024px

## Error Handling

| Status | UI Response |
|--------|-------------|
| 400 | Show field-level validation errors from Zod |
| 401 | Clear cookies, redirect to login |
| 403 | Show "Not authorized for this action" |
| 404 | Show "Farm not found" |
| 429 | Show "Too many requests, try again in X seconds" |
| 500 | Show "Something went wrong", offer retry |

## Loading States

- Page-level skeleton for farm detail pages
- Inline spinner for form submissions
- Map tiles show loading indicator
- Button disabled state during submission

## Accessibility

- All form fields have associated `<label>`
- Color contrast meets WCAG AA
- Keyboard navigable (Tab order logical)
- Map has keyboard controls
- Focus visible on interactive elements

## Testing Expectations

- Unit tests for form validation (Zod schemas)
- Component tests for critical paths (farm creation, feedback submission)
- No backend dependency in frontend tests (mock API responses)

## What's NOT in Scope for Phase 1

- User registration beyond farmer/staff roles
- Password reset flow
- Email verification
- Real-time chat/notifications
- Mobile app (web only)
- Advanced map features (measurement tools, layer toggles beyond basemap)
- Multi-language support

## Immediate Next Steps for Frontend

1. Install dependencies: `react-leaflet`, `leaflet`, `react-hook-form`, `@hookform/resolvers`, `lucide-react`
2. Create API client wrapper (`packages/frontend/lib/api.ts` already exists — extend it)
3. Create Zod validation resolvers importing from `@soilsista/shared`
4. Build pages 1-6 (onboarding flow) first
5. Build map pages 7-10
6. Build feedback page 11
7. Build staff pages 12-16
8. Add AI widget pages 17-19
9. Add tests
10. Deploy to Vercel or ECS (per docs/DEPLOYMENT.md)
