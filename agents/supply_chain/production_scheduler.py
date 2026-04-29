"""
Agent: production_scheduler
Department: Supply Chain
Function: Suggests next production run date and volume based on
          current stock, sales velocity and lead time.

SOP:
1. Load inventory data (current stock per SKU)
2. Load orders data (sales velocity last 30 days)
3. Calculate days of stock remaining per SKU
4. Factor in copacker lead time (14 days)
5. Suggest next batch date and volume
6. Save report and log
"""

import os, csv, json
from datetime import datetime, timezone, date, timedelta
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')

COPACKER_LEAD_TIME_DAYS = 14
SAFETY_STOCK_DAYS = 30
MIN_BATCH_SIZE = 6000
STANDARD_BATCH_SIZE = 12000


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
            'agent': 'production_scheduler',
            'department': 'supply_chain',
            'status': status,
            'summary': summary
        })


def run(params=None):
    """Suggest next production run per SKU."""
    inventory = _load_csv('inventory.csv')
    orders = _load_csv('orders.csv')
    products = _load_csv('products.csv')
    products_by_sku = {p['sku_id']: p for p in products}

    today = date.today()
    thirty_days_ago = (today - timedelta(days=30)).isoformat()

    # Sales velocity (units/day) per SKU last 30 days
    velocity_by_sku = {}
    for order in orders:
        if order.get('created_at', '') >= thirty_days_ago:
            sku = order.get('sku_id')
            qty = int(order.get('quantity', 0))
            if sku not in velocity_by_sku:
                velocity_by_sku[sku] = 0
            velocity_by_sku[sku] += qty

    for sku in velocity_by_sku:
        velocity_by_sku[sku] = round(velocity_by_sku[sku] / 30, 1)

    # Current available stock per SKU
    stock_by_sku = {}
    for batch in inventory:
        if batch.get('status') in ('active', 'warning'):
            sku = batch['sku_id']
            qty = int(batch.get('quantity', 0))
            reserved = int(batch.get('quantity_reserved', 0))
            if sku not in stock_by_sku:
                stock_by_sku[sku] = 0
            stock_by_sku[sku] += (qty - reserved)

    schedules = []
    alerts = []

    all_skus = set(list(stock_by_sku.keys()) + list(velocity_by_sku.keys()))

    for sku_id in all_skus:
        product = products_by_sku.get(sku_id, {})
        available = stock_by_sku.get(sku_id, 0)
        daily_velocity = velocity_by_sku.get(sku_id, 0)

        days_of_stock = round(available / daily_velocity) if daily_velocity > 0 else 999

        trigger_at_days = COPACKER_LEAD_TIME_DAYS + SAFETY_STOCK_DAYS
        days_until_trigger = days_of_stock - trigger_at_days

        if days_until_trigger <= 0:
            suggested_start = today
            urgency = "immediate"
        elif days_until_trigger <= 14:
            suggested_start = today + timedelta(days=days_until_trigger)
            urgency = "soon"
        else:
            suggested_start = today + timedelta(days=days_until_trigger)
            urgency = "planned"

        if daily_velocity > 0:
            batch_size = max(MIN_BATCH_SIZE, round(daily_velocity * 60 / 1000) * 1000)
            batch_size = min(batch_size, STANDARD_BATCH_SIZE)
        else:
            batch_size = MIN_BATCH_SIZE

        schedule = {
            "sku_id": sku_id,
            "sku_name": product.get('name', sku_id),
            "current_stock": available,
            "daily_velocity": daily_velocity,
            "days_of_stock": days_of_stock,
            "suggested_production_start": suggested_start.isoformat(),
            "suggested_delivery": (suggested_start + timedelta(days=COPACKER_LEAD_TIME_DAYS)).isoformat(),
            "suggested_batch_size": batch_size,
            "estimated_batch_cost": round(batch_size * float(product.get('unit_cost', 6.20)), 2),
            "urgency": urgency
        }

        schedules.append(schedule)

        if urgency in ('immediate', 'soon'):
            alerts.append({
                "sku_id": sku_id,
                "urgency": urgency,
                "message": f"{sku_id}: production needed by {suggested_start.isoformat()} — {days_of_stock} days of stock remaining"
            })

    status = "warning" if alerts else "ok"

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "schedules": schedules,
        "alerts": alerts,
        "status": status,
        "summary": f"Production schedule: {len(schedules)} SKUs analyzed. {len(alerts)} require attention."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'production_schedule_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(status, output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
