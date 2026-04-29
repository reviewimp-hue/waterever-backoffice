"""
Agent: cogs_tracker
Department: Finance
SOP: workflows/finance/daily_cogs_reconciliation.md
Description: Calculate weighted average COGS per SKU across active batches,
             compare vs margin targets, flag alerts, and provide cost breakdown,
             renegotiation opportunities, batch cost trend, and break-even analysis.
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

MARGIN_TARGET_D2C = 0.55
MARGIN_TARGET_B2B = 0.35
MONTHLY_FIXED_COSTS = 29600.0
NUM_SKUS = 3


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
            "agent": "cogs_tracker",
            "department": "finance",
            "status": status,
            "summary": output.get("summary", ""),
        })


def run(params: dict = None) -> dict:
    """Calculate weighted average COGS per SKU with enriched analysis."""
    params = params or {}

    inventory = _load_csv("inventory.csv")
    products = _load_csv("products.csv")

    products_by_sku = {p["sku_id"]: p for p in products}

    batches_by_sku: dict[str, list] = {}
    for batch in inventory:
        if batch.get("status") in ("active", "warning"):
            sku = batch["sku_id"]
            batches_by_sku.setdefault(sku, []).append(batch)

    skus_output = []
    alerts = []
    total_inventory_value = 0.0
    fixed_cost_per_sku = MONTHLY_FIXED_COSTS / NUM_SKUS

    for sku_id, batches in sorted(batches_by_sku.items()):
        product = products_by_sku.get(sku_id, {})

        total_units = sum(int(b.get("quantity", 0)) for b in batches)
        total_cost = sum(
            int(b.get("quantity", 0)) * float(b.get("unit_cost", 0))
            for b in batches
        )
        avg_cost = total_cost / total_units if total_units > 0 else 0.0

        price_d2c = float(product.get("unit_price_d2c", 0))
        price_b2b = float(product.get("unit_price_b2b", 0))

        margin_d2c = (price_d2c - avg_cost) / price_d2c if price_d2c > 0 else 0.0
        margin_b2b = (price_b2b - avg_cost) / price_b2b if price_b2b > 0 else 0.0

        margin_d2c_ok = margin_d2c >= MARGIN_TARGET_D2C
        margin_b2b_ok = margin_b2b >= MARGIN_TARGET_B2B

        alert = None
        if not margin_d2c_ok:
            alert = f"D2C margin {margin_d2c*100:.1f}% below target {MARGIN_TARGET_D2C*100:.0f}%"
            alerts.append({"sku_id": sku_id, "alert": alert})
        elif not margin_b2b_ok:
            alert = f"B2B margin {margin_b2b*100:.1f}% below target {MARGIN_TARGET_B2B*100:.0f}%"
            alerts.append({"sku_id": sku_id, "alert": alert})

        inventory_value = total_units * avg_cost
        total_inventory_value += inventory_value

        # --- A: Cost breakdown per SKU ---
        ingredients = float(product.get("cogs_ingredients", 0))
        packaging   = float(product.get("cogs_packaging", 0))
        copacker    = float(product.get("cogs_copacker", 0))
        other       = round(avg_cost - ingredients - packaging - copacker, 2)

        cost_breakdown = {
            "ingredients": ingredients,
            "packaging":   packaging,
            "copacker":    copacker,
            "other":       other,
        }
        cost_breakdown_pct = {
            "ingredients_pct": round(ingredients / avg_cost * 100, 1) if avg_cost > 0 else 0,
            "packaging_pct":   round(packaging   / avg_cost * 100, 1) if avg_cost > 0 else 0,
            "copacker_pct":    round(copacker     / avg_cost * 100, 1) if avg_cost > 0 else 0,
            "other_pct":       round(other        / avg_cost * 100, 1) if avg_cost > 0 else 0,
        }

        # --- B: Renegotiation opportunities ---
        renegotiation_flags = []
        for component, value in cost_breakdown.items():
            pct = value / avg_cost * 100 if avg_cost > 0 else 0
            if pct > 30:
                renegotiation_flags.append({
                    "component": component,
                    "value": value,
                    "pct_of_cogs": round(pct, 1),
                    "recommendation": (
                        f"{component.title()} represents {pct:.1f}% of unit cost "
                        f"— consider renegotiating with supplier"
                    ),
                })

        # --- C: Cost trend across batches ---
        batch_costs = sorted(
            [
                {
                    "batch_id": b.get("batch_id", ""),
                    "unit_cost": float(b.get("unit_cost", 0)),
                    "production_date": b.get("production_date", ""),
                }
                for b in batches
            ],
            key=lambda x: x["production_date"],
        )

        if len(batch_costs) >= 2:
            first_cost = batch_costs[0]["unit_cost"]
            last_cost  = batch_costs[-1]["unit_cost"]
            cost_trend_pct = round((last_cost - first_cost) / first_cost * 100, 1) if first_cost > 0 else 0
            cost_trend = (
                "increasing" if cost_trend_pct > 2
                else "decreasing" if cost_trend_pct < -2
                else "stable"
            )
        else:
            cost_trend_pct = 0
            cost_trend = "stable"

        batch_cost_trend = {
            "batches": batch_costs,
            "trend": cost_trend,
            "trend_pct": cost_trend_pct,
        }

        # --- D: Break-even analysis ---
        contrib_d2c = price_d2c - avg_cost
        contrib_b2b = price_b2b - avg_cost
        breakeven = {
            "units_d2c": math.ceil(fixed_cost_per_sku / contrib_d2c) if contrib_d2c > 0 else None,
            "units_b2b": math.ceil(fixed_cost_per_sku / contrib_b2b) if contrib_b2b > 0 else None,
            "monthly_fixed_allocated": round(fixed_cost_per_sku, 2),
        }

        skus_output.append({
            "sku_id":             sku_id,
            "sku_name":           product.get("name", sku_id),
            "weighted_avg_cost":  round(avg_cost, 2),
            "units_in_stock":     total_units,
            "inventory_value":    round(inventory_value, 2),
            "cost_breakdown":     cost_breakdown,
            "cost_breakdown_pct": cost_breakdown_pct,
            "renegotiation_flags": renegotiation_flags,
            "batch_cost_trend":   batch_cost_trend,
            "margin_d2c_pct":     round(margin_d2c * 100, 1),
            "margin_b2b_pct":     round(margin_b2b * 100, 1),
            "margin_d2c_ok":      margin_d2c_ok,
            "margin_b2b_ok":      margin_b2b_ok,
            "breakeven":          breakeven,
            "alert":              alert,
        })

    output = {
        "run_at":               datetime.now(timezone.utc).isoformat(),
        "skus":                 skus_output,
        "total_inventory_value": round(total_inventory_value, 2),
        "alerts":               alerts,
        "status":               "ok" if not alerts else "warning",
        "summary":              f"COGS tracked for {len(skus_output)} SKUs. {len(alerts)} alerts.",
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(REPORTS_DIR / "cogs_latest.json", "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log(output["status"], output)
    return output


if __name__ == "__main__":
    import sys as _sys
    params = json.loads(_sys.argv[1]) if len(_sys.argv) > 1 else {}
    result = run(params)
    print(json.dumps(result, indent=2, ensure_ascii=False))
