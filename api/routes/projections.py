"""
Flask routes — Financial Projections + Fixed Costs
POST  /api/finance/projections/generate   → AI-generated projections
GET   /api/finance/projections/latest     → most recent saved projection
GET   /api/finance/projections/history    → list of all past projections
GET   /api/finance/fixed-costs            → all fixed cost rows + total
POST  /api/finance/fixed-costs            → create new cost row
PATCH /api/finance/fixed-costs/<id>       → update cost row
DELETE /api/finance/fixed-costs/<id>      → soft-delete cost row
"""

import csv
import json
import os
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

import anthropic
from flask import Blueprint, jsonify, request

projections_bp = Blueprint("projections", __name__)

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
DATA_DIR = Path(__file__).parent.parent.parent / "data"
ORDERS_CSV = DATA_DIR / "orders.csv"
INVENTORY_CSV = DATA_DIR / "inventory.csv"
PROJECTIONS_CSV = DATA_DIR / "projections.csv"
FIXED_COSTS_CSV = DATA_DIR / "fixed_costs.csv"

FIXED_COSTS_FIELDS = [
    "id", "category", "subcategory", "description",
    "amount", "valid_from", "valid_until", "frequency", "active", "notes", "updated_at",
]

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _read_csv_summary(path: Path, max_rows: int = 50) -> list[dict]:
    """Read up to max_rows from a CSV. Returns empty list if file missing."""
    if not path.exists():
        return []
    rows = []
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader):
            if i >= max_rows:
                break
            rows.append(row)
    return rows


def _save_projection(projection: dict, period: str, assumptions: dict) -> None:
    """Append a projection record to projections.csv."""
    PROJECTIONS_CSV.parent.mkdir(parents=True, exist_ok=True)
    record = {
        "timestamp": datetime.utcnow().isoformat(),
        "period": period,
        "assumptions": json.dumps(assumptions),
        "projection": json.dumps(projection),
    }
    file_exists = PROJECTIONS_CSV.exists()
    with open(PROJECTIONS_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["timestamp", "period", "assumptions", "projection"])
        if not file_exists:
            writer.writeheader()
        writer.writerow(record)


