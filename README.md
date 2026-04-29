# waterever-agents

> An AI agent system built on the WAT Framework to automate the operations of Water Ever — a premium functional hydration brand positioned in the **quiet luxury** territory.

---

## What is this?

Water Ever produces flavored water with a touch of protein (269ml), positioned as an object of desire — not a sports supplement, not a wellness drink. The brand occupies the space between premium water, functional drink, and quiet luxury lifestyle.

The brand operates D2C and B2B across WhatsApp Business, Instagram Shop, TikTok Shop, E-commerce, and B2B accounts — premium pilates studios, yoga studios, specialty cafés, natural product stores, and wellness spaces.

Managing sales, inventory, finance, marketing, and HR across multiple channels — with a small team — generates more operational complexity than manual processes can handle efficiently.

This project replaces those manual processes with a network of AI agents, each responsible for a specific business function. A React backoffice provides full operational visibility and control across all departments.

---

## The WAT Framework

**WAT** stands for **Workflows · Agents · Tools** — an internal framework for structuring departmental AI automation.

```
Workflows   →   Markdown SOPs that define what happens, in what order,
                and under what conditions — written in plain language

Agents      →   The AI reasoning layer that reads workflows, makes
                decisions, and invokes tools in the correct sequence

Tools       →   Python scripts that do the actual work — API calls,
                data transforms, file ops, DB queries — deterministic
                and testable
```

Each department owns its agents and workflows. Agents invoke tools to execute. When AI handles every step directly, a 5-step process at 90% accuracy per step yields only 59% overall success. By offloading execution to deterministic tools, agents stay focused on reasoning — where they excel.

---

## Project structure

```
waterever-agents/
├── CLAUDE.md                       ← Claude Code project briefing — loaded every session
├── README.md
├── .env                            ← never commit this
├── .env.example
├── requirements.txt
├── config/
│   └── company.yaml                ← single source of truth for company settings
│
├── .claude/
│   └── skills/
│       └── waterever-agents/       ← project skill (auto-loaded)
│           ├── SKILL.md
│           ├── references/
│           └── scripts/
│
├── app/                            # Streamlit internal dashboard
│   ├── main.py
│   └── pages/
│       ├── finance.py
│       ├── sales.py
│       ├── marketing.py
│       ├── supply_chain.py
│       └── hr.py
│
├── backoffice/                     # React web app — 9 modules
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Finance.jsx
│   │   │   ├── SalesCRM.jsx
│   │   │   ├── Customers.jsx       # B2B + D2C tabs
│   │   │   ├── WhatsAppInbox.jsx   # 3-column: list, chat, profile
│   │   │   ├── Marketing.jsx       # Calendar, campaigns, approval queue
│   │   │   ├── SupplyChain.jsx     # Inventory, POs, agent log
│   │   │   ├── HR.jsx
│   │   │   └── Settings.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx          # Sidebar + TopBar
│   │   │   ├── AgentFeed.jsx       # Activity feed across departments
│   │   │   ├── AgentLogTable.jsx   # Per-department execution log
│   │   │   └── ApprovalCard.jsx    # Human approval for agent outputs
│   │   └── api/
│   └── package.json
│
├── api/                            # Flask backend (port 5002)
│   ├── app.py
│   └── routes/
│       ├── leads.py                # POST /api/leads/generate, GET /api/leads
│       ├── crm.py                  # GET /api/crm, PATCH /api/crm/:id/status
│       └── whatsapp.py             # send, broadcast, webhook, conversations
│
├── agents/                         # WAT core — one folder per department
│   ├── finance/
│   │   ├── cogs_tracker.py
│   │   ├── revenue_consolidator.py
│   │   ├── pl_report.py
│   │   └── cashflow_projection.py
│   │
│   ├── sales/
│   │   ├── lead_generation.py
│   │   ├── lead_enrichment.py
│   │   ├── email_outreach.py
│   │   ├── contact_form_responder.py
│   │   ├── whatsapp_inbox.py
│   │   ├── lead_qualifier.py
│   │   ├── order_tracker.py
│   │   └── b2b_prospecting.py
│   │
│   ├── marketing/
│   │   ├── instagram_caption.py
│   │   ├── tiktok_script.py
│   │   ├── whatsapp_campaign.py
│   │   ├── content_calendar.py
│   │   └── performance_report.py
│   │
│   ├── supply_chain/
│   │   ├── supplier_directory.py
│   │   ├── purchase_order.py
│   │   ├── supplier_tracker.py
│   │   ├── production_scheduler.py
│   │   ├── batch_controller.py
│   │   ├── copacker_log.py
│   │   ├── inventory_tracker.py
│   │   ├── low_stock_alert.py
│   │   ├── dispatch_log.py
│   │   └── expiry_monitor.py
│   │
│   └── hr/
│       ├── team_directory.py
│       ├── performance_review.py
│       ├── payroll_summary.py
│       └── onboarding_checklist.py
│
├── tools/                          # Shared Python scripts
│   ├── load_config.py              # Loads config/company.yaml
│   ├── scrape_google_maps.py       # Google Maps Places API — multi-city, multi-category
│   ├── fetch_receitaws.py          # CNPJ enrichment via ReceitaWS
│   ├── enrich_lead.py              # Merges Maps + ReceitaWS data
│   ├── save_lead.py                # Persists to data/leads.csv
│   └── send_whatsapp.py            # WhatsApp Business API — text, template, broadcast
│
├── data/                           # Demo CSV data
│   ├── products.csv
│   ├── orders.csv
│   ├── inventory.csv
│   ├── customers.csv
│   ├── leads.csv
│   ├── team.csv
│   └── whatsapp_conversations.csv
│
├── workflows/                      # Scheduled multi-agent sequences
│   ├── daily_finance.py
│   ├── weekly_marketing.py
│   └── b2b_lead_generation.py
│
└── docs/
    ├── brand-context.md            # Design system, tone of voice, palette
    ├── architecture.png
    └── wat_framework.md
```

