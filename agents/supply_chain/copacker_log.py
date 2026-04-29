"""
Agent: copacker_log
Department: Supply Chain
Function: Records and analyzes production runs from the copacker.
          Tracks yield, rejections, and cost vs budget per batch.

SOP:
1. Load purchase_orders.csv for delivered production orders
2. Cross-reference with inventory.csv batches
3. Calculate yield rate and cost variance per batch
4. Flag batches with yield < 95% or cost variance > 5%
5. Save report and log
"""

import os, csv, json
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')

YIELD_TARGET = 0.95
COST_VARIANCE_THRESHOLD = 0.05


def _load_csv(filename):
    path = os.path.join(DATA_DIR, filename)
    if not os.path.exists(path):
        return []
    with open(path, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def _log(status, summary):
    log_path = os.path.join(REPORTS_DIR, 'agent_log.csv')
    os.makedirs(REPORTS_DIR, exist_ok=True)
    file_exists = os.path.exists(log_path)
    with open(log_path, 'a', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=[
            'timestamp', 'agent', 'department', 'status', 'summary'
        ])
        if not file_exists:
            writer.writeheader()
        writer.writerow({
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'agent': 'copacker_log',
            'department': 'supply_chain',
            'status': status,
            'summary': summary
        })


def run(params=None):
    """Analyze copacker production runs."""
    purchase_orders = _load_csv('purchase_orders.csv')
    inventory = _load_csv('inventory.csv')

    batches_by_sku = {}
    for batch in inventory:
        sku = batch.get('sku_id', '')
        if sku not in batches_by_sku:
            batches_by_sku[sku] = []
        batches_by_sku[sku].append(batch)

    production_pos = [
        po for po in purchase_orders
        if po.get('supplier_name') == 'Fábrica Premium SP'
        or 'production' in po.get('notes', '').lower()
        or 'batch' in po.get('item_description', '').lower()
    ]

    batch_reports = []
    alerts = []

    for po in production_pos:
        sku_id = po.get('sku_id', '')
        ordered_qty = int(po.get('quantity', 0))
        unit_price_budgeted = float(po.get('unit_price', 0))
        status_po = po.get('status', '')

        matching_batch = None
        for batch in batches_by_sku.get(sku_id, []):
            if status_po in ('delivered', 'confirmed'):
                matching_batch = batch
                break

        if matching_batch:
            actual_qty = int(matching_batch.get('quantity', 0))
            actual_cost = float(matching_batch.get('unit_cost', unit_price_budgeted))
        else:
            actual_qty = ordered_qty
            actual_cost = unit_price_budgeted

        yield_rate = actual_qty / ordered_qty if ordered_qty > 0 else 1.0
        rejected_qty = ordered_qty - actual_qty
        cost_variance = (actual_cost - unit_price_budgeted) / unit_price_budgeted \
                        if unit_price_budgeted > 0 else 0

        report = {
            "po_number": po.get('po_number'),
            "sku_id": sku_id,
            "ordered_qty": ordered_qty,
            "received_qty": actual_qty,
            "rejected_qty": rejected_qty,
            "yield_rate_pct": round(yield_rate * 100, 1),
            "yield_ok": yield_rate >= YIELD_TARGET,
            "budgeted_unit_cost": unit_price_budgeted,
            "actual_unit_cost": actual_cost,
            "cost_variance_pct": round(cost_variance * 100, 1),
            "cost_variance_ok": abs(cost_variance) <= COST_VARIANCE_THRESHOLD,
            "total_actual_cost": round(actual_qty * actual_cost, 2),
            "status": status_po
        }

        batch_reports.append(report)

        if not report['yield_ok']:
            alerts.append({
                "po": po.get('po_number'),
                "type": "low_yield",
                "message": f"{po.get('po_number')}: yield {report['yield_rate_pct']}% below {YIELD_TARGET*100:.0f}% target — {rejected_qty} units rejected"
            })

        if not report['cost_variance_ok']:
            direction = "over" if cost_variance > 0 else "under"
            alerts.append({
                "po": po.get('po_number'),
                "type": "cost_variance",
                "message": f"{po.get('po_number')}: cost {direction} budget by {abs(report['cost_variance_pct'])}%"
            })

    avg_yield = sum(r['yield_rate_pct'] for r in batch_reports) / len(batch_reports) \
                if batch_reports else 100.0

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "batches_analyzed": len(batch_reports),
        "avg_yield_pct": round(avg_yield, 1),
        "batch_reports": batch_reports,
        "alerts": alerts,
        "status": "warning" if alerts else "ok",
        "summary": f"Copacker log: {len(batch_reports)} batches analyzed. Avg yield: {avg_yield:.1f}%. {len(alerts)} alerts."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'copacker_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(output['status'], output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