def _load_projections() -> list[dict]:
    """Return all saved projections as a list, newest first."""
    if not PROJECTIONS_CSV.exists():
        return []
    rows = []
    with open(PROJECTIONS_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                rows.append({
                    "timestamp": row["timestamp"],
                    "period": row["period"],
                    "assumptions": json.loads(row["assumptions"]),
                    "projection": json.loads(row["projection"]),
                })
            except (KeyError, json.JSONDecodeError):
                continue
    return list(reversed(rows))


# ---------------------------------------------------------------------------
# System prompt builder
# ---------------------------------------------------------------------------

SYSTEM_PROMPT = """You are a financial projection engine for Water Ever, a premium functional hydration brand in Brazil (flavored water with protein).

Given business assumptions and recent actuals, generate realistic monthly or quarterly financial projections.

Return ONLY valid JSON — no explanation, no markdown, no code fences. The JSON must match this exact structure:

{
  "pl": {
    "gross_revenue": [<number per period>],
    "returns": [<number per period, negative>],
    "net_revenue": [<number per period>],
    "product_cogs": [<number per period, negative>],
    "packaging": [<number per period, negative>],
    "copacker_fees": [<number per period, negative>],
    "gross_profit": [<number per period>],
    "gross_margin_pct": [<percentage per period>],
    "marketing": [<number per period, negative>],
    "salaries": [<number per period, negative>],
    "logistics": [<number per period, negative>],
    "tech": [<number per period, negative>],
    "ga": [<number per period, negative>],
    "total_opex": [<number per period, negative>],
    "ebitda": [<number per period>],
    "net_income": [<number per period>]
  },
  "cash_flow": {
    "net_income": [<per period>],
    "depreciation": [<per period, positive>],
    "change_ar": [<per period>],
    "change_inventory": [<per period>],
    "change_ap": [<per period>],
    "net_cash_operations": [<per period>],
    "equipment_purchases": [<per period, negative>],
    "intangible_assets": [<per period, negative>],
    "net_cash_investing": [<per period>],
    "capital_contributions": [<per period>],
    "loan_repayments": [<per period, negative>],
    "distributions": [<per period, negative>],
    "net_cash_financing": [<per period>],
    "net_change_cash": [<per period>],
    "closing_cash_balance": [<cumulative per period>]
  },
  "balance_sheet": [
    {
      "cash": <number>,
      "accounts_receivable": <number>,
      "inventory": <number>,
      "prepaid_expenses": <number>,
      "total_current_assets": <number>,
      "equipment_net": <number>,
      "intangibles": <number>,
      "total_non_current_assets": <number>,
      "total_assets": <number>,
      "accounts_payable": <number>,
      "accrued_expenses": <number>,
      "short_term_debt": <number>,
      "total_current_liabilities": <number>,
      "long_term_debt": <number>,
      "total_non_current_liabilities": <number>,
      "paid_in_capital": <number>,
      "retained_earnings": <number>,
      "current_net_income": <number>,
      "total_equity": <number>,
      "total_liabilities_equity": <number>
    }
  ],
  "ratios": {
    "current_ratio": <number>,
    "quick_ratio": <number>,
    "cash_ratio": <number>,
    "gross_margin_pct": <number>,
    "ebitda_margin_pct": <number>,
    "net_margin_pct": <number>,
    "dso": <number>,
    "dpo": <number>,
    "ccc": <number>
  },
  "working_capital": {
    "current_assets": <number>,
    "current_liabilities": <number>,
    "net_working_capital": <number>,
    "trend_pct": <number>,
    "status": "<healthy|warning|critical>",
    "history": [<number>, <number>, <number>, <number>, <number>, <number>]
  }
}

All monetary values in BRL (R$). Arrays must have exactly the right number of elements for the period (12 for monthly, 4 for quarterly). balance_sheet array must have one entry per period. All numbers must be valid JSON numbers (not strings). EBITDA = Gross Profit + Total OpEx (OpEx values are already negative). Net Income ≈ EBITDA for simplicity (no taxes modelled). Ensure Total Assets = Total Liabilities + Equity for every balance sheet entry.

For working_capital: current_assets and current_liabilities come from the last balance_sheet entry. net_working_capital = current_assets - current_liabilities. trend_pct is the % change vs the previous period's net_working_capital. status = "healthy" if net_working_capital > 30000, "warning" if between 10000 and 30000, "critical" if below 10000 or negative. history is an array of 6 floats representing net_working_capital for the last 6 months leading into the projection (realistic values showing a gradual upward trend for Water Ever)."""


def _build_user_prompt(assumptions: dict, period: str, orders_sample: list, inventory_sample: list) -> str:
    n_periods = 12 if period == "monthly" else 4
    period_label = "monthly" if period == "monthly" else "quarterly"

    lines = [
        f"Generate {n_periods} {period_label} financial projections for Water Ever.",
        "",
        "ASSUMPTIONS:",
        f"- Monthly revenue growth rate: {assumptions.get('growth_rate', 5)}%",
        f"- Gross margin target: {assumptions.get('gross_margin', 55)}%",
        f"- COGS as % of revenue: {assumptions.get('cogs_pct', 45)}%",
        f"- Fixed costs per month (R$): {assumptions.get('fixed_costs', 15000)}",
        f"- Accounts receivable days: {assumptions.get('ar_days', 30)}",
        f"- Accounts payable days: {assumptions.get('ap_days', 45)}",
        f"- Opening cash balance (R$): {assumptions.get('opening_cash', 50000)}",
        "",
    ]

    if orders_sample:
        lines.append(f"RECENT ORDERS SAMPLE ({len(orders_sample)} rows):")
        lines.append(str(orders_sample[:10]))
        lines.append("")

    if inventory_sample:
        lines.append(f"CURRENT INVENTORY SAMPLE ({len(inventory_sample)} rows):")
        lines.append(str(inventory_sample[:10]))
        lines.append("")

    lines.append("Context: Water Ever sells premium functional water (269ml bottles) in Brazil. Main channels: B2B (pilates/yoga studios, cafés) and D2C (e-commerce, WhatsApp). SKUs: WE-001 Noir Citrus, WE-002 Pure Mineral, WE-003 Soft Bergamot. Starting revenue baseline: approximately R$ 200,000/month. Apply the growth rate compound across periods.")
    lines.append("")
    lines.append("Return ONLY the JSON object. No other text.")

    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@projections_bp.route("/projections/generate", methods=["POST"])
def generate_projection():
    body = request.get_json(silent=True) or {}
    assumptions = body.get("assumptions", {})
    period = body.get("period", "monthly")

    if period not in ("monthly", "quarterly"):
        return jsonify({"error": "period must be 'monthly' or 'quarterly'"}), 400

    # Load actuals
    orders_sample = _read_csv_summary(ORDERS_CSV, max_rows=50)
    inventory_sample = _read_csv_summary(INVENTORY_CSV, max_rows=20)

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        return jsonify({"error": "ANTHROPIC_API_KEY not set"}), 500

    client = anthropic.Anthropic(api_key=api_key)

    user_prompt = _build_user_prompt(assumptions, period, orders_sample, inventory_sample)

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=8192,
        system=SYSTEM_PROMPT,
        messages=[
            {"role": "user", "content": user_prompt}
        ],
    )

    raw = message.content[0].text.strip()

    # Strip any accidental markdown fences
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    try:
        projection = json.loads(raw)
    except json.JSONDecodeError as e:
        return jsonify({"error": "Claude returned invalid JSON", "detail": str(e), "raw": raw[:500]}), 502

    _save_projection(projection, period, assumptions)

    return jsonify(projection)


