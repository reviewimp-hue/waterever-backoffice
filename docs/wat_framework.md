# WAT Framework

> A lightweight pattern for building departmental AI agent systems in small and mid-size operations.

---

## Overview

**WAT** stands for **Workflows · Agents · Tools** — three layers that together define how AI automation is structured across a business.

The framework was designed around a core constraint: most small operators don't have engineering teams. They have business logic, operational knowledge, and repetitive processes that consume time without creating value. WAT gives that knowledge a structure so it can be delegated to AI agents.

```
┌─────────────────────────────────────────────────────────┐
│                      WORKFLOWS                          │
│   Markdown SOPs — the instructions that define intent,  │
│   sequence, inputs, outputs, and edge cases             │
├─────────────────────────────────────────────────────────┤
│                       AGENTS                            │
│   The AI reasoning layer — reads workflows, decides     │
│   which tools to invoke, and coordinates execution      │
├─────────────────────────────────────────────────────────┤
│                        TOOLS                            │
│   Python scripts — deterministic execution of API       │
│   calls, data transforms, file ops, DB queries          │
└─────────────────────────────────────────────────────────┘
```

---

## The three layers

### Layer 1 — Workflows (the instructions)

Workflows are Markdown SOPs stored in `workflows/`. They are the authoritative source of intent for every automated process in the system.

Each workflow defines:
- **Objective** — what this process is trying to accomplish
- **Required inputs** — what data or parameters are needed to start
- **Tools to use** — which scripts to invoke and in what sequence
- **Expected outputs** — what a successful run produces
- **Edge cases** — how to handle failures, missing data, or unexpected states

Workflows are written in plain language — the same way you would brief someone on your team. They are not code. They are instructions that the agent reads and interprets before acting.

**Key rule:** Workflows must stay current. When a better method is discovered, a constraint is found, or a recurring issue emerges, the workflow is updated. Workflows are refined over time — not discarded after a single use.

**Department workflow examples:**
```
workflows/
├── finance/
│   ├── daily_cogs_reconciliation.md
│   └── monthly_pl_report.md
├── sales/
│   ├── b2b_lead_generation.md
│   ├── b2b_email_outreach.md
│   ├── contact_form_response.md
│   ├── whatsapp_lead_qualification.md
│   └── b2b_gym_outreach.md
├── marketing/
│   ├── weekly_content_calendar.md
│   └── tiktok_script_generation.md
├── supply_chain/
│   ├── supplier_onboarding.md
│   ├── purchase_order_generation.md
│   ├── production_run_scheduling.md
│   ├── inventory_reorder_check.md
│   └── expiry_batch_monitor.md
└── hr/
    └── monthly_payroll_summary.md
```

---

### Layer 2 — Agents (the decision-maker)

Agents are the AI reasoning layer — the intelligent coordinator that sits between intent (workflows) and execution (tools).

An agent's job is to:
1. Read the relevant workflow
2. Gather the required inputs
3. Invoke tools in the correct sequence
4. Handle failures gracefully — fix, retest, and document
5. Ask clarifying questions when the workflow is ambiguous or inputs are missing
6. Produce structured output as defined by the workflow

Agents do not attempt to execute tasks directly. If a workflow requires pulling data from an external source, the agent reads the relevant workflow, identifies the required inputs, and invokes the appropriate tool. Execution is always delegated to tools.

**Why this matters:**

When AI tries to handle every step directly, accuracy drops fast. If each step is 90% accurate, you are down to 59% success after just five steps. By offloading execution to deterministic scripts, the agent stays focused on orchestration and decision-making — where it excels.

```
Direct AI execution (5 steps at 90% each):
0.9 × 0.9 × 0.9 × 0.9 × 0.9 = 59% success rate

WAT (AI decides, tools execute deterministically):
0.9 × 1.0 × 1.0 × 1.0 × 1.0 = 90% success rate
```

**Agent scope rules:**
- An agent belongs to exactly one department
- An agent never calls another agent directly — cross-agent coordination is the workflow's responsibility
- An agent reads shared data but writes only to its own output namespace
- An agent never modifies source data — read-only access to inputs

---

### Layer 3 — Tools (the execution)

Tools are Python scripts in `tools/` that do the actual work. They are deterministic, testable, and fast.

Tools handle:
- API calls (WhatsApp Business, E-commerce, Instagram, TikTok)
- Lead generation via Google Maps Places API — scraping by location, radius, and business category
- Lead enrichment via ReceitaWS and similar platforms — company data, CNPJ, contact info
- Email via Gmail API — send outreach, read inbox, log conversations
- Data transformations and calculations
- File operations (read CSV, write output, export report)
- Database queries (PostgreSQL in production)

