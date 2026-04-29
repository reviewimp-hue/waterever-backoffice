"""
Agent: cashflow_projection
Department: Finance
SOP: workflows/finance/monthly_pl_report.md
Description: Project cash flow for the next 30/60/90 days using revenue trend,
             fixed OpEx, and estimated COGS ratio — alerts when balance drops
             below R$ 20,000.
"""

import os
from dotenv import load_dotenv
load_dotenv()

import csv
import json
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

DATA_DIR = Path(__file__).parent.parent.parent / "data"
REPORTS_DIR = DATA_DIR / "reports"

CASH_ALERT_THRESHOLD = 20_000.00
OPENING_CASH_BALANCE = 45_000.00
COGS_RATIO = 0.42          # COGS as % of projected revenue
MAX_GROWTH_CAP = 0.25      # cap monthly growth at 25%
MIN_GROWTH_FLOOR = -0.10   # floor at -10%


def _load_fixed_costs_for_period(period: str) -> float:
    """Return total fixed costs active in a given YYYY-MM period."""
    path = DATA_DIR / "fixed_costs.csv"
    if not path.exists():
        return 29_600.0
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    total = 0.0
    for r in rows:
        valid_from  = r.get("valid_from", "")
        valid_until = r.get("valid_until", "")
        if valid_from and period < valid_from:
            continue
        if valid_until and period > valid_until:
            continue
        total += float(r.get("amount", 0) or 0)
    return round(total, 2)


def _load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _log(status: str, output: dict) -> None:
    log_path = REPORTS_DIR / "agent_log.csv"
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    file_exists = log_path.exists()
    with open(log_path, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=[
            "timestamp", "agent", "department", "status", "summary"
        ])
        if not file_exists:
            writer.writeheader()
        writer.writerow({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "agent": "cashflow_projection",
            "department": "finance",
            "status": status,
            "summary": output.get("summary", ""),
        })


def run(params: dict = None) -> dict:
    """Project cash flow for next 30/60/90 days."""
    params = params or {}

    revenue_data = _load_json(REPORTS_DIR / "revenue_latest.json")
    current_month = datetime.now().strftime("%Y-%m")
    pl_data = _load_json(REPORTS_DIR / f"pl_{current_month}.json")

    # Derive growth rate from last two months in the trend
    trend = revenue_data.get("monthly_trend", [])
    if len(trend) >= 2:
        last_rev = trend[-1]["revenue"]
        prev_rev = trend[-2]["revenue"]
        growth_rate = (last_rev - prev_rev) / prev_rev if prev_rev > 0 else 0.05
        growth_rate = min(max(growth_rate, MIN_GROWTH_FLOOR), MAX_GROWTH_CAP)
        base_revenue = last_rev
    else:
        base_revenue = 5_000.0
        growth_rate = 0.05

    # Project 3 × 30-day horizons
    projections = []
    running_balance = params.get("opening_balance", OPENING_CASH_BALANCE)
    now = datetime.now()
    alerts = []

    for i in range(1, 4):
        target_date = now + timedelta(days=30 * i)
        period_label = target_date.strftime("%Y-%m")
        total_opex = _load_fixed_costs_for_period(period_label)
        projected_revenue = base_revenue * ((1 + growth_rate) ** i)
        projected_cogs = projected_revenue * COGS_RATIO
        projected_outflow = projected_cogs + total_opex
        net_cashflow = projected_revenue - projected_outflow
        running_balance += net_cashflow

        horizon = f"{i * 30}d"
        balance_alert = running_balance < CASH_ALERT_THRESHOLD

        if balance_alert:
            alerts.append({
                "horizon": horizon,
                "period": period_label,
                "message": (
                    f"Projected cash R$ {running_balance:,.2f} "
                    f"below threshold R$ {CASH_ALERT_THRESHOLD:,.2f}"
                ),
            })

        projections.append({
            "horizon": horizon,
            "period": period_label,
            "projected_revenue": round(projected_revenue, 2),
            "projected_cogs": round(projected_cogs, 2),
            "projected_opex": round(total_opex, 2),
            "net_cashflow": round(net_cashflow, 2),
            "closing_balance": round(running_balance, 2),
            "alert": balance_alert,
        })

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "opening_balance": round(params.get("opening_balance", OPENING_CASH_BALANCE), 2),
        "growth_rate_assumed_pct": round(growth_rate * 100, 1),
        "projections": projections,
        "balance_30d": projections[0]["closing_balance"],
        "balance_60d": projections[1]["closing_balance"],
        "balance_90d": projections[2]["closing_balance"],
        "alerts": alerts,
        "status": "ok" if not alerts else "warning",
        "summary": (
            f"Cash flow projected 90 days. "
            f"30d: R$ {projections[0]['closing_balance']:,.2f} | "
            f"60d: R$ {projections[1]['closing_balance']:,.2f} | "
            f"90d: R$ {projections[2]['closing_balance']:,.2f}"
        ),
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(REPORTS_DIR / "cashflow_latest.json", "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log(output["status"], output)
    return output


if __name__ == "__main__":
    params = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
