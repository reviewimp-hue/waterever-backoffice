"""
Routes: /api/crm, /api/customers
Handles CRM records, lead status management, and customer listing.
"""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

from flask import Blueprint, request, jsonify
from tools.save_lead import load_leads, update_lead_field, load_customers, update_customer_field

crm_bp = Blueprint("crm", __name__)


@crm_bp.route("/crm", methods=["GET"])
def list_crm():
    """
    Return all CRM records.
    Optional query params: status, source
    """
    leads = load_leads()
    status_filter = request.args.get("status")
    source_filter = request.args.get("source")

    if status_filter:
        leads = [l for l in leads if l.get("lead_status") == status_filter]
    if source_filter:
        leads = [l for l in leads if l.get("source") == source_filter]

    return jsonify({"status": "ok", "data": leads})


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

    updated = update_lead_field(lead_id, "lead_status", body["status"])
    if not updated:
        return jsonify({"status": "error", "message": "lead not found"}), 404

    return jsonify({"status": "ok", "data": {"id": lead_id, "status": body["status"]}})


@crm_bp.route("/customers/<customer_id>/status", methods=["PATCH"])
def update_customer_status(customer_id: str):
    """
    Update customer status.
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

    updated = update_customer_field(customer_id, "status", body["status"])
    if not updated:
        return jsonify({"status": "error", "message": "customer not found"}), 404

    return jsonify({"status": "ok", "data": {"id": customer_id, "status": body["status"]}})


@crm_bp.route("/customers/<customer_id>/notes", methods=["PATCH"])
def update_customer_notes(customer_id: str):
    """
    Update customer notes.
    Body: {notes: "..."}
    """
    body = request.get_json()
    if body is None or "notes" not in body:
        return jsonify({"status": "error", "message": "missing field: notes"}), 400

    updated = update_customer_field(customer_id, "notes", body["notes"])
    if not updated:
        return jsonify({"status": "error", "message": "customer not found"}), 404

    return jsonify({"status": "ok", "data": {"id": customer_id}})


@crm_bp.route("/customers", methods=["GET"])
def list_customers():
    """
    Return customers from data/customers.csv.
    Optional query param: type (e.g. 'b2b', 'd2c')
    """
    type_filter = request.args.get("type")
    customers = load_customers(type_filter=type_filter)
    return jsonify({"status": "ok", "customers": customers})