@projections_bp.route("/projections/latest", methods=["GET"])
def get_latest_projection():
    rows = _load_projections()
    if not rows:
        return jsonify({"error": "No projections found"}), 404
    return jsonify(rows[0])


@projections_bp.route("/projections/history", methods=["GET"])
def get_projection_history():
    rows = _load_projections()
    summary = [
        {
            "timestamp": r["timestamp"],
            "period": r["period"],
            "assumptions": r["assumptions"],
        }
        for r in rows
    ]
    return jsonify(summary)


# ---------------------------------------------------------------------------
# Finance agents — deterministic (no Claude call)
# ---------------------------------------------------------------------------

def _load_report(filename: str):
    path = PROJECTIONS_CSV.parent / "reports" / filename
    if not path.exists():
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


@projections_bp.route("/run-agents", methods=["POST"])
def run_finance_agents():
    """Run all 4 finance agents in sequence and return combined results."""
    import sys as _sys
    _sys.path.insert(0, str(Path(__file__).parent.parent.parent))
    from agents.finance.cogs_tracker import run as run_cogs
    from agents.finance.revenue_consolidator import run as run_revenue
    from agents.finance.pl_report import run as run_pl
    from agents.finance.cashflow_projection import run as run_cashflow

    params = request.get_json(silent=True) or {}
    results: dict = {}
    try:
        results["cogs"] = run_cogs(params)
        results["revenue"] = run_revenue(params)
        results["pl"] = run_pl(params)
        results["cashflow"] = run_cashflow(params)
        overall = "warning" if any(r.get("status") == "warning" for r in results.values()) else "ok"
        return jsonify({"status": overall, "results": results})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@projections_bp.route("/cogs", methods=["GET"])
def get_cogs():
    data = _load_report("cogs_latest.json")
    if not data:
        return jsonify({"status": "error", "reason": "Run finance agents first via POST /api/finance/run-agents"}), 404
    return jsonify({"status": "ok", "data": data})


@projections_bp.route("/revenue", methods=["GET"])
def get_revenue():
    data = _load_report("revenue_latest.json")
    if not data:
        return jsonify({"status": "error", "reason": "Run finance agents first via POST /api/finance/run-agents"}), 404
    return jsonify({"status": "ok", "data": data})


@projections_bp.route("/pl", methods=["GET"])
def get_pl():
    month = request.args.get("month", "")
    filename = f"pl_{month}.json" if month else "pl_2026-04.json"
    data = _load_report(filename)
    if not data:
        return jsonify({"status": "error", "reason": "Run finance agents first via POST /api/finance/run-agents"}), 404
    return jsonify({"status": "ok", "data": data})


@projections_bp.route("/cashflow", methods=["GET"])
def get_cashflow():
    data = _load_report("cashflow_latest.json")
    if not data:
        return jsonify({"status": "error", "reason": "Run finance agents first via POST /api/finance/run-agents"}), 404
    return jsonify({"status": "ok", "data": data})


# ---------------------------------------------------------------------------
# Fixed Costs CRUD
# ---------------------------------------------------------------------------

