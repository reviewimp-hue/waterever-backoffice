from flask import Blueprint, jsonify, request
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

sc_agents_bp = Blueprint('sc_agents', __name__)
REPORTS_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'reports')


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return None
    with open(path) as f:
        return json.load(f)


@sc_agents_bp.route('/supply-chain/agents/run-all', methods=['POST'])
def run_all_sc_agents():
    """Run all 6 supply chain agents in sequence."""
    from agents.supply_chain.inventory_tracker import run as run_inventory
    from agents.supply_chain.low_stock_alert import run as run_alert
    from agents.supply_chain.expiry_monitor import run as run_expiry
    from agents.supply_chain.production_scheduler import run as run_schedule
    from agents.supply_chain.copacker_log import run as run_copacker
    from agents.supply_chain.supplier_tracker import run as run_supplier

    results = {}
    try:
        results['inventory'] = run_inventory()
        results['low_stock_alert'] = run_alert()
        results['expiry_monitor'] = run_expiry()
        results['production_schedule'] = run_schedule()
        results['copacker_log'] = run_copacker()
        results['supplier_tracker'] = run_supplier()
        return jsonify({"status": "ok", "results": results})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@sc_agents_bp.route('/supply-chain/agents/run-all', methods=['GET'])
def get_all_sc_reports():
    """Return latest report from all agents."""
    return jsonify({
        "status": "ok",
        "inventory": _load_json('inventory_latest.json'),
        "expiry": _load_json('expiry_latest.json'),
        "production_schedule": _load_json('production_schedule_latest.json'),
        "copacker": _load_json('copacker_latest.json'),
        "supplier_scorecard": _load_json('supplier_scorecard_latest.json'),
    })


@sc_agents_bp.route('/supply-chain/agents/inventory', methods=['GET'])
def get_inventory_report():
    data = _load_json('inventory_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@sc_agents_bp.route('/supply-chain/agents/expiry', methods=['GET'])
def get_expiry_report():
    data = _load_json('expiry_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@sc_agents_bp.route('/supply-chain/agents/production-schedule', methods=['GET'])
def get_production_schedule():
    data = _load_json('production_schedule_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@sc_agents_bp.route('/supply-chain/agents/copacker', methods=['GET'])
def get_copacker_report():
    data = _load_json('copacker_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@sc_agents_bp.route('/supply-chain/agents/suppliers', methods=['GET'])
def get_supplier_scorecard():
    data = _load_json('supplier_scorecard_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@sc_agents_bp.route('/supply-chain/agents/log', methods=['GET'])
def get_agent_log():
    import csv
    log_path = os.path.join(REPORTS_DIR, 'agent_log.csv')
    if not os.path.exists(log_path):
        return jsonify({"status": "ok", "logs": []})
    rows = []
    with open(log_path, newline='', encoding='utf-8') as f:
        for row in csv.DictReader(f):
            rows.append(row)
    rows.reverse()
    return jsonify({"status": "ok", "logs": rows})
