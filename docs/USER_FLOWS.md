# Soil Sista — User Flows (Phase 1)

## Flow A: Farmer Onboarding (1–5 min essential, mapping later)

**Entry:** Farmer opens the public onboarding page (no account required to start).

1. **Welcome screen** — explains purpose (~1 min), data protection notice, anonymized reporting opt-in checkbox.
2. **Farmer & site details** — name, phone, email, WhatsApp preference, optional age range, farm name, island/settlement, producer type, land access. [Section 1]
3. **Goals & production** — goal (start/expand/increase yield/increase sales/other), description, current production status. [Section 1]
4. **Resources** — water source/reliability/storage, electricity, soil conditions (optional), soil test PDF upload (optional), land prep method, equipment access. Unknown answers may be skipped. [Section 1]
5. **Challenges** — top three constraints, most urgent need, barrier (cost/access/skills/labor/other). [Section 1]
6. **Save essential info** → farm record created; `mapped=false`. Farmer can stop here (essential registration complete) or continue to mapping.

**Branch: Skip mapping** → Farm Overview generated from essential info only (no map/percentages). Farmer shown Needs Summary with editable next action. Can return later to map.

**Branch: Continue to mapping:**
7. **Locate farm** — search satellite map by address/island/settlement or use GPS. Draw/edit property boundary polygon. System calculates total acres/sq ft. Option to mark "estimated size" if mapping unfinished. [Section 2]
8. **Classify land-use areas** — draw non-overlapping polygons: cultivated, unused/potentially cultivable, limited/unusable, infrastructure/animals/access. Unclassified land shown where incomplete. Percentages auto-computed. [Section 2]
9. **Mark features & problems** — place points for water/irrigation, electricity, equipment, access, soil-sampling; mark problem areas (rockiness, flooding, poor drainage, dry soil, erosion). Attach optional photos. Each issue tagged farmer_reported (default), staff_observed, or verified. [Section 2]
10. **Review & save** → Farm Overview + Farm Needs Summary displayed immediately. [Section 3]

**Flow A end:** Farmer can edit any section later; record remains access-controlled (farmer-owned).

---

## Flow B: Farmer Review & Feedback (Section 4)

After viewing Farm Overview:
1. Rate usefulness 1–5.
2. Free text: most useful, unclear, incorrect, missing.
3. Select up to three features they'd value most.
4. Trials interest (yes/no), training wanted + format.
5. Willingness to pay + monthly price range + what would make it worth paying.
6. Submit → feedback stored linked to farm.

---

## Flow C: Soil Sista Staff (Section 5)

**Login** → staff dashboard:
1. View all 25 pilot farms in a table (farm name, farmer, island, producer type, mapped status, total acres, urgent need, follow-up status).
2. Click a farm → full record, map, land-use breakdown, features, photos, feedback, needs summary.
3. Update next action + follow-up status (pending/in_progress/resolved) + staff notes.
4. Export farm/feedback data (CSV/JSON), with PII toggle.
5. View AI-generated feedback theme summary (pilot-level insights).

---

## Flow D: Account / Data Protection

- Farmer can request edit/correction of their information at any time.
- Boundaries, photos, contact details never public.
- Anonymized reporting opt-in respected in exports and analytics.
