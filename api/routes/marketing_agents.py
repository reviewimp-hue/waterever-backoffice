from flask import Blueprint, jsonify, request
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

marketing_bp = Blueprint('marketing_agents', __name__)
REPORTS_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'reports')


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return None
    with open(path) as f:
        return json.load(f)


@marketing_bp.route('/marketing/agents/run-all', methods=['POST'])
def run_all_marketing_agents():
    """Run all 4 marketing agents in sequence."""
    from agents.marketing.content_calendar import run as run_calendar
    from agents.marketing.instagram_caption import run as run_caption
    from agents.marketing.tiktok_script import run as run_tiktok
    from agents.marketing.performance_report import run as run_perf

    results = {}
    try:
        results['content_calendar'] = run_calendar()
        results['instagram_caption'] = run_caption({
            "sku_id": "WE-001", "format": "reels", "objective": "brand_awareness"
        })
        results['tiktok_script'] = run_tiktok({
            "sku_id": "WE-003", "duration_seconds": 30, "hook_style": "statement"
        })
        results['performance_report'] = run_perf()
        return jsonify({"status": "ok", "results": results})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@marketing_bp.route('/marketing/agents/content-calendar', methods=['GET'])
def get_content_calendar():
    data = _load_json('content_calendar_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@marketing_bp.route('/marketing/agents/captions-queue', methods=['GET'])
def get_captions_queue():
    data = _load_json('captions_queue.json')
    return jsonify({"status": "ok", "data": data or []})


@marketing_bp.route('/marketing/agents/captions-queue/<item_id>/approve', methods=['PATCH'])
def approve_caption(item_id):
    """Approve or reject a caption from the queue."""
    body = request.get_json() or {}
    action = body.get('action', 'approve')

    queue_path = os.path.join(REPORTS_DIR, 'captions_queue.json')
    if not os.path.exists(queue_path):
        return jsonify({"status": "error", "reason": "Queue not found"}), 404

    with open(queue_path) as f:
        queue = json.load(f)

    from datetime import datetime, timezone
    for item in queue:
        if item.get('id') == item_id:
            item['status'] = 'approved' if action == 'approve' else 'rejected'
            item['reviewed_at'] = datetime.now(timezone.utc).isoformat()
            break

    with open(queue_path, 'w', encoding='utf-8') as f:
        json.dump(queue, f, indent=2, ensure_ascii=False)

    return jsonify({"status": "ok", "action": action, "item_id": item_id})


@marketing_bp.route('/marketing/agents/tiktok-queue', methods=['GET'])
def get_tiktok_queue():
    data = _load_json('tiktok_queue.json')
    return jsonify({"status": "ok", "data": data or []})


@marketing_bp.route('/marketing/agents/performance', methods=['GET'])
def get_performance_report():
    data = _load_json('performance_report_latest.json')
    if not data:
        return jsonify({"status": "error", "reason": "Run agents first"}), 404
    return jsonify({"status": "ok", "data": data})


@marketing_bp.route('/marketing/agents/generate-caption', methods=['POST'])
def generate_caption():
    """Generate a single caption on demand."""
    from agents.marketing.instagram_caption import run
    body = request.get_json() or {}
    try:
        result = run(body)
        return jsonify({"status": "ok", "result": result})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@marketing_bp.route('/marketing/agents/generate-tiktok', methods=['POST'])
def generate_tiktok():
    """Generate a single TikTok script on demand."""
    from agents.marketing.tiktok_script import run
    body = request.get_json() or {}
    try:
        result = run(body)
        return jsonify({"status": "ok", "result": result})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500