Credentials and API keys are stored in `.env` — never hardcoded in tool scripts.

**Tool naming convention:**
```
{verb}_{noun}.py

load_orders.py          ✓
send_whatsapp.py        ✓
calculate_cogs.py       ✓
format_currency.py      ✓

helper.py               ✗  (not descriptive)
misc_utils.py           ✗  (too generic)
```

**Key rule:** Before building a new tool, check `tools/` based on what the workflow requires. Only create new scripts when nothing exists for that task. Duplication creates drift.

---

### Example: multi-tool pipeline — B2B lead generation and enrichment

This is a concrete example of how tools, an agent, and a workflow interact across multiple steps.

**The mission:** find gyms in a city, enrich their data, qualify them, and prepare outreach.

**Tools involved (deterministic scripts):**

```
tools/
├── scrape_google_maps.py     # Calls Places API — returns raw list of businesses by location + category
├── fetch_receitaws.py        # Calls ReceitaWS with CNPJ — returns company registration data
├── enrich_lead.py            # Merges raw place data + company data into a structured lead record
└── save_lead.py              # Persists enriched lead to the data layer
```

**Workflow SOP (`workflows/sales/b2b_lead_generation.md`):**

```markdown
## Objective
Find B2B leads (gyms and fitness studios) in a target city,
enrich them with company data, and output a qualified lead list.

## Inputs
- city: target city name (e.g. "São Paulo")
- radius_km: search radius in kilometers
- category: business type (e.g. "academia", "crossfit", "pilates")
- min_rating: minimum Google rating to include (e.g. 3.5)

## Tools to use
1. scrape_google_maps.py — search for businesses matching city + category + radius
2. fetch_receitaws.py — for each result with a CNPJ, fetch company data
3. enrich_lead.py — merge place data + company data into a lead record
4. save_lead.py — save each qualified lead to leads.csv

## Expected output
Enriched CSV with: business name, address, phone, CNPJ, company size,
registration date, Google rating, and a priority score.

## Edge cases
- CNPJ not found on ReceitaWS → save lead with enrichment_status: "partial", continue
- Places API rate limit hit → pause 2s, retry once, log if still fails
- Business has no phone number → flag as "contact_missing", do not discard
- Rating below min_rating → skip, do not save
```

**Agent flow (`agents/sales/lead_generation.py`):**

```
1. Read b2b_lead_generation.md
2. Call scrape_google_maps.py → receive raw business list
3. For each business:
   a. Call fetch_receitaws.py with CNPJ (if available)
   b. Call enrich_lead.py with place data + company data
   c. Apply min_rating filter
   d. Call save_lead.py for qualified leads
4. Handle each edge case as defined in the SOP
5. Return summary: total found, total enriched, total saved, failures
```

The agent reasons about each step and handles failures gracefully — it does not retry blindly or abort the entire run because one CNPJ lookup failed.

**The full Sales pipeline:**

```
lead_generation  →  lead_enrichment  →  lead_qualifier  →  b2b_prospecting
(finds leads)       (enriches data)     (scores + routes)   (writes outreach)
                                                ↓
                                        email_outreach        contact_form_responder
                                        (sends via Gmail)     (replies via Gmail)
```

Each agent in the pipeline is independent — it can be run manually, tested in isolation, and updated without breaking the others.

---

### Backoffice + CRM

The backoffice is a separate application layer built in React and served by a Flask backend. It gives any team member a visual interface to interact with the Sales pipeline without touching the terminal.

**Architecture:**

```
React (Google Stitch design)
      ↓
Flask API (api/)
      ↓
WAT agents (agents/sales/)
      ↓
PostgreSQL + Gmail API + Google Maps API
```

**Three screens:**

`LeadGeneration` — the user fills city, state, radius (km), and business category. On submit, the Flask API triggers `lead_generation` → `lead_enrichment` in sequence and returns results.

`LeadResults` — displays the enriched lead table. User selects which leads to import into the CRM. Each row shows: name, address, phone, CNPJ, Google rating, enrichment status.

`CRM` — shows imported leads with status tracking (new → contacted → replied → qualified → closed) and full email history per lead. The `email_outreach` agent sends from this view. The `contact_form_responder` agent logs inbound emails here automatically.

**Gmail integration:**

Two agents handle all email communication via the Gmail API:

