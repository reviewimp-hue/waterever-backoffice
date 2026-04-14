"""
Tool: save_lead
Persists a lead dict to data/leads.csv.
Appends if file exists, creates with headers if not.
Deduplicates by place_id before saving.

Usage:
    from tools.save_lead import save_lead, load_leads, update_lead_field
    save_lead(lead_dict)
"""

import os
import csv
import io

DATA_DIR  = os.path.join(os.path.dirname(__file__), "..", "data")
LEADS_CSV = os.path.join(DATA_DIR, "leads.csv")

FIELDS = [
    "id", "place_id", "name", "company_name", "cnpj",
    "address", "city", "state", "phone", "email",
    "google_rating", "lat", "lng", "category",
    "company_size", "company_status", "registration_date",
    "enrichment_status", "lead_status", "source",
    "contact_missing", "email_invalid", "email_bounced",
    "created_at", "last_contact",
]


def _read_existing_ids() -> set[str]:
    """Return set of place_ids already in leads.csv."""
    if not os.path.exists(LEADS_CSV):
        return set()
    with open(LEADS_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        return {row.get("place_id", "") for row in reader if row.get("place_id")}


def save_lead(lead: dict) -> bool:
    """
    Append a single lead to data/leads.csv.
    Returns True if saved, False if duplicate (place_id already exists).
    """
    os.makedirs(DATA_DIR, exist_ok=True)

    existing_ids = _read_existing_ids()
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


def leads_as_csv_string() -> str:
    """Return the full leads.csv content as a UTF-8 string (for download)."""
    if not os.path.exists(LEADS_CSV):
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=FIELDS)
        writer.writeheader()
        return output.getvalue()
    with open(LEADS_CSV, encoding="utf-8") as f:
        return f.read()
