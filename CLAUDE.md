# Water Ever — Agent System

## What is this project

Water Ever is a **premium functional hydration brand positioned in the quiet luxury territory** — flavored water with a touch of protein (269ml), perceived as an object of desire, not a supplement. The aesthetic draws from high-end editorial and luxury fashion brands (The Row, Aesop, Bottega Veneta).

The brand operates in **quiet luxury** — not wellness lifestyle, not sports. Black, white, and gold only. Cormorant Garamond for display, DM Sans for UI. Slogan: *Hydration with intention*.

For full brand guidelines → `docs/brand-context.md`
For full framework documentation → `docs/wat_framework.md`

---

## The WAT Framework — 3 rules

1. **Workflows** (`workflows/`) — Markdown SOPs. Define what to do, in what order, and how to handle edge cases. Written in plain language. Never delete — only refine.

2. **Agents** (`agents/{dept}/`) — AI reasoning layer. Reads the SOP, invokes tools in sequence, handles failures, returns structured output. One agent = one function.

3. **Tools** (`tools/`) — Python scripts. Deterministic execution only. No business logic. No decisions. Shared across all departments. Credentials always in `.env`, never hardcoded.

**Core principle:** tools first, agent only when reasoning is needed.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Agents | Python 3.11 |
| Internal dashboard | Streamlit |
| Backoffice + CRM | React 18 |
| Backend API | Flask 3.x |
| Database (demo) | CSV files |
| Database (production) | PostgreSQL on Railway |
| AI | Claude API — claude-sonnet-4-6 |
| Email | Gmail API |
| Lead generation | Google Maps Places API |
| Lead enrichment | ReceitaWS (free, no key needed) |
| Messaging | WhatsApp Business API |

---

## Folder structure

```
waterever-agents/
├── CLAUDE.md                   ← you are here
├── README.md
├── .env                        ← never commit this
├── .env.example
├── requirements.txt
│
├── .claude/
│   └── skills/
│       └── waterever-agents/   ← skill loaded automatically
│
├── app/                        # Streamlit internal dashboard
├── backoffice/                 # React frontend
├── api/                        # Flask backend
│
├── agents/                     # WAT reasoning layer
│   ├── finance/                # 4 agents
│   ├── sales/                  # 8 agents
│   ├── marketing/              # 5 agents
│   ├── supply_chain/           # 10 agents
│   └── hr/                     # 4 agents
│
├── tools/                      # Shared Python scripts
├── workflows/                  # Markdown SOPs by department
├── data/                       # CSV demo data
├── .tmp/                       # Temporary files — regenerable
└── docs/                       # Reference documentation
```

---

## Departments and agent count

| Department | Folder | Agents |
|------------|--------|--------|
| Finance | `agents/finance/` | 4 |
| Sales | `agents/sales/` | 8 |
| Marketing | `agents/marketing/` | 5 |
| Supply Chain | `agents/supply_chain/` | 10 |
| HR | `agents/hr/` | 4 |

**Total: 31 agents across 5 departments.**

---

## Non-negotiable rules

- **Never hardcode credentials** — always `os.environ.get("KEY_NAME")`
- **Never pass raw datasets to agents** — filter with a tool first
- **Never let an agent modify source data** — read-only access to inputs
- **Never put business logic in a tool** — tools execute, agents decide
- **Never create an agent that does two unrelated things** — split it
- **Never delete a workflow SOP** — refine it instead
- **Always return structured output from agents** — JSON or defined format
- **Always include all 5 sections in a SOP** — objective, inputs, tools, output, edge cases
- **Fix failing tools, never retry agents** with different prompts

---

## Agent anatomy (always follow this)

```python
def run(params=None):
    # 1. INPUT — via tools only
    data = tools.load_xxx(...)
    # 2. LOGIC — business rules
    result = process(data)
    # 3. OUTPUT — always structured
    tools.write_output("agent_name", result)
    # 4. LOG — always
    tools.log("agent_name", status="ok")
    return result
```

## Tool naming convention

```
load_   → reads data from a source
send_   → sends to external service
fetch_  → calls external API
calculate_ → computation
write_  → persists output
log_    → records execution metadata
```

---

## Running the project

```bash
# Install Python deps
pip install -r requirements.txt

# Install React deps
cd backoffice && npm install

# Configure environment
cp .env.example .env

# Run Flask API (port 5000)
python api/app.py

# Run React backoffice (port 3000)
cd backoffice && npm start

# Run Streamlit dashboard (port 8501)
streamlit run app/main.py

# Scaffold a new agent
python .claude/skills/waterever-agents/scripts/scaffold_agent.py \
  --dept sales --name agent_name --description "one sentence"
```

---

## Backoffice modules (React + Flask)

1. **Lead Search** — Google Maps form → enriched results → import to CRM
2. **CRM** — lead pipeline, status tracking, email history
3. **Inventory** — stock per SKU and batch, low-stock alerts
4. **Suppliers** — directory, POs, copacker log, production schedule
5. **Finance** — KPIs, P&L, COGS per SKU, revenue by channel

---

## First session instruction

When starting a new Claude Code session on this project:

> "Read CLAUDE.md and docs/wat_framework.md. Then [describe your task]."

For detailed patterns on creating agents, tools, and SOPs:

> "Read .claude/skills/waterever-agents/SKILL.md and references/agent-patterns.md. Then create [agent name] for the [dept] department."