- `email_outreach` — reads the SOP, selects leads with status `new`, generates a personalized email per lead using company data, sends via Gmail, and logs the email to the CRM record.
- `contact_form_responder` — monitors the Gmail inbox on a schedule, identifies emails originating from the website contact form, drafts a contextual reply using the sender's message, and queues for human review before sending.

Both agents log every sent and received email to the lead's CRM record. All credentials (Gmail OAuth token, Google Maps API key, ReceitaWS key) are stored in `.env`.

---

## How tools are invoked

There are two ways tools get called in the WAT framework, depending on whether you are building and testing, or running in production.

---

### Form 1 — Claude Code (interactive, you are present)

You open Claude Code in the terminal and describe what you want. The agent reads the relevant workflow SOP, runs the tools as Python scripts via terminal commands, reads the outputs, and makes decisions — all in a single session with you.

**When to use:** building new agents, testing workflows, running one-off tasks, debugging.

**How it works in practice:**

You open the terminal and run Claude Code. You say:

```
"Run today's COGS reconciliation workflow"
```

Claude Code reads `workflows/finance/daily_cogs_reconciliation.md`, then executes:

```bash
python tools/load_orders.py --date today --channel all
python tools/aggregate_by_sku.py --input .tmp/orders_today.json
python tools/calculate_cogs.py --input .tmp/orders_by_sku.json
```

It reads each output, decides the next step, and delivers the final result — a structured JSON or a formatted report.

**Limitation:** you need to be present to trigger it. Nothing runs on its own.

---

### Form 2 — Claude API with tool use (autonomous, runs without you)

The system runs on a schedule — no one needs to be present. A scheduler (cron, Railway, Celery) triggers the agent automatically at the defined time. The agent calls the Claude API, which invokes tools programmatically, and the result goes directly to its destination (Google Sheets, a database, a Slack message).

**When to use:** recurring workflows in production — daily reports, weekly content plans, low-stock alerts, payroll summaries.

**How it works in practice:**

A cron job runs every day at 23:00:

```python
# workflows/daily_finance.py — triggered by scheduler

import anthropic
import subprocess
import json

client = anthropic.Anthropic()

# Define which tools this workflow can invoke
tools = [
    {
        "name": "load_orders",
        "description": "Loads orders for a given date and channel",
        "input_schema": {
            "type": "object",
            "properties": {
                "date": {"type": "string"},
                "channel": {"type": "string"}
            },
            "required": ["date"]
        }
    },
    {
        "name": "calculate_cogs",
        "description": "Calculates weighted average COGS per SKU",
        "input_schema": {
            "type": "object",
            "properties": {
                "input_file": {"type": "string"}
            },
            "required": ["input_file"]
        }
    }
]

# Agent receives the workflow as context and decides which tools to call
response = client.messages.create(
    model="claude-sonnet-4-6",
    max_tokens=1000,
    tools=tools,
    messages=[{
        "role": "user",
        "content": open("workflows/finance/daily_cogs_reconciliation.md").read()
    }]
)

# When Claude decides to use a tool, execute the actual Python script
if response.stop_reason == "tool_use":
    for block in response.content:
        if block.type == "tool_use":
            result = subprocess.run(
                ["python", f"tools/{block.name}.py"],
                input=json.dumps(block.input),
                capture_output=True,
                text=True
            )
            # Feed the output back to Claude so it can continue
            print(result.stdout)
```

Everything runs without you. The output lands where the workflow specifies — no manual intervention needed.

---

### Which form to use

| | Claude Code | Claude API |
|---|---|---|
| Who triggers it | You, manually | The scheduler, automatically |
| You need to be present | Yes | No |
| Best for | Building, testing, one-off tasks | Recurring production workflows |
| Setup complexity | Low — just open Claude Code | Medium — requires scheduler and API integration |
| Typical cadence | On demand | Daily, weekly, event-driven |

**In practice, you will use both.** Claude Code to build and test each agent. Claude API to run the workflows automatically once they are stable.

---

## How to operate

### 1. Look for existing tools first

Before building anything new, check `tools/` based on what the workflow requires. Reuse over rebuild — every new tool is a maintenance surface.

### 2. Learn and adapt when things fail

When an error occurs:
- Read the full error message and trace
- Fix the script and retest
- If the fix involves paid API calls or credits, confirm before re-running
- Document what was learned in the workflow — rate limits, timing quirks, unexpected behavior

**Example:** An API rate limit is hit. Dig into the documentation, find a batch endpoint, refactor the tool to use it, verify it works, then update the workflow so this never happens again.

### 3. Keep workflows current

