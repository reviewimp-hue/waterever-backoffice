#!/usr/bin/env python3
"""
scaffold_agent.py — creates a new agent file with correct WAT structure.

Usage:
    python scaffold_agent.py --dept sales --name email_outreach
    python scaffold_agent.py --dept finance --name cashflow_projection
"""

import argparse
import os
from pathlib import Path
from datetime import datetime

DEPARTMENTS = ["finance", "sales", "marketing", "logistics", "hr"]

AGENT_TEMPLATE = '''"""
Agent: {name}
Department: {dept}
SOP: workflows/{dept}/{sop_name}.md
Description: {description}
Created: {date}
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))
import tools


def run(params: dict = None) -> dict:
    """
    Main entry point.

    Args:
        params: dict with input parameters (see SOP for required fields)

    Returns:
        dict with structured output (see SOP for expected format)
    """
    params = params or {{}}

    # 1. INPUT — always via tools, never direct file access
    # data = tools.load_xxx(...)

    # 2. LOGIC — business rules and decisions
    # result = process(data, params)

    # 3. OUTPUT — always structured
    output = {{
        "agent": "{name}",
        "status": "ok",
        "records": 0,
        "data": []
    }}
    tools.write_output("{name}", output)

    # 4. LOG — always
    tools.log("{name}", status="ok", records=0)

    return output


def process(data: list, params: dict) -> list:
    """Apply business logic. Returns structured results."""
    # TODO: implement based on SOP
    return data


if __name__ == "__main__":
    params = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {{}}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
'''

SOP_TEMPLATE = '''# {title}

## Objective
Describe what this process accomplishes and why it matters.

## Inputs
- `param_name` (str): description. Example: `"value"`
- `param_name` (int, optional): description. Default: `0`

## Tools to use
1. `tools/tool_name.py` — what it does in this step
2. `tools/write_output.py` — persist the result
3. `tools/log_execution.py` — log execution status

## Expected output

```json
{{
  "agent": "{name}",
  "status": "ok",
  "records": 0,
  "data": []
}}
```

## Edge cases
- **Condition** — how to handle it
- **Missing data** — flag field, do not discard record
- **API error** — retry once after 2s, log if still fails
'''


def scaffold_agent(dept: str, name: str, description: str = "") -> None:
    if dept not in DEPARTMENTS:
        print(f"Error: dept must be one of {DEPARTMENTS}")
        sys.exit(1)

    project_root = Path(__file__).parent.parent.parent.parent
    agent_dir = project_root / "agents" / dept
    workflow_dir = project_root / "workflows" / dept

    agent_dir.mkdir(parents=True, exist_ok=True)
    workflow_dir.mkdir(parents=True, exist_ok=True)

    agent_path = agent_dir / f"{name}.py"
    sop_name = name.replace("_", "-")
    sop_path = workflow_dir / f"{sop_name}.md"

    desc = description or f"TODO: describe what {name} does"
    date = datetime.now().strftime("%Y-%m-%d")
    title = name.replace("_", " ").title()

    # Write agent
    if agent_path.exists():
        print(f"Agent already exists: {agent_path}")
    else:
        agent_path.write_text(
            AGENT_TEMPLATE.format(
                name=name,
                dept=dept,
                sop_name=sop_name,
                description=desc,
                date=date
            )
        )
        print(f"Created agent:    {agent_path}")

    # Write SOP
    if sop_path.exists():
        print(f"SOP already exists: {sop_path}")
    else:
        sop_path.write_text(
            SOP_TEMPLATE.format(
                title=title,
                name=name,
                dept=dept
            )
        )
        print(f"Created SOP:      {sop_path}")

    print(f"\nNext steps:")
    print(f"  1. Fill in the SOP:   {sop_path}")
    print(f"  2. Implement logic:   {agent_path}")
    print(f"  3. Test manually:     python {agent_path} '{{\"param\": \"value\"}}'")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Scaffold a new WAT agent with correct structure."
    )
    parser.add_argument("--dept", required=True, choices=DEPARTMENTS,
                        help="Department (e.g. sales, finance)")
    parser.add_argument("--name", required=True,
                        help="Agent name in snake_case (e.g. email_outreach)")
    parser.add_argument("--description", default="",
                        help="One-sentence description of what this agent does")
    args = parser.parse_args()

    scaffold_agent(args.dept, args.name, args.description)