---

## Agents (31 total)

| Department | Agent | Function |
|------------|-------|----------|
| Finance | `cogs_tracker` | Weighted average cost per SKU across batches |
| Finance | `revenue_consolidator` | Unified revenue view across D2C and B2B |
| Finance | `pl_report` | Automated monthly profit and loss report |
| Finance | `cashflow_projection` | Rolling 30/60/90-day cash flow projection |
| Sales | `lead_generation` | Scrapes Google Maps via Places API — multi-city, multi-category |
| Sales | `lead_enrichment` | Enriches raw leads with company data via ReceitaWS |
| Sales | `email_outreach` | Sends personalized cold emails to B2B leads via Gmail API |
| Sales | `contact_form_responder` | Reads contact form submissions and drafts Gmail replies |
| Sales | `whatsapp_inbox` | Captures and logs WhatsApp Business messages |
| Sales | `lead_qualifier` | Classifies leads and routes to D2C or B2B flow |
| Sales | `order_tracker` | Unified order status across all five channels |
| Sales | `b2b_prospecting` | Generates personalized B2B outreach messages |
| Marketing | `instagram_caption` | Creates on-brand captions per SKU and objective |
| Marketing | `tiktok_script` | Short-form video scripts for TikTok Shop |
| Marketing | `whatsapp_campaign` | Builds broadcast campaign messages by segment |
| Marketing | `content_calendar` | Generates weekly content plan across channels |
| Marketing | `performance_report` | Summarizes reach, engagement, and conversions |
| Supply Chain | `supplier_directory` | Manages supplier contacts, lead times, MOQ, and payment terms |
| Supply Chain | `purchase_order` | Generates purchase orders based on stock levels |
| Supply Chain | `supplier_tracker` | Tracks open POs, expected delivery dates, and flags delays |
| Supply Chain | `production_scheduler` | Schedules copacker production runs by SKU and batch size |
| Supply Chain | `batch_controller` | Tracks each batch from production order through QC to stock entry |
| Supply Chain | `copacker_log` | Historical record of all production runs — yield, rejections, cost |
| Supply Chain | `inventory_tracker` | Real-time stock levels per SKU and batch |
| Supply Chain | `low_stock_alert` | Triggers reorder notification by threshold |
| Supply Chain | `dispatch_log` | Logs shipments and carrier info per order |
| Supply Chain | `expiry_monitor` | Tracks batch shelf life and flags at-risk stock |
| HR | `team_directory` | Manages team roles, contacts, and org structure |
| HR | `performance_review` | Generates structured quarterly reviews |
| HR | `payroll_summary` | Consolidates fixed and variable compensation |
| HR | `onboarding_checklist` | Automates new hire onboarding tasks |

---

## Products (SKUs)

| SKU | Name | Size | Protein |
|-----|------|------|---------|
| WE-001 | Noir Citrus | 269ml | 35g |
| WE-002 | Pure Mineral | 269ml | 35g |
| WE-003 | Soft Bergamot | 269ml | 35g |

---

## Backoffice observability

Every agent execution is logged and visible in the backoffice:

- **Dashboard** — global agent activity feed + pending approvals panel
- **Per-module Agent Log** — filter by agent, status (success/warning/failed/pending), view input/output details
- **Marketing Approval Queue** — AI-generated content waits for human review before publishing
- **Supply Chain Agent Log** — inventory alerts, production runs, supplier checks

High-risk agent actions (sending emails, creating POs, publishing content) require human approval before execution.

---

## Stack

| Layer | Technology |
|-------|------------|
| Agents | Python 3.11 |
| Internal dashboard | Streamlit |
| Backoffice | React 18 + Lucide + Recharts |
| Backend API | Flask 3.x (port 5002) |
| Data | CSV (demo) → PostgreSQL (production) |
| Hosting | Railway (API + DB) + Hostinger (React) |
| AI | Claude API — claude-sonnet-4-6 |
| Messaging | WhatsApp Business API |
| Email | Gmail API OAuth2 |
| Lead generation | Google Maps Places API |
| Lead enrichment | ReceitaWS (free) |

---

## Setup

```bash
# Clone the repo
git clone https://github.com/your-username/waterever-agents.git
cd waterever-agents

# Install Python dependencies
pip install -r requirements.txt

# Install React dependencies
cd backoffice && npm install && cd ..

# Configure environment
cp .env.example .env
# Edit .env and add your API keys — never commit .env

# Run Flask API
python api/app.py

# Run React backoffice (new terminal)
cd backoffice && npm start

# Run Streamlit dashboard (new terminal)
streamlit run app/main.py
```

---

## About

Built with the WAT Framework — a pattern for building departmental AI agent systems for small and mid-size operators with physical products.

Engineering copilot: Claude Code + Antigravity.
Design: Google Stitch → Antigravity.

*This repository uses fictional data for demonstration purposes.*
