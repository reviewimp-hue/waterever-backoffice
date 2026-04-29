"""
Routes: /api/leads
Handles lead generation, listing, and import to CRM.
"""

import sys
import os

# Allow imports from project root
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from flask import Blueprint, request, jsonify, Response
from tools.scrape_google_maps import scrape_google_maps
from tools.enrich_lead import enrich_lead
from tools.save_lead import save_lead, load_leads, update_lead_field, update_customer_field, leads_as_csv_string, copy_to_customers
from tools.scrape_email import scrape_email
from tools.load_config import config, get_b2b_categories

_lead_gen = config["lead_generation"]
_DEFAULT_MIN_RATING = _lead_gen["default_min_rating"]

leads_bp = Blueprint("leads", __name__)


@leads_bp.route("/leads/generate", methods=["POST"])
def generate_leads():
    """
    Run lead generation + enrichment pipeline.

    Body:
        {
            countries:  list[str],   e.g. ["BR"]
            states:     list[str],   e.g. ["SP", "RJ"]   — optional
            cities:     list[str],   e.g. ["São Paulo"]  — optional
            categories: list[str],
            min_rating: float        default 3.5
        }

    Search strategy (decided inside scrape_google_maps):
        - cities provided  → geocode each city + nearby search per city × category
        - only states      → text search "{category} {state} Brazil"
        - no location      → text search "{category} Brazil"

    Returns:
        {status: "ok", total: int, leads: [...]}
    """
    body = request.get_json(silent=True) or {}

    countries  = body.get("countries", ["BR"])
    states     = body.get("states", [])
    cities     = body.get("cities", [])
    categories = body.get("categories", [])
    min_rating = float(body.get("min_rating", 0))

    if not categories:
        return jsonify({"status": "error", "message": "categories list is required"}), 400

    try:
        # Step 1 — Scrape Google Maps
        places = scrape_google_maps(
            countries=countries,
            states=states,
            cities=cities,
            categories=categories,
            min_rating=min_rating,
        )

        # Step 2 — Enrich each place and save
        enriched_leads = []
        for place in places:
            lead = enrich_lead(place)
            save_lead(lead)
            enriched_leads.append(lead)

        return jsonify({
            "status": "ok",
            "total": len(enriched_leads),
            "leads": enriched_leads,
        })

    except RuntimeError as e:
        return jsonify({"status": "error", "reason": str(e)}), 500
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@leads_bp.route("/leads", methods=["GET"])
def list_leads():
    """Return all leads from data/leads.csv as JSON."""
    leads = load_leads()
    return jsonify({"status": "ok", "total": len(leads), "leads": leads})


@leads_bp.route("/leads/import", methods=["POST"])
def import_leads():
    """
    Import selected leads to customers.csv and mark them in leads.csv.

    Body: {place_ids: [str]}
    Returns: {status: "ok", imported: int}
    """
    body = request.get_json(silent=True) or {}
    place_ids = body.get("place_ids", [])

    if not place_ids:
        return jsonify({"status": "error", "message": "place_ids list is required"}), 400

    try:
        print(f"[import] Importing {len(place_ids)} leads: {place_ids}")

        # Copy to customers.csv
        imported = copy_to_customers(place_ids)
        print(f"[import] copy_to_customers returned: {imported} new records")

        # Mark as imported in leads.csv
        for pid in place_ids:
            update_lead_field(pid, "lead_status", "imported")

        print(f"[import] Done. Returning: {{status: ok, imported: {imported}}}")
        return jsonify({"status": "ok", "imported": imported})

    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@leads_bp.route("/leads/enrich", methods=["POST"])
def enrich_lead_route():
    """
    Re-enrich a single lead by place_id.

    Body: {place_id: str}
    Returns: {status: "ok", lead: {...}}
    """
    body = request.get_json(silent=True) or {}
    place_id = body.get("place_id", "").strip()

    if not place_id:
        return jsonify({"status": "error", "message": "place_id is required"}), 400

    leads = load_leads()
    lead = next((l for l in leads if l.get("place_id") == place_id), None)
    if not lead:
        return jsonify({"status": "error", "message": "lead not found"}), 404

    try:
        enriched = enrich_lead(lead)

        # Update every changed field in leads.csv
        for field, value in enriched.items():
            if str(value or "") != str(lead.get(field) or ""):
                update_lead_field(place_id, field, value or "")

        # Attempt email scraping if still missing after enrich_lead
        if not enriched.get("company_email") and enriched.get("website"):
            email = scrape_email(enriched["website"])
            if email:
                enriched["company_email"] = email
                update_lead_field(place_id, "company_email", email)

        # Mirror to customers.csv if already imported
        if enriched.get("imported") or lead.get("imported"):
            for field in ("cnpj", "company_name", "company_email", "company_size", "enrichment_status", "phone"):
                val = enriched.get(field, "")
                update_customer_field(place_id, field, val or "")

        return jsonify({"status": "ok", "lead": enriched})

    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@leads_bp.route("/leads/scrape-email", methods=["GET"])
def scrape_email_route():
    """
    Test route: scrape email from a given website URL.

    Query params:
        website: str — e.g. https://lifefitness.com.br

    Returns:
        {status: "ok", email: str|None}
    """
    website = request.args.get("website", "").strip()
    if not website:
        return jsonify({"status": "error", "message": "website param is required"}), 400

    try:
        email = scrape_email(website)
        return jsonify({"status": "ok", "email": email})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@leads_bp.route("/leads/export", methods=["GET"])
def export_leads_csv():
    """Download leads.csv directly."""
    csv_content = leads_as_csv_string()
    return Response(
        csv_content,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads.csv"},
    )
