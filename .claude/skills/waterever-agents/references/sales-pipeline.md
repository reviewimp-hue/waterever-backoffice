# Sales pipeline

## Full pipeline

```
lead_generation  →  lead_enrichment  →  lead_qualifier  →  b2b_prospecting
(finds leads)       (enriches data)     (scores + routes)   (writes outreach)
                                               ↓
                                    email_outreach        contact_form_responder
                                    (sends via Gmail)     (replies via Gmail)
```

---

## Lead generation — Google Maps Places API

**Tool:** `tools/scrape_google_maps.py`
**Agent:** `agents/sales/lead_generation.py`
**SOP:** `workflows/sales/b2b_lead_generation.md`

```python
# Tool signature
def scrape_google_maps(
    city: str,
    state: str,
    radius_km: int,
    category: str,          # e.g. "academia", "crossfit", "pilates"
    min_rating: float = 3.5
) -> list[dict]
# Returns: [{name, address, phone, place_id, rating, lat, lng}]
```

**Edge cases:**
- Places API rate limit → pause 2s, retry once, log if still fails
- No phone number → flag `contact_missing: true`, do not discard
- Rating below threshold → skip, do not save
- Duplicate place_id → deduplicate before saving

**Backoffice trigger:** `POST /api/leads/generate` with `{city, state, radius_km, category}`

---

## Lead enrichment — ReceitaWS

**Tool:** `tools/fetch_receitaws.py` + `tools/enrich_lead.py`
**Agent:** `agents/sales/lead_enrichment.py`
**SOP:** `workflows/sales/b2b_lead_generation.md` (same SOP, step 2)

```python
# Tool signature
def fetch_receitaws(cnpj: str) -> dict
# Returns: {company_name, cnpj, address, phone, email,
#           size, registration_date, status}

def enrich_lead(place_data: dict, company_data: dict) -> dict
# Returns merged lead record with enrichment_status: "full" | "partial"
```

**Edge cases:**
- CNPJ not found → `enrichment_status: "partial"`, save anyway
- ReceitaWS timeout → retry once after 3s, log failure
- Company status "inapta" → flag `company_status: "inactive"`, keep record

---

## Email outreach — Gmail API

**Tool:** `tools/send_email.py`
**Agent:** `agents/sales/email_outreach.py`
**SOP:** `workflows/sales/b2b_email_outreach.md`

```python
# Tool signature
def send_email(
    to: str,
    subject: str,
    body: str,              # plain text or HTML
    from_name: str = "Water Ever"
) -> dict
# Returns: {message_id, status, timestamp}
```

**Gmail OAuth setup:**
- Credentials stored as `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET` in `.env`
- Token stored as `GMAIL_REFRESH_TOKEN` in `.env`
- Scope required: `gmail.send` + `gmail.readonly`
- Never store token in code — always `.env`

**Agent behavior:**
1. Read SOP — confirms parameters and constraints
2. Load leads with `status: "new"` from data layer
3. For each lead, generate personalized email using company data
4. Call `tools/send_email.py`
5. Update lead status to `"contacted"` in data layer
6. Log sent email to CRM record

**Edge cases:**
- Invalid email address → skip, flag `email_invalid: true`
- Gmail rate limit (500/day) → pause, resume next day, log count
- Bounce detected → flag `email_bounced: true`, update status

---

## Contact form responder — Gmail inbox

**Tool:** `tools/read_gmail_inbox.py`
**Agent:** `agents/sales/contact_form_responder.py`
**SOP:** `workflows/sales/contact_form_response.md`

```python
# Tool signature
def read_gmail_inbox(
    label: str = "INBOX",
    unread_only: bool = True,
    max_results: int = 20
) -> list[dict]
# Returns: [{message_id, from, subject, body, timestamp}]
```

**Agent behavior:**
1. Read unread emails from Gmail inbox
2. Filter for emails from website contact form (by sender domain or subject pattern)
3. For each contact form email, draft a contextual reply
4. Queue reply for human review — do NOT send automatically
5. Log inbound email to CRM record (create new lead if not found)

**Important:** Contact form replies are always queued, never auto-sent.
Human reviews and approves before sending.

---

## CRM data model

```python
{
    "id": "uuid",
    "name": "str",
    "cnpj": "str | None",
    "address": "str",
    "phone": "str | None",
    "email": "str | None",
    "google_rating": "float | None",
    "enrichment_status": "full | partial | none",
    "company_status": "active | inactive | unknown",
    "lead_status": "new | contacted | replied | qualified | closed",
    "source": "google_maps | contact_form | manual",
    "contact_missing": "bool",
    "email_invalid": "bool",
    "email_bounced": "bool",
    "created_at": "ISO datetime",
    "last_contact": "ISO datetime | None",
    "email_history": [
        {
            "direction": "sent | received",
            "subject": "str",
            "body": "str",
            "timestamp": "ISO datetime"
        }
    ]
}
```

---

## Backoffice API routes

| Method | Route | Agent triggered | Description |
|--------|-------|-----------------|-------------|
| POST | `/api/leads/generate` | `lead_generation` → `lead_enrichment` | Run lead gen campaign |
| GET | `/api/leads` | — | List generated leads |
| POST | `/api/leads/import` | — | Import selected leads to CRM |
| GET | `/api/crm` | — | List all CRM records |
| PATCH | `/api/crm/:id/status` | — | Update lead status |
| POST | `/api/crm/:id/email` | `email_outreach` | Send email to specific lead |
