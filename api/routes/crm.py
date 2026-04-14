"""
Routes: /api/crm
Handles CRM records and lead status management.
"""

from flask import Blueprint, request, jsonify

crm_bp = Blueprint("crm", __name__)


@crm_bp.route("/crm", methods=["GET"])
def list_crm():
    """
    Return all CRM records.
    Optional query params: status, source
    """
    # TODO: load from data/leads.csv or PostgreSQL, apply filters
    return jsonify({"status": "ok", "data": []})


@crm_bp.route("/crm/<lead_id>/status", methods=["PATCH"])
def update_status(lead_id: str):
    """
    Update lead status.
    Body: {status: "new|contacted|replied|qualified|closed"}
    """
    body = request.get_json()
    if not body or "status" not in body:
        return jsonify({"status": "error", "message": "missing field: status"}), 400

    valid_statuses = {"new", "contacted", "replied", "qualified", "closed"}
    if body["status"] not in valid_statuses:
        return jsonify({
            "status": "error",
            "message": f"invalid status. must be one of: {sorted(valid_statuses)}"
        }), 400

    # TODO: update record in data layer
    return jsonify({"status": "ok", "data": {"id": lead_id, "status": body["status"]}})