Workflows evolve as the system learns. When better methods are found, constraints are discovered, or recurring issues appear — update the workflow. Do not create or overwrite workflows without explicit instruction. These are the system's instructions and must be preserved and refined, not discarded.

---

## The self-improvement loop

Every failure is an opportunity to make the system stronger:

```
1. Identify what broke
2. Fix the tool
3. Verify the fix works
4. Update the workflow with the new approach
5. Continue with a more robust system
```

This loop is how the framework improves over time. The system gets more reliable with every run.

---

## File structure

```
waterever-agents/
│
├── workflows/          # Markdown SOPs — one per process, organized by department
├── agents/             # AI reasoning layer — one folder per department
├── tools/              # Python scripts — deterministic execution
├── data/               # Shared data sources (CSV in demo, PostgreSQL in production)
├── app/                # Streamlit dashboard — KPI visibility across departments
├── .tmp/               # Temporary files — scraped data, intermediate exports (regenerable)
├── .env                # API keys and secrets — NEVER stored anywhere else
└── docs/               # Architecture diagram and supplementary documentation
```

**What goes where:**
- **Workflows** — the instructions. Plain language SOPs. Edited and refined, never deleted.
- **Agents** — the reasoning. One Python module per business function, per department.
- **Tools** — the execution. Stateless scripts invoked by agents.
- **`.tmp/`** — disposable intermediates. Everything here can be regenerated.
- **Deliverables** — final outputs go to cloud services (Google Sheets, Notion, etc.) where they are accessible outside the system.

---

## Adding a new agent

**1. Define the function in one sentence**

Write one sentence describing what the agent does, its input, and its output. If it cannot be written in one sentence, the scope is too broad.

```
"Given the current inventory data, identify SKUs below reorder threshold
and return a prioritized list of reorder recommendations."
```

**2. Write the workflow first**

Before writing any code, create the Markdown SOP in `workflows/{department}/`. Define the objective, inputs, tools, outputs, and edge cases. The workflow is the specification.

**3. Name the agent and create the file**

```
agents/supply_chain/low_stock_alert.py
```

**4. Identify or build the required tools**

Check `tools/` for existing scripts. Build new ones only when nothing fits.

**5. Register in the README and add to a workflow if scheduled**

---

## Adding a new department

1. Create a folder under `agents/` with the department name in lowercase English
2. Create a matching folder under `workflows/`
3. Add at least 3 agents — a single-agent department is a workflow, not a department
4. Add the department to the Streamlit dashboard (`app/pages/`)
5. Document the department in the main README

---

## Adapting WAT to another business

WAT is business-agnostic. The pattern applies to any operator with repeatable processes across defined business functions.

**To adapt:**
1. Map your business functions to departments
2. List the 3–5 most repetitive tasks per department — those become your first workflows
3. Identify what tools those workflows require — build or reuse
4. Define one workflow per recurring operational cadence (daily, weekly, monthly)

The framework scales from a 2-person startup to a 50-person operation. The structure stays the same — the number of agents, workflows, and tools grows with the business.

---

## Token efficiency — best practices

Every call to an agent costs tokens. The goal is to use the agent only when reasoning is actually needed — and delegate everything else to tools. These practices reduce cost, increase speed, and make the system more reliable.

---

### 1. Tools first — only call the agent if reasoning is needed

Before invoking an agent, ask: can a tool answer this entirely on its own?

If the answer is deterministic — a calculation, a lookup, a threshold check — write a tool and skip the agent.

**Example: checking if a SKU is below reorder threshold**

```python
# BAD — calls the agent to answer a question a script can answer
response = agent.run("Is WE-001 below reorder threshold?")

# GOOD — tool answers directly, no tokens spent
result = tools.check_stock_threshold(sku="WE-001", threshold=50)

if result["below_threshold"]:
    # only NOW call the agent if a decision is needed
    agent.run(workflow="inventory_reorder_check.md", context=result)
```

**Rule of thumb:** if the output is always the same given the same input, it belongs in a tool. Only call the agent when the output depends on judgment.

---

### 2. Pass only what the agent needs — not the full dataset

The agent prompt should contain only the inputs the workflow specifies. Never pass a full CSV or raw database dump — filter first with a tool.

**Example: daily COGS reconciliation**

```python
# BAD — passes 10,000 rows to the agent
all_orders = tools.load_orders()
agent.run(workflow="daily_cogs_reconciliation.md", context=all_orders)

# GOOD — tool filters first, agent receives only today's relevant rows
todays_orders = tools.load_orders(date=today, channel="all")
summary = tools.aggregate_by_sku(todays_orders)  # 3 rows, not 10,000
agent.run(workflow="daily_cogs_reconciliation.md", context=summary)
```

