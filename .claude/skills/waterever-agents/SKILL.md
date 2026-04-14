---
name: waterever-agents
description: Builds, extends, and maintains the Water Ever AI agent system using the WAT Framework (Workflows · Agents · Tools). Use this skill whenever working on the waterever-agents project — creating new agents, tools, workflows (SOPs), Flask routes, React backoffice components, Streamlit dashboard pages, database models, or any file inside this codebase. Also use when the user asks how the system works, wants to add a new department, debug an agent, write a new SOP, or connect a new API (Gmail, Google Maps, ReceitaWS, WhatsApp). Always use this skill when the user says "waterever", "WAT framework", "create an agent", "new tool", or "new workflow".
---

# Water Ever — agent system

Water Ever is a **premium functional hydration brand** — flavored water with a touch of protein, positioned in the wellness and lifestyle territory. It is NOT a sports drink and NOT a protein supplement. The brand competes between premium water, functional drinks, and wellness lifestyle — with minimalist aesthetics, a calm elegant tone, and daily self-care positioning.

**Slogan:** *Hidratação com intenção* (Hydration with intention)

**Target:** Adults 20–40, medium to high income, urban lifestyle, light to moderate fitness (pilates, yoga, light gym), wellness-oriented consumers who buy lifestyle, not just product.

**B2B channels:** gyms, pilates studios, yoga studios, premium cafés, natural/healthy product stores, wellness spaces, lifestyle events — not aggressive bodybuilding gyms.

**Revenue models:** unit sales (D2C and B2B), weekly packs, monthly subscription, special editions.

For full brand guidelines, tone of voice, KPIs, and competitive positioning → `references/brand-context.md`

Before starting any task, read this file fully. For architecture and folder details, read `references/architecture.md`. For agent and tool patterns, read `references/agent-patterns.md`. For the Sales pipeline specifics, read `references/sales-pipeline.md`. For environment variables and API credentials, read `references/stack.md`.

---

## The WAT Framework

Three layers — each with a distinct role:

**Workflows** (`workflows/`) — Markdown SOPs. Define the objective, required inputs, which tools to invoke in what sequence, expected outputs, and edge cases. Written in plain language. These are the instructions the agent reads before acting. Never delete a workflow — only refine it.

**Agents** (`agents/{dept}/`) — The AI reasoning layer. Reads the SOP, decides which tools to call and in what order, handles failures, produces structured output. One agent = one function. Never calls another agent directly.

**Tools** (`tools/`) — Python scripts. Deterministic execution: API calls, data transforms, file operations, DB queries. No business logic. No decisions. Shared across all departments. Credentials always in `.env`, never hardcoded.

The core principle: tools first, agent only when reasoning is needed. If a task is deterministic (a calculation, a threshold check, a data lookup), write a tool and skip the agent. This reduces token usage by 60–80%.

---

## Project departments

| Dept | Folder | Agents | Key APIs |
|------|--------|--------|----------|
| Finance | `agents/finance/` | 4 | — |
| Sales | `agents/sales/` | 8 | Google Maps, ReceitaWS, Gmail, WhatsApp |
| Marketing | `agents/marketing/` | 5 | Instagram, TikTok |
| Supply Chain | `agents/supply_chain/` | 10 | — |
| HR | `agents/hr/` | 4 | — |

Total: 31 agents across 5 departments.

---

## Core conventions

### Naming
- Agents: `{function}_{noun}.py` → `cogs_tracker.py`, `lead_enrichment.py`
- Tools: `{verb}_{noun}.py` → `load_orders.py`, `send_email.py`
- SOPs: `{process}.md` → `b2b_lead_generation.md`
- Flask routes: `{domain}.py` → `leads.py`, `crm.py`
- React pages: `{Domain}.jsx` → `LeadGeneration.jsx`, `CRM.jsx`

### Agent anatomy (always follow this structure)
```python
def run(params=None):
    # 1. INPUT — load data via tools, never directly
    data = tools.load_orders(date=today, channel="all")

    # 2. LOGIC — business rules and decisions here
    result = calculate_weighted_avg(data)

    # 3. OUTPUT — always structured (JSON or defined format)
    tools.write_output("agent_name", result)

    # 4. LOG — always log execution status
    tools.log("agent_name", status="ok", records=len(result))
```

### Tool anatomy
```python
# Stateless. No business logic. One job only.
# Always reads credentials from os.environ, never hardcoded.
def load_orders(date: str, channel: str = "all") -> list[dict]:
    ...
    return structured_result
```

### SOP structure (always include all sections)
```markdown
## Objective
## Inputs
## Tools to use
## Expected output
## Edge cases
```

---

## Output formats

Agents must always return structured output — never free text.

```python
# Finance agents — dict with typed fields
{"date": "YYYY-MM-DD", "skus": [...], "total_cogs": 0.00}

# Sales agents — list of lead records
[{"name": "", "cnpj": "", "email": "", "status": "new"}]

# All agents — log entry
{"agent": "name", "status": "ok|error", "ts": "ISO", "records": 0}
```

---

## Token efficiency rules

1. Filter before passing to agent — never pass raw datasets
2. Tools execute, agents decide — never duplicate logic in both
3. Cache outputs when inputs haven't changed
4. Fix failing tools, never retry agents with different prompts
5. Pass workflow path to agent, not the full SOP text inline

---

## What NOT to do

- Never hardcode API keys — always use `os.environ.get("KEY_NAME")`
- Never let an agent modify source data — read-only access to inputs
- Never create a tool that contains business logic
- Never create an agent that does two unrelated things — split it
- Never skip the edge cases section in a SOP
- Never delete a workflow — refine it instead
- Never pass a full CSV to an agent — filter with a tool first

---

## Running the project

```bash
# Streamlit internal dashboard
streamlit run app/main.py

# Flask backend API
python api/app.py

# Run any agent manually
python agents/finance/cogs_tracker.py

# Run any tool manually
python tools/load_orders.py --date 2026-04-01 --channel all

# Scaffold a new agent (uses script)
python .claude/skills/waterever-agents/scripts/scaffold_agent.py \
  --dept sales --name email_outreach
```

---

## Quick reference

For full folder structure and file descriptions → `references/architecture.md`
For agent, tool, and SOP creation patterns → `references/agent-patterns.md`
For Sales pipeline, lead gen, email flow → `references/sales-pipeline.md`
For environment variables and API setup → `references/stack.md`
For brand voice, tone, positioning, KPIs → `references/brand-context.md`
