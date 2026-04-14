# Architecture reference

## Full folder structure

```
waterever-agents/
├── SKILL.md                        ← project skill (this system)
├── README.md
├── .env.example
├── requirements.txt
│
├── app/                            # Streamlit — internal KPI dashboard
│   ├── main.py
│   └── pages/
│       ├── finance.py
│       ├── sales.py
│       ├── marketing.py
│       ├── supply_chain.py
│       └── hr.py
│
├── backoffice/                     # React — lead generation + CRM
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LeadGeneration.jsx  # Form: city, state, radius, category
│   │   │   ├── LeadResults.jsx     # Enriched leads table + import selection
│   │   │   └── CRM.jsx             # Lead records, status, email history
│   │   ├── components/
│   │   └── api/                    # Calls to Flask backend
│   └── package.json
│
├── api/                            # Flask backend — bridges backoffice → agents
│   ├── app.py
│   └── routes/
│       ├── leads.py                # POST /leads/generate, GET /leads, POST /leads/import
│       └── crm.py                  # GET /crm, PATCH /crm/:id/status
│
├── agents/                         # WAT reasoning layer
│   ├── finance/
│   │   ├── cogs_tracker.py
│   │   ├── revenue_consolidator.py
│   │   ├── pl_report.py
│   │   └── cashflow_projection.py
│   ├── sales/
│   │   ├── lead_generation.py      # Google Maps Places API
│   │   ├── lead_enrichment.py      # ReceitaWS + other sources
│   │   ├── email_outreach.py       # Gmail API cold outreach
│   │   ├── contact_form_responder.py # Gmail inbox monitor + reply drafter
│   │   ├── whatsapp_inbox.py
│   │   ├── lead_qualifier.py
│   │   ├── order_tracker.py
│   │   └── b2b_prospecting.py
│   ├── marketing/
│   │   ├── instagram_caption.py
│   │   ├── tiktok_script.py
│   │   ├── whatsapp_campaign.py
│   │   ├── content_calendar.py
│   │   └── performance_report.py
│   ├── supply_chain/
│   │   ├── inventory_tracker.py
│   │   ├── low_stock_alert.py
│   │   ├── dispatch_log.py
│   │   └── expiry_monitor.py
│   └── hr/
│       ├── team_directory.py
│       ├── performance_review.py
│       ├── payroll_summary.py
│       └── onboarding_checklist.py
│
├── tools/                          # WAT execution layer — shared Python scripts
│   ├── load_orders.py
│   ├── load_inventory.py
│   ├── calculate_cogs.py
│   ├── scrape_google_maps.py
│   ├── fetch_receitaws.py
│   ├── enrich_lead.py
│   ├── save_lead.py
│   ├── send_email.py
│   ├── read_gmail_inbox.py
│   ├── send_whatsapp.py
│   ├── write_output.py
│   └── log_execution.py
│
├── workflows/                      # WAT instruction layer — Markdown SOPs
│   ├── finance/
│   │   ├── daily_cogs_reconciliation.md
│   │   └── monthly_pl_report.md
│   ├── sales/
│   │   ├── b2b_lead_generation.md
│   │   ├── b2b_email_outreach.md
│   │   ├── contact_form_response.md
│   │   ├── whatsapp_lead_qualification.md
│   │   └── b2b_gym_outreach.md
│   ├── marketing/
│   │   ├── weekly_content_calendar.md
│   │   └── tiktok_script_generation.md
│   ├── supply_chain/
│   │   ├── inventory_reorder_check.md
│   │   └── expiry_batch_monitor.md
│   └── hr/
│       └── monthly_payroll_summary.md
│
├── data/                           # Demo data (CSV) — PostgreSQL in production
│   ├── products.csv
│   ├── orders.csv
│   ├── inventory.csv
│   ├── customers.csv
│   ├── leads.csv
│   └── team.csv
│
├── .tmp/                           # Temporary files — regenerable, disposable
└── docs/
    ├── architecture.svg
    └── wat_framework.md
```

## Products (SKUs)

| SKU | Name | Size | Protein |
|-----|------|------|---------|
| WE-001 | Tropical Mango | 269ml | 15g whey |
| WE-002 | Berry Blast | 269ml | 15g whey |
| WE-003 | Citrus Mint | 269ml | 15g whey |

## Sales channels

WhatsApp Business · Instagram Shop · TikTok Shop · E-commerce · B2B (gyms and distributors)

## Fictional demo context

- 8-person team · 3 roles
- R$85k/month · ~600 orders/month
- 12 gym accounts · 2 distributors
- 25 agents across 5 departments
