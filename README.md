# Water Ever — Agent System

> Hydration with intention.

Automated operations across 5 departments using the **WAT Framework** (Workflows · Agents · Tools).

## Project initialized

Folder structure, config files, and dependencies are in place. No agent or tool code has been written yet.

## Quick start

```bash
# 1. Configure environment
cp .env.example .env
# Fill in your API keys in .env

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Install React dependencies
cd backoffice && npm install

# 4. Run Flask API (port 5000)
python api/app.py

# 5. Run React backoffice (port 3000)
cd backoffice && npm start

# 6. Run Streamlit dashboard (port 8501)
streamlit run app/main.py
```

## Departments

| Department | Folder | Agents |
|------------|--------|--------|
| Finance | `agents/finance/` | 4 |
| Sales | `agents/sales/` | 8 |
| Marketing | `agents/marketing/` | 5 |
| Supply Chain | `agents/supply_chain/` | 10 |
| HR | `agents/hr/` | 4 |

**Total: 31 agents across 5 departments.**

## Documentation

- [CLAUDE.md](CLAUDE.md) — project rules and architecture
- [wat_framework.md](wat_framework.md) — full framework documentation
