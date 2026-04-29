from flask import Blueprint, jsonify, request
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

sales_agents_bp = Blueprint('sales_agents', __name__)
REPORTS_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'reports')


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return None
    with open(path) as f:
        return json.load(f)


@sales_agents_bp.route('/sales/email-outreach/run', methods=['POST'])
def run_email_outreach():
    from agents.sales.email_outreach import run
    body = request.get_json() or {}
    max_emails = body.get('max_emails', 5)
    try:
        result = run({"max_emails": max_emails})
        return jsonify({"status": "ok", "result": result})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@sales_agents_bp.route('/sales/email-outreach/latest', methods=['GET'])
def get_outreach_latest():
    data = _load_json('email_outreach_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "No outreach data yet"}), 404
    return jsonify({"status": "ok", "data": data})


@sales_agents_bp.route('/sales/lead-qualifier/run', methods=['POST'])
def run_lead_qualifier():
    from agents.sales.lead_qualifier import run
    try:
        result = run()
        return jsonify({"status": "ok", "result": result})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@sales_agents_bp.route('/sales/lead-qualifier/latest', methods=['GET'])
def get_qualifier_latest():
    data = _load_json('lead_qualifier_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "No qualifier data yet"}), 404
    return jsonify({"status": "ok", "data": data})


@sales_agents_bp.route('/sales/send-email', methods=['POST'])
def send_single_email():
    from tools.send_email import send_email
    body = request.get_json()
    if not body or not body.get('to') or not body.get('subject'):
        return jsonify({"status": "error", "reason": "Missing required fields: to, subject"}), 400
    try:
        result = send_email(
            to=body['to'],
            subject=body['subject'],
            body_html=body.get('body_html', body.get('body', '')),
            body_text=body.get('body_text', '')
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500
