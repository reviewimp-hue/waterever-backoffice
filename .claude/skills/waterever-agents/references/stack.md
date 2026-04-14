# Stack and environment variables

## Tech stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Agents | Python | 3.11 |
| Internal dashboard | Streamlit | latest |
| Backoffice + CRM | React | 18 |
| Backend API | Flask | 3.x |
| Database (demo) | CSV files | — |
| Database (production) | PostgreSQL | 15 |
| Hosting | Railway | — |
| AI | Claude API (Anthropic) | claude-sonnet-4-6 |
| Email | Gmail API | v1 |
| Lead generation | Google Maps Places API | v1 |
| Lead enrichment | ReceitaWS | v3 |
| Messaging | WhatsApp Business API | v20 |

---

## Environment variables

All credentials in `.env`. Never hardcode. Always use `os.environ.get("KEY")`.

```bash
# Anthropic
ANTHROPIC_API_KEY=

# Google Maps Places API
GOOGLE_MAPS_API_KEY=

# ReceitaWS
RECEITAWS_API_KEY=            # optional — free tier works without key

# Gmail API (OAuth2)
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
GMAIL_SENDER_ADDRESS=         # e.g. contato@waterever.com.br

# WhatsApp Business API
WHATSAPP_API_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=

# Database (production)
DATABASE_URL=                 # postgresql://user:pass@host:port/db

# Flask
FLASK_SECRET_KEY=
FLASK_ENV=development         # development | production
```

---

## API notes

### Google Maps Places API
- Endpoint: `https://maps.googleapis.com/maps/api/place/nearbysearch/json`
- Key params: `location`, `radius` (meters), `type`, `keyword`
- Pagination: use `next_page_token` — wait 2s before next call
- Rate limit: 100 QPS — use 2s pause between paginated calls
- Cost: $17/1000 requests — always filter with `min_rating` before saving

### ReceitaWS
- Base URL: `https://www.receitaws.com.br/v1/cnpj/{cnpj}`
- Free tier: 3 requests/minute — add 20s pause between calls in bulk
- CNPJ format: digits only, no dots/slashes (handle stripping in tool)
- Returns 404 for invalid CNPJ — handle gracefully: `enrichment_status: "partial"`

### Gmail API
- Auth: OAuth2 with offline access (refresh token)
- Scopes needed: `https://www.googleapis.com/auth/gmail.send` + `https://www.googleapis.com/auth/gmail.readonly`
- Daily send limit: 500 emails/day (standard Gmail)
- Setup: Google Cloud Console → enable Gmail API → OAuth credentials → generate refresh token

### WhatsApp Business API
- Webhook receives messages via POST to Flask endpoint
- Send via `https://graph.facebook.com/v20.0/{phone_number_id}/messages`
- Message types: text, template (for first contact), interactive
- 24h window rule: can only send free-form messages within 24h of last user message

---

## Running locally

```bash
# Install Python dependencies
pip install -r requirements.txt

# Install React dependencies
cd backoffice && npm install

# Copy and fill environment variables
cp .env.example .env

# Start Flask API (port 5000)
python api/app.py

# Start React backoffice (port 3000)
cd backoffice && npm start

# Start Streamlit dashboard (port 8501)
streamlit run app/main.py

# Run any agent
python agents/sales/lead_generation.py '{"city": "São Paulo", "radius_km": 5, "category": "academia"}'

# Run any tool
python tools/scrape_google_maps.py --city "São Paulo" --radius_km 5 --category academia
```

---

## Database schema (production — PostgreSQL)

Key tables:

```sql
-- Products
products (id, sku, name, size_ml, protein_g, cost, price, active)

-- Orders
orders (id, channel, sku_id, qty, unit_price, total, created_at)

-- Inventory
inventory (id, sku_id, batch_id, qty, cost, expiry_date, created_at)

-- Leads (CRM)
leads (id, name, cnpj, address, phone, email, google_rating,
       enrichment_status, company_status, lead_status, source,
       created_at, last_contact)

-- Email history
emails (id, lead_id, direction, subject, body, gmail_message_id, sent_at)

-- Team
team (id, name, role, dept, salary_fixed, salary_variable, started_at)
```
