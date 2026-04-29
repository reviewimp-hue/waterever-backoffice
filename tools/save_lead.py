"""
Tool: save_lead
Persists a lead dict to data/leads.csv.
Appends if file exists, creates with headers if not.
Deduplicates by place_id before saving.

Usage:
    from tools.save_lead import save_lead, load_leads, update_lead_field, copy_to_customers
    save_lead(lead_dict)
"""

import os
import csv
import io
from datetime import datetime, timezone

DATA_DIR      = os.path.join(os.path.dirname(__file__), "..", "data")
LEADS_CSV     = os.path.join(DATA_DIR, "leads.csv")
CUSTOMERS_CSV = os.path.join(DATA_DIR, "customers.csv")

FIELDS = [
    "id", "place_id", "name", "category", "address", "neighborhood",
    "city", "state", "phone", "website", "rating", "rating_count",
    "contact_missing", "enrichment_status", "cnpj", "company_name",
    "company_email", "company_size", "lead_status", "source", "created_at",
    "imported", "imported_at",
]

CUSTOMER_FIELDS = FIELDS + ["type", "status", "notes"]


def _read_existing_ids(filepath: str, id_field: str = "place_id") -> set[str]:
    """Return set of id_field values already present in a CSV file."""
    if not os.path.exists(filepath):
        return set()
    with open(filepath, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return {row.get(id_field, "") for row in reader if row.get(id_field)}


def save_lead(lead: dict) -> bool:
    """
    Append a single lead to data/leads.csv.
    Returns True if saved, False if duplicate (place_id already exists).
    """
    os.makedirs(DATA_DIR, exist_ok=True)

    existing_ids = _read_existing_ids(LEADS_CSV)
    if lead.get("place_id") and lead["place_id"] in existing_ids:
        return False

    file_exists = os.path.exists(LEADS_CSV)
    with open(LEADS_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore")
        if not file_exists:
            writer.writeheader()
        writer.writerow(lead)

    return True


def load_leads() -> list[dict]:
    """Return all leads from data/leads.csv as a list of dicts."""
    if not os.path.exists(LEADS_CSV):
        return []
    with open(LEADS_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return list(reader)


def update_lead_field(place_id: str, field: str, value: str) -> bool:
    """
    Update a single field on the row matching place_id.
    Rewrites the entire CSV. Returns True if row was found and updated.
    """
    if not os.path.exists(LEADS_CSV):
        return False

    leads = load_leads()
    updated = False
    for lead in leads:
        if lead.get("place_id") == place_id:
            lead[field] = value
            updated = True

    if updated:
        with open(LEADS_CSV, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=FIELDS, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(leads)

    return updated


def copy_to_customers(place_ids: list[str]) -> int:
    """
    Copy leads matching the given place_ids to data/customers.csv.
    Adds type='b2b', imported_at=ISO datetime, status='new'.
    Deduplicates by place_id.
    Returns count of newly imported records.
    """
    os.makedirs(DATA_DIR, exist_ok=True)

    leads = load_leads()
    leads_by_pid = {l["place_id"]: l for l in leads if l.get("place_id")}
    print(f"[copy_to_customers] leads.csv has {len(leads)} rows, {len(leads_by_pid)} with place_id")

    existing_customer_ids = _read_existing_ids(CUSTOMERS_CSV)
    file_exists = os.path.exists(CUSTOMERS_CSV)
    print(f"[copy_to_customers] customers.csv exists={file_exists}, existing ids={len(existing_customer_ids)}")

    matched = [pid for pid in place_ids if pid in leads_by_pid and pid not in existing_customer_ids]
    print(f"[copy_to_customers] Found {len(matched)} leads to copy (requested {len(place_ids)}, already imported {len([p for p in place_ids if p in existing_customer_ids])})")

    imported = 0
    now = datetime.now(timezone.utc).isoformat()

    with open(CUSTOMERS_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CUSTOMER_FIELDS, extrasaction="ignore")
        if not file_exists:
            writer.writeheader()

        for pid in place_ids:
            if pid in existing_customer_ids:
                continue
            lead = leads_by_pid.get(pid)
            if not lead:
                print(f"[copy_to_customers] WARNING: place_id '{pid}' not found in leads.csv")
                continue
            customer = dict(lead)
            customer["type"]        = "b2b"
            customer["imported_at"] = now
            customer["status"]      = "new"
            writer.writerow(customer)
            imported += 1

    print(f"[copy_to_customers] Saved {imported} new customers to {CUSTOMERS_CSV}")
    return imported


def update_customer_field(place_id: str, field: str, value: str) -> bool:
    """
    Update a single field on the customer row matching place_id.
    Rewrites the entire customers CSV. Returns True if row was found and updated.
    """
    if not os.path.exists(CUSTOMERS_CSV):
        return False

    customers = load_customers()
    updated = False
    for c in customers:
        if c.get("place_id") == place_id:
            c[field] = value
            updated = True

    if updated:
        with open(CUSTOMERS_CSV, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CUSTOMER_FIELDS, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(customers)

    return updated


def load_customers(type_filter: str | None = None) -> list[dict]:
    """Return customers from data/customers.csv, optionally filtered by type."""
    if not os.path.exists(CUSTOMERS_CSV):
        return []
    with open(CUSTOMERS_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    if type_filter:
        rows = [r for r in rows if r.get("type") == type_filter]
    return rows


def leads_as_csv_string() -> str:
    """Return the full leads.csv content as a UTF-8 string (for download)."""
    if not os.path.exists(LEADS_CSV):
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=FIELDS)
        writer.writeheader()
        return output.getvalue()
    with open(LEADS_CSV, encoding="utf-8") as f:
        return f.read()
