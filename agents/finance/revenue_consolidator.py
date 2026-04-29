"""
Agent: revenue_consolidator
Department: Finance
SOP: workflows/finance/daily_cogs_reconciliation.md
Description: Consolidate revenue across all channels by month, compare vs
             prior period, flag drops, rank SKU and channel performance,
             compute monthly growth table, and generate auto insights.
"""

import os
from dotenv import load_dotenv
load_dotenv()

import csv
import json
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

DATA_DIR = Path(__file__).parent.parent.parent / "data"
REPORTS_DIR = DATA_DIR / "reports"

REVENUE_DROP_THRESHOLD = -20.0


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
            "agent": "revenue_consolidator",
            "department": "finance",
            "status": status,
            "summary": output.get("summary", ""),
        })


def run(params: dict = None) -> dict:
    """Consolidate revenue across all channels with enriched analysis."""
    params = params or {}

    orders  = _load_csv("orders.csv")
    products = _load_csv("products.csv")
    products_by_sku = {p["sku_id"]: p for p in products}

    valid = [o for o in orders if o.get("status") in ("delivered", "shipped", "processing")]

    monthly: dict[str, dict] = defaultdict(lambda: {
        "revenue": 0.0,
        "orders": 0,
        "units": 0,
        "by_channel": defaultdict(lambda: {"revenue": 0.0, "orders": 0}),
        "by_sku": defaultdict(lambda: {"revenue": 0.0, "units": 0}),
    })

    for order in valid:
        month   = order.get("created_at", "")[:7]
        total   = float(order.get("total", 0))
        qty     = int(order.get("quantity", 0))
        channel = order.get("channel", "unknown")
        sku     = order.get("sku_id", "unknown")

        monthly[month]["revenue"] += total
        monthly[month]["orders"]  += 1
        monthly[month]["units"]   += qty
        monthly[month]["by_channel"][channel]["revenue"] += total
        monthly[month]["by_channel"][channel]["orders"]  += 1
        monthly[month]["by_sku"][sku]["revenue"] += total
        monthly[month]["by_sku"][sku]["units"]   += qty

    months_sorted = sorted(monthly.keys())
    current_month = params.get("month") or datetime.now().strftime("%Y-%m")
    current = monthly.get(current_month, {
        "revenue": 0.0, "orders": 0, "units": 0, "by_channel": {}, "by_sku": {}
    })

    prev_month   = months_sorted[-2] if len(months_sorted) >= 2 else None
    prev_revenue = monthly[prev_month]["revenue"] if prev_month else 0.0
    curr_revenue = current["revenue"]

    mom_pct = (
        (curr_revenue - prev_revenue) / prev_revenue * 100
        if prev_revenue > 0 else 0.0
    )

    # Serialisable current month breakdowns
    by_channel = {
        ch: {"revenue": round(v["revenue"], 2), "orders": v["orders"]}
        for ch, v in current.get("by_channel", {}).items()
    }
    by_sku = {
        sku: {"revenue": round(v["revenue"], 2), "units": v["units"]}
        for sku, v in current.get("by_sku", {}).items()
    }

    # --- A: SKU performance ranking ---
    total_current_revenue = curr_revenue
    total_current_units   = current.get("units", 0)

    skus_performance = []
    for sku_id, data in by_sku.items():
        rev   = data["revenue"]
        units = data["units"]
        skus_performance.append({
            "sku_id":            sku_id,
            "sku_name":          products_by_sku.get(sku_id, {}).get("name", sku_id),
            "revenue":           rev,
            "revenue_share_pct": round(rev / total_current_revenue * 100, 1) if total_current_revenue > 0 else 0,
            "units_sold":        units,
            "units_share_pct":   round(units / total_current_units * 100, 1) if total_current_units > 0 else 0,
            "avg_selling_price": round(rev / units, 2) if units > 0 else 0,
            "rank":              0,
        })

    skus_performance.sort(key=lambda x: x["revenue"], reverse=True)
    for i, sku in enumerate(skus_performance):
        sku["rank"] = i + 1

    best_sku  = skus_performance[0]  if skus_performance           else None
    worst_sku = skus_performance[-1] if len(skus_performance) > 1  else None

    # --- B: Channel performance with share ---
    total_channel_revenue = sum(v["revenue"] for v in by_channel.values())
    channel_performance = []
    for ch, data in by_channel.items():
        rev = data["revenue"]
        channel_performance.append({
            "channel":           ch,
            "revenue":           rev,
            "revenue_share_pct": round(rev / total_channel_revenue * 100, 1) if total_channel_revenue > 0 else 0,
            "orders":            data["orders"],
            "avg_ticket":        round(rev / data["orders"], 2) if data["orders"] > 0 else 0,
        })
    channel_performance.sort(key=lambda x: x["revenue"], reverse=True)

    # --- C: Monthly growth analysis ---
    monthly_growth = []
    for i, month in enumerate(months_sorted):
        if i == 0:
            growth_pct = 0.0
        else:
            prev_rev = monthly[months_sorted[i - 1]]["revenue"]
            curr_rev = monthly[month]["revenue"]
            growth_pct = round((curr_rev - prev_rev) / prev_rev * 100, 1) if prev_rev > 0 else 0.0

        orders_count = monthly[month]["orders"]
        rev = monthly[month]["revenue"]
        monthly_growth.append({
            "month":        month,
            "revenue":      round(rev, 2),
            "orders":       orders_count,
            "units":        monthly[month]["units"],
            "avg_ticket":   round(rev / orders_count, 2) if orders_count > 0 else 0,
            "growth_pct":   growth_pct,
            "growth_label": "▲" if growth_pct > 0 else "▼" if growth_pct < 0 else "—",
        })

    # --- D: Revenue insights ---
    insights = []

    if mom_pct > 20:
        insights.append(f"Strong growth: revenue up {mom_pct:.1f}% vs previous month.")
    elif mom_pct < -10:
        insights.append(
            f"Revenue declined {abs(mom_pct):.1f}% vs previous month "
            f"— investigate channel performance."
        )

    if best_sku:
        insights.append(
            f"{best_sku['sku_name']} is the top performer with "
            f"{best_sku['revenue_share_pct']}% of total revenue."
        )

    dominant_channel = channel_performance[0] if channel_performance else None
    if dominant_channel and dominant_channel["revenue_share_pct"] > 60:
        insights.append(
            f"{dominant_channel['channel']} dominates with "
            f"{dominant_channel['revenue_share_pct']}% of revenue "
            f"— consider diversifying channels."
        )

    # Alerts
    alerts = []
    if mom_pct < REVENUE_DROP_THRESHOLD:
        alerts.append({
            "type":    "revenue_drop",
            "message": f"Revenue dropped {abs(mom_pct):.1f}% vs {prev_month}",
        })

    output = {
        "run_at":                  datetime.now(timezone.utc).isoformat(),
        "current_month":           current_month,
        "monthly_summary": {
            "total_revenue":  round(curr_revenue, 2),
            "total_orders":   current.get("orders", 0),
            "total_units":    current.get("units", 0),
            "avg_ticket":     round(curr_revenue / current["orders"], 2) if current.get("orders") else 0.0,
            "by_channel":     by_channel,
            "by_sku":         by_sku,
        },
        "previous_month":          prev_month,
        "previous_month_revenue":  round(prev_revenue, 2),
        "mom_change_pct":          round(mom_pct, 1),
        "monthly_trend":           [  # kept for backward compat
            {
                "month":      m["month"],
                "revenue":    m["revenue"],
                "orders":     m["orders"],
                "units":      m["units"],
                "avg_ticket": m["avg_ticket"],
            }
            for m in monthly_growth
        ],
        "sku_performance":         skus_performance,
        "channel_performance":     channel_performance,
        "monthly_growth":          monthly_growth,
        "best_sku":                best_sku,
        "worst_sku":               worst_sku,
        "insights":                insights,
        "alerts":                  alerts,
        "status":                  "ok" if not alerts else "warning",
        "summary": (
            f"Revenue consolidated. {current_month}: "
            f"R$ {curr_revenue:,.2f} across {current.get('orders', 0)} orders. "
            f"MoM: {mom_pct:+.1f}%"
        ),
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(REPORTS_DIR / "revenue_latest.json", "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log(output["status"], output)
    return output


if __name__ == "__main__":
    params = json.loads(sys.argv[1]) if len(sys.argv) > 1 else {}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
