"""
Agent: expiry_monitor
Department: Supply Chain
Function: Monitors batch expiry dates. Flags batches expiring
          within 30 days. Suggests promotional action to clear stock.

SOP:
1. Load all active batches from inventory.csv
2. Calculate days until expiry for each batch
3. Flag batches expiring in <= 30 days
4. Generate promotion suggestion using Claude API
5. Save report and log
"""

import os, csv, json
import anthropic
from datetime import datetime, timezone, date
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')

EXPIRY_WARNING_DAYS = 30
EXPIRY_CRITICAL_DAYS = 15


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
            'agent': 'expiry_monitor',
            'department': 'supply_chain',
            'status': status,
            'summary': summary
        })


def _suggest_promotion(batch: dict, days_left: int) -> str:
    """Use Claude to suggest promotion strategy for at-risk batch."""
    try:
        client = anthropic.Anthropic()

        prompt = f"""
Water Ever — premium functional hydration brand (quiet luxury positioning).

A batch is expiring soon and needs to be cleared:
- SKU: {batch.get('sku_id')} — {batch.get('batch_id')}
- Units remaining: {batch.get('quantity')}
- Days until expiry: {days_left}
- Unit cost: R$ {batch.get('unit_cost')}

Suggest a short promotion strategy (2-3 sentences max) to clear this stock
while maintaining the brand's quiet luxury positioning.
No aggressive discounts — think exclusive offers, bundle deals, or B2B bulk offers.
Write in Brazilian Portuguese.
"""
        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=200,
            messages=[{"role": "user", "content": prompt}]
        )
        return message.content[0].text.strip()
    except Exception as e:
        return f"Manual review recommended — {days_left} days remaining."


def run(params=None):
    """Monitor batch expiry dates and flag at-risk stock."""
    inventory = _load_csv('inventory.csv')
    today = date.today()

    at_risk_batches = []
    all_batches_status = []

    for batch in inventory:
        if batch.get('status') not in ('active', 'warning'):
            continue

        expiry_str = batch.get('expiry_date', '')
        if not expiry_str:
            continue

        try:
            expiry_date = date.fromisoformat(expiry_str)
            days_left = (expiry_date - today).days
        except ValueError:
            continue

        qty = int(batch.get('quantity', 0))

        batch_status = {
            "batch_id": batch.get('batch_id'),
            "sku_id": batch.get('sku_id'),
            "quantity": qty,
            "expiry_date": expiry_str,
            "days_until_expiry": days_left,
            "risk_level": "critical" if days_left <= EXPIRY_CRITICAL_DAYS
                          else "warning" if days_left <= EXPIRY_WARNING_DAYS
                          else "ok"
        }

        all_batches_status.append(batch_status)

        if days_left <= EXPIRY_WARNING_DAYS and qty > 0:
            print(f"[expiry_monitor] At-risk: {batch.get('batch_id')} — {days_left} days left, {qty} units")

            suggestion = _suggest_promotion(batch, days_left)

            at_risk_batches.append({
                **batch_status,
                "inventory_value_at_risk": round(qty * float(batch.get('unit_cost', 0)), 2),
                "promotion_suggestion": suggestion
            })

    alerts = [b for b in at_risk_batches if b['risk_level'] in ('critical', 'warning')]
    status = "critical" if any(b['risk_level'] == 'critical' for b in alerts) \
             else "warning" if alerts else "ok"

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "batches_scanned": len(all_batches_status),
        "at_risk_batches": at_risk_batches,
        "alerts": alerts,
        "total_value_at_risk": round(sum(b.get('inventory_value_at_risk', 0) for b in at_risk_batches), 2),
        "status": status,
        "summary": f"Expiry scan: {len(at_risk_batches)} at-risk batches, R$ {sum(b.get('inventory_value_at_risk', 0) for b in at_risk_batches):,.2f} at risk."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'expiry_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(status, output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
