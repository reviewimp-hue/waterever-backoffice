"""
Agent: pl_report
Department: Finance
SOP: workflows/finance/monthly_pl_report.md
Description: Generate a monthly P&L (DRE) from revenue_latest.json,
             cogs_latest.json, and fixed OpEx — saves pl_{period}.json.
             Also produces monthly comparison table and break-even analysis.
"""

import os
from dotenv import load_dotenv
load_dotenv()

import csv
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

DATA_DIR = Path(__file__).parent.parent.parent / "data"
REPORTS_DIR = DATA_DIR / "reports"

DEFAULT_OPEX = {
    "marketing_advertising":  1500.00,
    "salaries_benefits":     25300.00,
    "logistics_fulfillment":   800.00,
    "technology_tools":        400.00,
    "general_admin":           600.00,
}

RETURNS_RATE = 0.02


def _load_fixed_costs(period: str = None) -> dict:
    """Load fixed costs active in a given YYYY-MM period.

    Returns {"total": float, "by_category": {category: float}}.
    valid_from and valid_until are inclusive YYYY-MM boundaries;
    empty valid_until means the record is open-ended.
    """
    if period is None:
        period = datetime.now().strftime("%Y-%m")
    path = DATA_DIR / "fixed_costs.csv"
    if not path.exists():
        return {"total": float(sum(DEFAULT_OPEX.values())), "by_category": {}}
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    by_category: dict[str, float] = {}
    for r in rows:
        valid_from  = r.get("valid_from", "")
        valid_until = r.get("valid_until", "")
        if valid_from and period < valid_from:
            continue
        if valid_until and period > valid_until:
            continue
        amount = float(r.get("amount", 0) or 0)
        cat = r.get("category", "Other")
        by_category[cat] = by_category.get(cat, 0.0) + amount
    total = round(sum(by_category.values()), 2)
    return {"total": total, "by_category": by_category}


def _load_json(path: Path) -> dict:
    if not path.exists():
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _load_csv(filename: str) -> list[dict]:
    path = DATA_DIR / filename
    if not path.exists():
        return []
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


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
            "agent": "pl_report",
            "department": "finance",
            "status": status,
            "summary": output.get("summary", ""),
        })


