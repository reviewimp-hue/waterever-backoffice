"""
Agent: supplier_tracker
Department: Supply Chain
Function: Tracks supplier performance monthly.
          Scores each supplier on: lead time accuracy,
          price stability, and delivery quality.

SOP:
1. Load suppliers.csv and purchase_orders.csv
2. For each supplier, analyze delivered POs
3. Score: lead time accuracy, price variance, delivery rate
4. Flag suppliers with score < 70
5. Save monthly scorecard and log
"""

import os, csv, json
from datetime import datetime, timezone, date
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')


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
            'agent': 'supplier_tracker',
            'department': 'supply_chain',
            'status': status,
            'summary': summary
        })


def _score_supplier(supplier: dict, pos: list) -> dict:
    """Calculate performance score for a supplier based on PO history."""
    supplier_name = supplier.get('name', '')
    supplier_pos = [
        po for po in pos
        if po.get('supplier_name') == supplier_name
        or po.get('supplier_id') == supplier.get('id')
    ]

    if not supplier_pos:
        return {
            "supplier_name": supplier_name,
            "total_pos": 0,
            "score": None,
            "note": "No PO history"
        }

    delivered_pos = [po for po in supplier_pos if po.get('status') == 'delivered']
    total_pos = len(supplier_pos)
    delivered_count = len(delivered_pos)

    # Delivery rate (40% of score)
    delivery_rate = delivered_count / total_pos if total_pos > 0 else 0
    delivery_score = delivery_rate * 40

    # Lead time accuracy (40% of score)
    lead_time_scores = []
    expected_lead = int(supplier.get('lead_time_days', 14))

    for po in delivered_pos:
        ordered = po.get('ordered_at', '')
        received = po.get('received_at', '')

        if ordered and received:
            try:
                ordered_date = date.fromisoformat(ordered[:10])
                received_date = date.fromisoformat(received[:10])
                actual_days = (received_date - ordered_date).days
                variance = abs(actual_days - expected_lead) / expected_lead
                lead_time_scores.append(max(0, 1 - variance))
            except Exception:
                lead_time_scores.append(0.8)
        else:
            lead_time_scores.append(0.8)

    avg_lead_score = sum(lead_time_scores) / len(lead_time_scores) if lead_time_scores else 0.8
    lead_time_score = avg_lead_score * 40

    # Price stability (20% of score)
    prices = [float(po.get('unit_price', 0)) for po in supplier_pos if po.get('unit_price')]
    if len(prices) >= 2:
        price_variance = (max(prices) - min(prices)) / min(prices) if min(prices) > 0 else 0
        price_score = max(0, (1 - price_variance * 5)) * 20
    else:
        price_score = 16  # default 80% if not enough data

    total_score = round(delivery_score + lead_time_score + price_score, 1)

    return {
        "supplier_name": supplier_name,
        "supplier_type": supplier.get('type', ''),
        "total_pos": total_pos,
        "delivered_pos": delivered_count,
        "delivery_rate_pct": round(delivery_rate * 100, 1),
        "avg_lead_time_score": round(avg_lead_score * 100, 1),
        "price_stability_score": round(price_score / 20 * 100, 1),
        "total_score": total_score,
        "grade": "A" if total_score >= 90 else
                 "B" if total_score >= 75 else
                 "C" if total_score >= 60 else "D",
        "flag": total_score < 70,
        "recommendation": "Renegotiate or find alternative supplier" if total_score < 70
                          else "Performance acceptable" if total_score < 85
                          else "Preferred supplier — maintain relationship"
    }


def run(params=None):
    """Generate monthly supplier scorecard."""
    suppliers = _load_csv('suppliers.csv')
    purchase_orders = _load_csv('purchase_orders.csv')

    scorecards = []
    alerts = []

    for supplier in suppliers:
        if supplier.get('active', 'true').lower() != 'true':
            continue

        scorecard = _score_supplier(supplier, purchase_orders)
        scorecards.append(scorecard)

        if scorecard.get('flag'):
            alerts.append({
                "supplier": supplier.get('name'),
                "score": scorecard.get('total_score'),
                "message": f"{supplier.get('name')} score {scorecard.get('total_score')}/100 — {scorecard.get('recommendation')}"
            })

        print(f"[supplier_tracker] {supplier.get('name')}: {scorecard.get('total_score')}/100 ({scorecard.get('grade')})")

    scorecards.sort(key=lambda x: x.get('total_score') or 0, reverse=True)

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "period": datetime.now().strftime('%Y-%m'),
        "suppliers_evaluated": len(scorecards),
        "scorecards": scorecards,
        "alerts": alerts,
        "top_supplier": scorecards[0]['supplier_name'] if scorecards else None,
        "at_risk_suppliers": [s['supplier_name'] for s in scorecards if s.get('flag')],
        "status": "warning" if alerts else "ok",
        "summary": f"Supplier tracker: {len(scorecards)} evaluated. {len(alerts)} flagged for review."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'supplier_scorecard_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(output['status'], output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
