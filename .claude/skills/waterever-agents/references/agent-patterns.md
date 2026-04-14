# Agent, tool, and SOP patterns

## Creating a new agent

### Step 1 — define in one sentence
Write one sentence: what the agent does, its input, and its output.
If you cannot write it in one sentence, the scope is too broad — split it.

### Step 2 — write the SOP first
Before any code, create `workflows/{dept}/{process}.md`.
The SOP is the specification. The agent implements it.

### Step 3 — create the file
```
agents/{dept}/{function}_{noun}.py
```

### Step 4 — follow the anatomy strictly

```python
"""
Agent: {name}
Department: {dept}
SOP: workflows/{dept}/{sop}.md
Description: {one sentence}
"""

import json
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import tools

def run(params: dict = None) -> dict:
    params = params or {}

    # 1. INPUT — always via tools, never direct file access
    data = tools.load_orders(
        date=params.get("date", "today"),
        channel=params.get("channel", "all")
    )

    # 2. LOGIC — business rules and decisions
    result = process(data)

    # 3. OUTPUT — always structured
    output = {
        "agent": "agent_name",
        "date": params.get("date"),
        "records": len(result),
        "data": result
    }
    tools.write_output("agent_name", output)

    # 4. LOG — always
    tools.log("agent_name", status="ok", records=len(result))

    return output


def process(data: list) -> list:
    # Business logic here
    return data


if __name__ == "__main__":
    params = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
```

---

## Creating a new tool

Tools are stateless. No decisions. No business logic. One function, one job.

```python
"""
Tool: {verb}_{noun}
Description: {one sentence — what it does}
"""

import os
import json
from typing import Optional

def {verb}_{noun}(param1: str, param2: Optional[str] = None) -> list[dict]:
    """
    Args:
        param1: description
        param2: description (optional)
    Returns:
        list of dicts with keys: ...
    """
    api_key = os.environ.get("API_KEY_NAME")
    if not api_key:
        raise EnvironmentError("API_KEY_NAME not set in .env")

    # Call API / read file / transform data
    # ...

    return structured_result


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--param1", required=True)
    parser.add_argument("--param2", default=None)
    args = parser.parse_args()

    result = {verb}_{noun}(args.param1, args.param2)
    print(json.dumps(result, indent=2, ensure_ascii=False))
```

**Tool naming rules:**
- `load_` — reads data from a source
- `send_` — sends data to an external service
- `fetch_` — calls an external API and returns raw data
- `calculate_` — performs a computation
- `write_` — persists output
- `log_` — records execution metadata

---

## Creating a new SOP

Every workflow SOP must have all five sections. No exceptions.

```markdown
# {Process name}

## Objective
One paragraph. What this process accomplishes and why it matters.

## Inputs
- `param_name` (type): description. Example: `"São Paulo"`
- `param_name` (type, optional): description. Default: `value`

## Tools to use
1. `tools/tool_name.py` — what it does in this context
2. `tools/other_tool.py` — what it does next
3. Continue in sequence...

## Expected output
Describe the structure. Include field names and types.

```json
{
  "field": "type and description",
  "records": "int — count of processed items"
}
```

## Edge cases
- **Condition** — how to handle it. Example: "CNPJ not found — set enrichment_status: partial, continue"
- **API rate limit** — pause Xs, retry once, log if still fails
- **Missing required field** — flag record, do not discard, continue
```

---

## Creating a new Flask route

```python
# api/routes/{domain}.py
from flask import Blueprint, request, jsonify
from agents.{dept} import {agent_name}

{domain}_bp = Blueprint("{domain}", __name__)

@{domain}_bp.route("/{domain}", methods=["GET"])
def get_{domain}():
    try:
        result = {agent_name}.run()
        return jsonify({"status": "ok", "data": result})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@{domain}_bp.route("/{domain}", methods=["POST"])
def create_{domain}():
    params = request.get_json()
    if not params:
        return jsonify({"status": "error", "message": "no body"}), 400
    try:
        result = {agent_name}.run(params)
        return jsonify({"status": "ok", "data": result})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500
```

Register in `api/app.py`:
```python
from routes.{domain} import {domain}_bp
app.register_blueprint({domain}_bp, url_prefix="/api")
```

---

## Adding a new department

1. Create `agents/{dept}/` folder
2. Create `workflows/{dept}/` folder with at least one SOP
3. Add at least 3 agents — a single-agent department is a workflow, not a department
4. Add a page in `app/pages/{dept}.py` for the Streamlit dashboard
5. Update README.md agent count and table
6. Update architecture diagram if significant

---

## Self-improvement loop

When a tool fails:
1. Read the full error and trace
2. Fix the tool script
3. Retest — if paid API involved, confirm before re-running
4. Update the SOP with what was learned (rate limits, quirks, constraints)
5. Never retry the agent with different prompts to work around a broken tool

Workflows are living documents. Update them as you learn. Never delete — only refine.