def run(params: dict = None) -> dict:
    """Generate monthly P&L with comparison table and break-even analysis."""
    params = params or {}
    period = params.get("period") or datetime.now().strftime("%Y-%m")

    revenue_data = _load_json(REPORTS_DIR / "revenue_latest.json")
    cogs_data    = _load_json(REPORTS_DIR / "cogs_latest.json")

    # --- Revenue ---
    summary      = revenue_data.get("monthly_summary", {})
    gross_revenue = summary.get("total_revenue", 0.0)
    returns       = round(gross_revenue * RETURNS_RATE, 2)
    net_revenue   = round(gross_revenue - returns, 2)

    # --- COGS: units sold in period × weighted avg cost ---
    orders = _load_csv("orders.csv")
    period_orders = [
        o for o in orders
        if o.get("created_at", "")[:7] == period
        and o.get("status") in ("delivered", "shipped", "processing")
    ]
    total_units = sum(int(o.get("quantity", 0)) for o in period_orders)

    skus = cogs_data.get("skus", [])
    avg_cost = (
        sum(s["weighted_avg_cost"] for s in skus) / len(skus)
        if skus else 6.20
    )
    total_cogs    = round(total_units * avg_cost, 2)
    gross_profit  = round(net_revenue - total_cogs, 2)
    gross_margin_pct = round(gross_profit / net_revenue * 100, 1) if net_revenue > 0 else 0.0

    # --- OpEx — read from fixed_costs.csv for this period ---
    opex       = DEFAULT_OPEX.copy()
    fixed_data = _load_fixed_costs(period)
    total_opex = fixed_data["total"]

    # --- EBITDA ---
    ebitda             = round(gross_profit - total_opex, 2)
    ebitda_margin_pct  = round(ebitda / net_revenue * 100, 1) if net_revenue > 0 else 0.0

    # --- Monthly comparison table ---
    monthly_growth = revenue_data.get("monthly_growth", [])
    monthly_comparison = []
    for month_data in monthly_growth:
        m_month   = month_data["month"]
        m_revenue = month_data["revenue"]
        m_units   = month_data.get("units", 0)
        m_cogs    = round(m_units * avg_cost, 2)
        m_net_rev = round(m_revenue * (1 - RETURNS_RATE), 2)
        m_gp      = round(m_net_rev - m_cogs, 2)
        m_gm_pct  = round(m_gp / m_net_rev * 100, 1) if m_net_rev > 0 else 0.0
        m_fixed   = _load_fixed_costs(m_month)
        m_opex    = m_fixed["total"]
        m_ebitda  = round(m_gp - m_opex, 2)
        m_ebitda_margin = round(m_ebitda / m_net_rev * 100, 1) if m_net_rev > 0 else 0.0

        monthly_comparison.append({
            "month":              m_month,
            "revenue":            m_revenue,
            "cogs":               m_cogs,
            "gross_profit":       m_gp,
            "gross_margin_pct":   m_gm_pct,
            "opex":               m_opex,
            "ebitda":             m_ebitda,
            "ebitda_margin_pct":  m_ebitda_margin,
            "ebitda_positive":    m_ebitda > 0,
        })

    # --- Break-even analysis ---
    contribution_margin = gross_profit / net_revenue if net_revenue > 0 else 0
    breakeven_revenue   = total_opex / contribution_margin if contribution_margin > 0 else 0
    revenue_gap         = round(breakeven_revenue - net_revenue, 2)

    months_to_breakeven = None
    note = ""
    if monthly_growth and revenue_gap > 0 and net_revenue > 0:
        last_growth_pct = monthly_growth[-1].get("growth_pct", 0)
        avg_growth = last_growth_pct / 100
        if avg_growth > 0:
            try:
                months_to_breakeven = math.ceil(
                    math.log(breakeven_revenue / net_revenue) / math.log(1 + avg_growth)
                )
                note = (
                    f"At current growth rate of {last_growth_pct:.1f}%/month, "
                    f"break-even in ~{months_to_breakeven} months"
                )
            except (ValueError, ZeroDivisionError):
                pass

    breakeven_analysis = {
        "current_revenue":        net_revenue,
        "breakeven_revenue":      round(breakeven_revenue, 2),
        "revenue_gap":            revenue_gap,
        "contribution_margin_pct": round(contribution_margin * 100, 1),
        "months_to_breakeven":    months_to_breakeven,
        "note":                   note,
    }

    # --- Alerts ---
    alerts = []
    if gross_margin_pct < 50:
        alerts.append({
            "type":    "low_gross_margin",
            "message": f"Gross margin {gross_margin_pct}% below 50% threshold",
        })
    if ebitda < 0:
        alerts.append({
            "type":    "negative_ebitda",
            "message": f"EBITDA negative: R$ {ebitda:,.2f}",
        })

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "period": period,
        "revenue": {
            "gross":              gross_revenue,
            "returns_discounts":  returns,
            "net":                net_revenue,
        },
        "cogs": {
            "total":            total_cogs,
            "units_sold":       total_units,
            "avg_cost_per_unit": round(avg_cost, 2),
        },
        "gross_profit": {
            "value":      gross_profit,
            "margin_pct": gross_margin_pct,
        },
        "opex": {
            **{k: round(v, 2) for k, v in opex.items()},
            "total": total_opex,
        },
        "ebitda": {
            "value":      ebitda,
            "margin_pct": ebitda_margin_pct,
        },
        "net_income": {
            "value":      ebitda,
            "margin_pct": ebitda_margin_pct,
        },
        "monthly_comparison":  monthly_comparison,
        "breakeven_analysis":  breakeven_analysis,
        "alerts":              alerts,
        "status":              "ok" if not alerts else "warning",
        "summary": (
            f"P&L generated for {period}. "
            f"Net revenue: R$ {net_revenue:,.2f}. "
            f"Gross margin: {gross_margin_pct}%. "
            f"EBITDA: R$ {ebitda:,.2f}."
        ),
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(REPORTS_DIR / f"pl_{period}.json", "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log(output["status"], output)
    return output


if __name__ == "__main__":
    params = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
