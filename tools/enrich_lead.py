"""
Tool: enrich_lead
Merges Google Maps place data with ReceitaWS company data into a unified lead record.

Usage:
    from tools.enrich_lead import enrich_lead
    lead = enrich_lead(place_data, company_data)
"""

import uuid
from datetime import datetime, timezone


def enrich_lead(place_data: dict, company_data: dict) -> dict:
    """
    Merge Google Maps place data and ReceitaWS company data.

    Returns a unified lead dict with enrichment_status, lead_status,
    source, and created_at fields.
    """
    enrichment_status = company_data.get("enrichment_status", "none")

    # Phone: prefer ReceitaWS if Maps didn't have one
    phone = place_data.get("phone") or company_data.get("phone") or None

    # Address: prefer Maps (more precise location)
    address = place_data.get("address") or company_data.get("address") or ""

    lead = {
        "id": str(uuid.uuid4()),
        "place_id": place_data.get("place_id", ""),
        "name": place_data.get("name") or company_data.get("company_name", ""),
        "company_name": company_data.get("company_name") or place_data.get("name", ""),
        "cnpj": company_data.get("cnpj") or None,
        "address": address,
        "city": place_data.get("city", ""),
        "state": place_data.get("state", ""),
        "phone": phone,
        "email": company_data.get("email") or None,
        "google_rating": place_data.get("rating"),
        "lat": place_data.get("lat"),
        "lng": place_data.get("lng"),
        "category": place_data.get("category", ""),
        "company_size": company_data.get("size") or None,
        "company_status": _map_company_status(company_data.get("status", "")),
        "registration_date": company_data.get("registration_date") or None,
        "enrichment_status": enrichment_status,
        "lead_status": "new",
        "source": "google_maps",
        "contact_missing": phone is None,
        "email_invalid": False,
        "email_bounced": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "last_contact": None,
    }

    return lead


def _map_company_status(raw: str) -> str:
    """Normalize ReceitaWS situacao to active/inactive/unknown."""
    if not raw:
        return "unknown"
    lower = raw.lower()
    if "ativa" in lower:
        return "active"
    if "inapta" in lower or "baixada" in lower or "suspensa" in lower:
        return "inactive"
    return "unknown"
