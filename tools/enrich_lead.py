"""
Tool: enrich_lead
Merges Google Maps place data with ReceitaWS company data into a unified lead record.

Strategy:
  1. Check if place_data already has a CNPJ → use it directly
  2. If no CNPJ → search by company name + city via BrasilAPI
  3. If CNPJ found → call ReceitaWS for full company data
  4. If nothing found → mark as partial / none

Usage:
    from tools.enrich_lead import enrich_lead
    lead = enrich_lead(place_data)
"""

import time
import uuid
from datetime import datetime, timezone


def enrich_lead(place_data: dict) -> dict:
    """
    Enrich a lead with ReceitaWS company data.

    Returns a unified lead dict with all FIELDS-compatible keys,
    enrichment_status, lead_status, source, and created_at.
    """
    from tools.fetch_receitaws import fetch_receitaws, search_cnpj_by_name
    from tools.scrape_email import scrape_email

    lead = dict(place_data)

    cnpj = lead.get("cnpj", "").strip() if lead.get("cnpj") else ""

    # Step 1: try to find CNPJ by name if not already present
    if not cnpj:
        company_name = lead.get("name", "")
        city = lead.get("city", "")
        if company_name:
            print(f"[enrich_lead] Searching CNPJ for: {company_name}")
            cnpj = search_cnpj_by_name(company_name, city) or ""
            if cnpj:
                print(f"[enrich_lead] Found CNPJ: {cnpj} for {company_name}")
            time.sleep(1)  # rate limit between BrasilAPI calls

    # Step 2: fetch full data from ReceitaWS if CNPJ found
    if cnpj:
        time.sleep(20)  # ReceitaWS free tier rate limit
        company_data = fetch_receitaws(cnpj)

        if company_data.get("enrichment_status") == "full":
            lead.update({
                "id":               lead.get("id") or str(uuid.uuid4()),
                "cnpj":             company_data.get("cnpj", cnpj),
                "company_name":     company_data.get("company_name", ""),
                "company_email":    company_data.get("email", ""),
                "company_size":     company_data.get("size", ""),
                "phone":            lead.get("phone") or company_data.get("phone"),
                "enrichment_status": "full",
                "lead_status":      lead.get("lead_status") or "new",
                "source":           lead.get("source") or "google_maps",
                "created_at":       lead.get("created_at") or datetime.now(timezone.utc).isoformat(),
            })
            lead.setdefault("contact_missing", lead.get("phone") is None)
            # Step 3a: scrape email if ReceitaWS didn't provide one
            if not lead.get("company_email"):
                website = lead.get("website", "")
                if website:
                    print(f"[enrich_lead] Scraping email from: {website}")
                    email = scrape_email(website)
                    if email:
                        lead["company_email"] = email
                        print(f"[enrich_lead] Email found: {email}")
            return lead

    # Step 3: partial enrichment — save CNPJ if found, mark enrichment accordingly
    lead.update({
        "id":               lead.get("id") or str(uuid.uuid4()),
        "cnpj":             cnpj,
        "company_name":     lead.get("company_name", ""),
        "company_email":    lead.get("company_email", ""),
        "company_size":     lead.get("company_size", ""),
        "enrichment_status": "partial" if cnpj else "none",
        "lead_status":      lead.get("lead_status") or "new",
        "source":           lead.get("source") or "google_maps",
        "created_at":       lead.get("created_at") or datetime.now(timezone.utc).isoformat(),
    })
    lead.setdefault("contact_missing", lead.get("phone") is None)

    # Step 4: scrape email as fallback even without ReceitaWS data
    if not lead.get("company_email"):
        website = lead.get("website", "")
        if website:
            print(f"[enrich_lead] Scraping email from: {website}")
            email = scrape_email(website)
            if email:
                lead["company_email"] = email
                print(f"[enrich_lead] Email found: {email}")

    return lead
