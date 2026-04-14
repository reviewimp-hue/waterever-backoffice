"""
Routes: /api/leads
Handles lead generation and import into CRM.
"""

from flask import Blueprint, request, jsonify

leads_bp = Blueprint("leads", __name__)


@leads_bp.route("/leads/generate", methods=["POST"])
def generate_leads():
    """
    Trigger lead generation + enrichment pipeline.
    Body: {city, state, radius_km, category}
    Agents: lead_generation → lead_enrichment
    """
    # TODO: validate body, invoke agents/sales/lead_generation.py
    # then agents/sales/lead_enrichment.py, return enriched results
    return jsonify({"status": "ok", "data": []})


@leads_bp.route("/leads", methods=["GET"])
def list_leads():
    """
    Return all generated (not yet imported) leads.
    """
    # TODO: load from data/leads.csv or PostgreSQL
    return jsonify({"status": "ok", "data": []})


@leads_bp.route("/leads/import", methods=["POST"])
def import_leads():
    """
    Import selected leads into CRM.
    Body: {lead_ids: [str]}
    """
    # TODO: validate body, write selected leads to CRM data layer
    return jsonify({"status": "ok", "data": []})
