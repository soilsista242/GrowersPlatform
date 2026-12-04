# Soil Sista — AI Integration Plan (Phase 1)

AI assists farmers and staff; it never auto-matches solutions or presents unverified conditions as confirmed. All AI outputs are suggestions requiring human confirmation.

## Provider
AWS Bedrock (Anthropic Claude) — keys/secrets managed server-side via AWS Secrets Manager; backend proxies all calls. Frontend never calls Bedrock directly.

## Use Cases

### 1. Onboarding Chat Assistant (`POST /ai/chat`)
- Helps farmers fill the onboarding form in plain language.
- Answers questions about fields (e.g., "what does land access mean?"), suggests valid options.
- Context: current partial farm record (non-PII fields).
- Output: plain-language reply + optional field-suggestion payload.

### 2. Photo Problem Analysis (`POST /ai/analyze-photo`)
- Analyzes uploaded farm photos for visible problems: rockiness, flooding, poor drainage, dry soil, erosion.
- Returns: suggested `sub_type`, confidence score (0–1), short description.
- Stored as `farm_feature.status = 'farmer_reported'` until a staff member verifies.
- Never shown as "verified" automatically.

### 3. Feedback Summarization (`POST /ai/summarize-feedback`)
- Aggregates pilot feedback into recurring themes (most useful features, unclear areas, payment willingness).
- Output: themes with counts and anonymized example quotes.
- Staff-only endpoint; used for pilot outcomes (Section 5).

### 4. Next-Action Draft (`POST /ai/suggest-next-action`)
- From a farm's challenges + barriers, drafts an editable `next_action` string.
- Staff reviews and edits before saving to `follow_up.next_action`.

## Guardrails
- No PII sent to AI unless necessary (farm name/island acceptable; contact details excluded from prompts).
- Confidence thresholds: below 0.6 → no suggestion, prompt farmer/staff manually.
- All AI-generated content labeled "AI suggestion — review before confirming."
- Human-in-the-loop: staff verify all AI-derived features and next actions.

## Rate Limits & Cost
- Per-request timeout 30s; retry with exponential backoff (max 3).
- Bedrock token budget monitored; pilot of 25 farms expected low volume.