**What this saves:** passing 10,000 rows vs 3 aggregated rows can be the difference between 8,000 tokens and 200 tokens per run.

---

### 3. Always request structured output

Free-text responses require follow-up calls to parse or reformat. Always instruct the agent to return JSON or a defined structure — and enforce it in the workflow.

**In the workflow SOP (`daily_cogs_reconciliation.md`):**
```markdown
## Expected output

Return a JSON object with the following structure. Do not include any explanation or prose.

{
  "date": "YYYY-MM-DD",
  "skus": [
    {
      "sku_id": "WE-001",
      "units_sold": 120,
      "weighted_avg_cost": 4.20,
      "cogs_total": 504.00
    }
  ],
  "total_cogs": 0.00
}
```

**In the agent:**
```python
import json

response = agent.run(workflow="daily_cogs_reconciliation.md", context=summary)
data = json.loads(response)  # clean, no parsing needed, no follow-up call
tools.write_output("cogs_tracker", data)
```

---

### 4. Cache outputs — don't rerun if inputs haven't changed

If the underlying data hasn't changed since the last run, return the cached output instead of calling the agent again.

**Example: weekly content calendar**

```python
def run_content_calendar():
    cache_key = f"content_calendar_{get_current_week()}"
    cached = tools.load_cache(cache_key)

    if cached:
        print("Cache hit — skipping agent call")
        return cached  # zero tokens spent

    # inputs changed or first run — call the agent
    performance_data = tools.load_performance_report(last_week=True)
    result = agent.run(
        workflow="weekly_content_calendar.md",
        context=performance_data
    )

    tools.save_cache(cache_key, result, ttl_hours=168)  # 1 week
    return result
```

---

### 5. Fix failures in the tool — not by re-prompting the agent

When a tool fails, the instinct is to retry the agent with a different prompt. This wastes tokens and rarely fixes the root cause. Fix the tool, verify it works, then run once.

**Example: API rate limit on WhatsApp**

```python
# BAD — retries the agent hoping it figures out a workaround
for attempt in range(3):
    response = agent.run(workflow="whatsapp_campaign.md", context=data)

# GOOD — fix the tool, document in the workflow, run once
# tools/send_whatsapp_batch.py — refactored to use batch endpoint
# workflows/sales/whatsapp_campaign.md — updated with rate limit note
result = agent.run(workflow="whatsapp_campaign.md", context=data)
```

**After fixing, update the workflow SOP with what you learned:**
```markdown
## Edge cases

**WhatsApp rate limits:** The standard `/messages` endpoint allows 80 messages/min.
For campaigns above 80 recipients, use `tools/send_whatsapp_batch.py` which
calls the `/batch` endpoint and handles chunking automatically.
```

---

### 6. Keep agent prompts short — let the workflow carry the context

The workflow SOP is already stored on disk. There is no need to paste its entire content into every agent call. Pass the workflow path and let the agent read it.

```python
# BAD — pastes the full workflow into the prompt (wastes tokens every run)
prompt = """
You are a finance agent. Your job is to...
[500 words of instructions]
...calculate COGS using weighted average...
"""
agent.run(prompt=prompt, context=data)

# GOOD — agent reads the workflow from disk
agent.run(workflow="workflows/finance/daily_cogs_reconciliation.md", context=data)
```

---

### Summary

| Practice | What it saves |
|----------|--------------|
| Tools first | Eliminates entire agent calls for deterministic tasks |
| Filter before passing | Reduces input tokens by 10–100x on large datasets |
| Structured output | Eliminates follow-up parsing calls |
| Cache outputs | Eliminates repeat calls when data hasn't changed |
| Fix tools, not prompts | Eliminates retry loops |
| Workflow on disk | Removes repeated instruction tokens from every call |

The compounding effect of all six practices can reduce token usage by 60–80% in a system running daily workflows across multiple departments.

---

## Principles

**Workflows define intent. Tools execute. Agents connect the two.** Each layer has one job and stays in its lane.

**Deterministic execution over AI improvisation.** Every step that can be a script should be a script. Reliability compounds.

**One function per agent.** If an agent does two things, it should be two agents.

**Tools are reused, not rewritten.** Check before building. Duplication creates drift.

**Workflows are living documents.** Update them as the system learns. They are the memory of the operation.

**The system improves through failure.** Every broken run is an opportunity to make the next one stronger.

---

*WAT Framework — designed for operators, built with Claude Code.*