def _read_fixed_costs() -> list[dict]:
    if not FIXED_COSTS_CSV.exists():
        return []
    with open(FIXED_COSTS_CSV, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _write_fixed_costs(rows: list[dict]) -> None:
    with open(FIXED_COSTS_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIXED_COSTS_FIELDS)
        writer.writeheader()
        writer.writerows(rows)


def _row_to_dict(r: dict) -> dict:
    return {
        "id": r["id"],
        "category": r.get("category", "Other"),
        "subcategory": r.get("subcategory", ""),
        "description": r.get("description", ""),
        "amount": float(r.get("amount", 0) or 0),
        "valid_from": r.get("valid_from", ""),
        "valid_until": r.get("valid_until", ""),
        "frequency": r.get("frequency", "monthly"),
        "active": r.get("active", "true").lower() == "true",
        "notes": r.get("notes", ""),
        "updated_at": r.get("updated_at", ""),
    }


def _group_by_description(rows: list[dict]) -> list[dict]:
    """Group cost rows by description, building a history list per cost."""
    from collections import defaultdict
    groups: dict[str, list] = defaultdict(list)
    for r in rows:
        key = (r.get("category", ""), r.get("description", ""))
        groups[key].append(_row_to_dict(r))
    result = []
    current_period = datetime.now().strftime("%Y-%m")
    for (cat, desc), entries in groups.items():
        entries_sorted = sorted(entries, key=lambda x: x["valid_from"] or "")
        current = next(
            (e for e in reversed(entries_sorted)
             if e["active"] and (not e["valid_until"] or e["valid_until"] >= current_period)),
            None,
        )
        result.append({
            "description": desc,
            "category": cat,
            "current": current,
            "history": entries_sorted,
        })
    return result


def _build_by_period(rows: list[dict]) -> dict:
    """Build period→total dict spanning all valid_from values."""
    periods = sorted({r.get("valid_from", "") for r in rows if r.get("valid_from")})
    by_period = {}
    for p in periods:
        total = 0.0
        for r in rows:
            vf = r.get("valid_from", "")
            vu = r.get("valid_until", "")
            if vf and p < vf:
                continue
            if vu and p > vu:
                continue
            total += float(r.get("amount", 0) or 0)
        by_period[p] = round(total, 2)
    return by_period


@projections_bp.route("/fixed-costs", methods=["GET"])
def get_fixed_costs():
    rows = _read_fixed_costs()
    current_period = datetime.now().strftime("%Y-%m")
    total_monthly = 0.0
    by_category: dict = {}

    for r in rows:
        vf = r.get("valid_from", "")
        vu = r.get("valid_until", "")
        if vf and current_period < vf:
            continue
        if vu and current_period > vu:
            continue
        amount = float(r.get("amount", 0) or 0)
        cat = r.get("category", "Other")
        total_monthly += amount
        by_category[cat] = by_category.get(cat, 0.0) + amount

    return jsonify({
        "status": "ok",
        "costs": _group_by_description(rows),
        "total_monthly": round(total_monthly, 2),
        "by_category": by_category,
        "by_period": _build_by_period(rows),
    })


@projections_bp.route("/fixed-costs", methods=["POST"])
def create_fixed_cost():
    import uuid
    body = request.get_json(force=True)
    rows = _read_fixed_costs()
    now = datetime.now().astimezone().isoformat()
    current_period = datetime.now().strftime("%Y-%m")
    new_row = {
        "id": str(uuid.uuid4()),
        "category": body.get("category", "Other"),
        "subcategory": body.get("subcategory", ""),
        "description": body.get("description", ""),
        "amount": float(body.get("amount", 0) or 0),
        "valid_from": body.get("valid_from", current_period),
        "valid_until": body.get("valid_until", ""),
        "frequency": body.get("frequency", "monthly"),
        "active": "true",
        "notes": body.get("notes", ""),
        "updated_at": now,
    }
    rows.append(new_row)
    _write_fixed_costs(rows)
    return jsonify({"status": "ok", "cost": _row_to_dict(new_row)}), 201


@projections_bp.route("/fixed-costs/adjust", methods=["POST"])
def adjust_fixed_cost():
    """Append-only adjustment: close the current record, open a new one."""
    import uuid
    body = request.get_json(force=True)
    cost_id = body.get("cost_id")
    new_amount = body.get("new_amount")
    valid_from = body.get("valid_from")  # YYYY-MM when new amount starts
    notes = body.get("notes", "")

    if not cost_id or new_amount is None or not valid_from:
        return jsonify({"error": "cost_id, new_amount, and valid_from are required"}), 400

    rows = _read_fixed_costs()
    target = next((r for r in rows if r["id"] == cost_id), None)
    if not target:
        return jsonify({"error": "Cost not found"}), 404

    now = datetime.now().astimezone().isoformat()
    # Close the previous record one month before valid_from
    from datetime import date
    import calendar
    y, m = int(valid_from[:4]), int(valid_from[5:7])
    if m == 1:
        prev_period = f"{y-1}-12"
    else:
        prev_period = f"{y}-{m-1:02d}"
    target["valid_until"] = prev_period
    target["active"] = "false"
    target["updated_at"] = now

    # New record
    new_row = {
        "id": str(uuid.uuid4()),
        "category": target.get("category", ""),
        "subcategory": target.get("subcategory", ""),
        "description": target.get("description", ""),
        "amount": float(new_amount),
        "valid_from": valid_from,
        "valid_until": "",
        "frequency": target.get("frequency", "monthly"),
        "active": "true",
        "notes": notes or target.get("notes", ""),
        "updated_at": now,
    }
    rows.append(new_row)
    _write_fixed_costs(rows)
    return jsonify({"status": "ok", "previous_id": cost_id, "new_cost": _row_to_dict(new_row)}), 201


@projections_bp.route("/fixed-costs/<cost_id>", methods=["PATCH"])
def update_fixed_cost(cost_id: str):
    """Only notes and active can be patched (amount changes require /adjust)."""
    body = request.get_json(force=True)
    rows = _read_fixed_costs()
    updated = None
    for r in rows:
        if r.get("id") == cost_id:
            if "active" in body:
                r["active"] = "true" if body["active"] else "false"
            if "notes" in body:
                r["notes"] = body["notes"]
            r["updated_at"] = datetime.now().astimezone().isoformat()
            updated = r
            break
    if not updated:
        return jsonify({"error": "Cost not found"}), 404
    _write_fixed_costs(rows)
    return jsonify({"status": "ok", "cost": _row_to_dict(updated)})


@projections_bp.route("/fixed-costs/<cost_id>", methods=["DELETE"])
def delete_fixed_cost(cost_id: str):
    rows = _read_fixed_costs()
    found = False
    for r in rows:
        if r.get("id") == cost_id:
            r["active"] = "false"
            r["updated_at"] = datetime.now().astimezone().isoformat()
            found = True
            break
    if not found:
        return jsonify({"error": "Cost not found"}), 404
    _write_fixed_costs(rows)
    return jsonify({"status": "ok"})


@projections_bp.route("/insights", methods=["GET"])
def get_insights():
    """Combined insights summary from all finance agents (read-only, no re-run)."""
    revenue_data  = _load_report("revenue_latest.json")
    cogs_data     = _load_report("cogs_latest.json")
    pl_data       = _load_report("pl_latest_cached.json")

    # pl is saved as pl_{period}.json — load the most recent one
    if pl_data is None:
        import glob as _glob
        reports_dir = Path(__file__).parent.parent.parent / "data" / "reports"
        pl_files = sorted(_glob.glob(str(reports_dir / "pl_*.json")), reverse=True)
        if pl_files:
            with open(pl_files[0], encoding="utf-8") as f:
                pl_data = json.load(f)

    if not revenue_data or not cogs_data or not pl_data:
        return jsonify({
            "status": "error",
            "reason": "Run finance agents first via POST /api/finance/run-agents",
        }), 404

    # Collect renegotiation flags as cogs_insights
    cogs_insights = []
    for sku in cogs_data.get("skus", []):
        for flag in sku.get("renegotiation_flags", []):
            cogs_insights.append(f"{sku['sku_id']}: {flag['recommendation']}")

    output = {
        "generated_at":     datetime.utcnow().isoformat(),
        "period":           pl_data.get("period", ""),
        "revenue_insights": revenue_data.get("insights", []),
        "cogs_insights":    cogs_insights,
        "pl_insights":      [a["message"] for a in pl_data.get("alerts", [])],
        "top_sku":          revenue_data.get("best_sku"),
        "worst_sku":        revenue_data.get("worst_sku"),
        "breakeven":        pl_data.get("breakeven_analysis"),
    }
    return jsonify(output)
