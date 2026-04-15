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
from tools.fetch_receitaws import fetch_receitaws
from tools.enrich_lead import enrich_lead
from tools.save_lead import save_lead, load_leads, update_lead_field, leads_as_csv_string
from tools.load_config import config, get_b2b_categories
import time

_lead_gen = config["lead_generation"]
_DEFAULT_RADIUS_KM = _lead_gen["default_radius_km"]
_DEFAULT_MIN_RATING = _lead_gen["default_min_rating"]

leads_bp = Blueprint("leads", __name__)


@leads_bp.route("/leads/generate", methods=["POST"])
def generate_leads():
    """
    Run lead generation + enrichment pipeline.

    Body:
        {
            countries: list[str],   e.g. ["BR"]
            states:    list[str],   e.g. ["SP", "RJ"]
            cities:    list[str],   e.g. ["São Paulo", "Campinas"]
            radius_km: int,
            categories: list[str],
            min_rating: float       default 3.5
        }

    Returns:
        {status: "ok", total: int, leads: [...]}
    """
    body = request.get_json(silent=True) or {}

    countries   = body.get("countries", ["BR"])
    states      = body.get("states", [])
    cities      = body.get("cities", [])
    radius_km   = int(body.get("radius_km", _DEFAULT_RADIUS_KM))
    categories  = body.get("categories", [])
    min_rating  = float(body.get("min_rating", _DEFAULT_MIN_RATING))

    if not cities:
        return jsonify({"status": "error", "message": "cities list is required"}), 400
    if not categories:
        return jsonify({"status": "error", "message": "categories list is required"}), 400

    # Step 1 — Scrape Google Maps
    try:
        places = scrape_google_maps(
            countries=countries,
            states=states,
            cities=cities,
            radius_km=radius_km,
            categories=categories,
            min_rating=min_rating,
        )
    except RuntimeError as e:
        return jsonify({"status": "error", "message": str(e)}), 500

    # Step 2 — Enrich each place with ReceitaWS (CNPJ not available from Maps)
    # Maps does not return CNPJ — enrichment uses partial status for all leads.
    # CNPJ would need to be matched by name/address (future agent task).
    enriched_leads = []
    for place in places:
        company_data = {"enrichment_status": "partial"}  # No CNPJ from Maps
        lead = enrich_lead(place, company_data)
        saved = save_lead(lead)
        if saved:
            enriched_leads.append(lead)
        else:
            # Already existed — still return it in the response
            enriched_leads.append(lead)
        # Free tier: pause between ReceitaWS calls if we had a CNPJ to look up
        # time.sleep(20)  — only needed when calling fetch_receitaws

    return jsonify({
        "status": "ok",
        "total": len(enriched_leads),
        "leads": enriched_leads,
    })


@leads_bp.route("/leads", methods=["GET"])
def list_leads():
    """Return all leads from data/leads.csv as JSON."""
    leads = load_leads()
    return jsonify({"status": "ok", "total": len(leads), "leads": leads})


@leads_bp.route("/leads/import", methods=["POST"])
def import_leads():
    """
    Mark selected leads as imported in leads.csv.

    Body: {place_ids: [str]}
    Returns: {status: "ok", imported: int}
    """
    body = request.get_json(silent=True) or {}
    place_ids = body.get("place_ids", [])

    if not place_ids:
        return jsonify({"status": "error", "message": "place_ids list is required"}), 400

    imported = 0
    for pid in place_ids:
        updated = update_lead_field(pid, "lead_status", "imported")
        if updated:
            imported += 1

    return jsonify({"status": "ok", "imported": imported})


@leads_bp.route("/leads/export", methods=["GET"])
def export_leads_csv():
    """Download leads.csv directly."""
    csv_content = leads_as_csv_string()
    return Response(
        csv_content,
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads.csv"},
    )
