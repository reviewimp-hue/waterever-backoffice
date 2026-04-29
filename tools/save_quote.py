import csv
import json
import os
import uuid
from datetime import datetime, timedelta, timezone

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'data')
QUOTES_CSV = os.path.join(DATA_DIR, 'quotes.csv')

FIELDS = [
    'id', 'quote_number', 'customer_place_id', 'customer_name',
    'customer_phone', 'customer_address', 'status', 'created_at',
    'valid_until', 'subtotal', 'discount_pct', 'discount_value',
    'total', 'notes', 'items', 'sent_at', 'accepted_at',
    'rejected_at', 'created_by',
]


def _next_quote_number() -> str:
    if not os.path.exists(QUOTES_CSV):
        return 'WE-Q-001'
    with open(QUOTES_CSV, encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    if not rows:
        return 'WE-Q-001'
    nums = []
    for r in rows:
        try:
            n = int(r.get('quote_number', '').split('-')[-1])
            nums.append(n)
        except ValueError:
            pass
    next_num = max(nums) + 1 if nums else 1
    return f'WE-Q-{next_num:03d}'


def save_quote(quote: dict) -> dict:
    os.makedirs(DATA_DIR, exist_ok=True)
    now = datetime.now(timezone.utc)
    valid_days = int(quote.pop('valid_days', 30))

    items = quote.get('items', [])
    subtotal = sum(float(i.get('unit_price', 0)) * int(i.get('qty', 0)) for i in items)
    discount_pct = float(quote.get('discount_pct', 0))
    discount_value = subtotal * (discount_pct / 100)
    total = subtotal - discount_value

    record = {
        'id': str(uuid.uuid4()),
        'quote_number': _next_quote_number(),
        'customer_place_id': quote.get('customer_place_id', ''),
        'customer_name': quote.get('customer_name', ''),
        'customer_phone': quote.get('customer_phone', ''),
        'customer_address': quote.get('customer_address', ''),
        'status': 'draft',
        'created_at': now.isoformat(),
        'valid_until': (now + timedelta(days=valid_days)).isoformat(),
        'subtotal': round(subtotal, 2),
        'discount_pct': discount_pct,
        'discount_value': round(discount_value, 2),
        'total': round(total, 2),
        'notes': quote.get('notes', ''),
        'items': json.dumps(items, ensure_ascii=False),
        'sent_at': '',
        'accepted_at': '',
        'rejected_at': '',
        'created_by': 'backoffice',
    }

    file_exists = os.path.exists(QUOTES_CSV)
    with open(QUOTES_CSV, 'a', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, extrasaction='ignore')
        if not file_exists:
            writer.writeheader()
        writer.writerow(record)

    return record


def load_quotes(status_filter: str = None, customer_id: str = None) -> list:
    if not os.path.exists(QUOTES_CSV):
        return []
    with open(QUOTES_CSV, encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    if status_filter:
        rows = [r for r in rows if r.get('status') == status_filter]
    if customer_id:
        rows = [r for r in rows if r.get('customer_place_id') == customer_id]
    return sorted(rows, key=lambda r: r.get('created_at', ''), reverse=True)


def get_quote_by_id(quote_id: str) -> dict | None:
    if not os.path.exists(QUOTES_CSV):
        return None
    with open(QUOTES_CSV, encoding='utf-8') as f:
        for row in csv.DictReader(f):
            if row.get('id') == quote_id:
                return row
    return None


def update_quote_status(quote_id: str, status: str) -> bool:
    if not os.path.exists(QUOTES_CSV):
        return False
    with open(QUOTES_CSV, encoding='utf-8') as f:
        rows = list(csv.DictReader(f))
    now = datetime.now(timezone.utc).isoformat()
    updated = False
    for r in rows:
        if r.get('id') == quote_id:
            r['status'] = status
            if status == 'sent':
                r['sent_at'] = now
            elif status == 'accepted':
                r['accepted_at'] = now
            elif status == 'rejected':
                r['rejected_at'] = now
            updated = True
            break
    if updated:
        with open(QUOTES_CSV, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=FIELDS, extrasaction='ignore')
            writer.writeheader()
            writer.writerows(rows)
    return updated


def delete_quote(quote_id: str) -> bool:
    return update_quote_status(quote_id, 'cancelled')
