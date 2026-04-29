from flask import Blueprint, jsonify, request
import json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

mi_bp = Blueprint('market_intelligence', __name__)

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')
CONFIG_PATH = os.path.join(DATA_DIR, 'market_intelligence_config.json')


def _load_json(path):
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


@mi_bp.route('/market-intelligence/config', methods=['GET'])
def get_config():
    """Return available segments, countries and competitors."""
    config = _load_json(CONFIG_PATH)
    if not config:
        return jsonify({"status": "error", "reason": "Config not found"}), 404
    return jsonify({"status": "ok", "config": config})


@mi_bp.route('/market-intelligence/config/segments', methods=['POST'])
def add_segment():
    """Add a custom segment to the config."""
    body = request.get_json() or {}
    label = body.get('label', '').strip()
    keywords = body.get('keywords', [])

    if not label:
        return jsonify({"status": "error", "reason": "label required"}), 400

    config = _load_json(CONFIG_PATH) or {"segments": [], "countries": [], "competitors": []}

    import uuid, re
    new_segment = {
        "id": re.sub(r'[^a-z0-9_]', '_', label.lower()),
        "label": label,
        "label_ptbr": label,
        "label_de": label,
        "keywords": keywords if keywords else [label.lower()],
        "custom": True
    }
    config['segments'].append(new_segment)

    with open(CONFIG_PATH, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2, ensure_ascii=False)

    return jsonify({"status": "ok", "segment": new_segment})


@mi_bp.route('/market-intelligence/config/competitors', methods=['POST'])
def add_competitor():
    """Add a competitor to track."""
    body = request.get_json() or {}
    name = body.get('name', '').strip()

    if not name:
        return jsonify({"status": "error", "reason": "name required"}), 400

    config = _load_json(CONFIG_PATH) or {"segments": [], "countries": [], "competitors": []}

    new_competitor = {
        "name": name,
        "country": body.get('country', ''),
        "segment": body.get('segment', ''),
        "instagram": body.get('instagram'),
        "website": body.get('website'),
        "custom": True
    }
    config['competitors'].append(new_competitor)

    with open(CONFIG_PATH, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2, ensure_ascii=False)

    return jsonify({"status": "ok", "competitor": new_competitor})


@mi_bp.route('/market-intelligence/run', methods=['POST'])
def run_intelligence():
    """Run market intelligence search with user-defined params."""
    from agents.marketing.market_intelligence import run
    body = request.get_json() or {}

    params = {
        "segments": body.get('segments', ['functional_beverages']),
        "countries": body.get('countries', ['BR']),
        "custom_segment": body.get('custom_segment', ''),
        "custom_countries": body.get('custom_countries', []),
        "max_articles": body.get('max_articles', 15),
        "timeframe": body.get('timeframe', '7d')
    }

    try:
        result = run(params)
        return jsonify({"status": "ok", "result": result})
    except Exception as e:
        return jsonify({"status": "error", "reason": str(e)}), 500


@mi_bp.route('/market-intelligence/latest', methods=['GET'])
def get_latest():
    """Return latest market intelligence report."""
    data = _load_json(os.path.join(REPORTS_DIR, 'market_intelligence_latest.json'))
    if not data:
        return jsonify({"status": "error", "reason": "No report yet. Run a search first."}), 404
    return jsonify({"status": "ok", "data": data})


@mi_bp.route('/market-intelligence/history', methods=['GET'])
def get_history():
    """Return search history."""
    data = _load_json(os.path.join(REPORTS_DIR, 'market_intelligence_history.json'))
    return jsonify({"status": "ok", "history": data or []})


@mi_bp.route('/market-intelligence/generate-report', methods=['POST'])
def generate_report():
    """Generate strategic MI report from latest market intelligence articles."""
    from agents.marketing.mi_report import run
    try:
        result = run()
        return jsonify({'status': 'ok', 'result': result})
    except Exception as e:
        return jsonify({'status': 'error', 'reason': str(e)}), 500


@mi_bp.route('/market-intelligence/report', methods=['GET'])
def get_report():
    """Return latest MI report."""
    data = _load_json(os.path.join(REPORTS_DIR, 'mi_report_latest.json'))
    if not data:
        return jsonify({'status': 'error', 'reason': 'No report yet. Generate one first.'}), 404
    return jsonify({'status': 'ok', 'data': data})


@mi_bp.route('/market-intelligence/articles/<article_id>/bookmark', methods=['PATCH'])
def bookmark_article(article_id):
    """Bookmark or unbookmark an article."""
    body = request.get_json() or {}
    bookmarked = body.get('bookmarked', True)

    latest_path = os.path.join(REPORTS_DIR, 'market_intelligence_latest.json')
    data = _load_json(latest_path)
    if not data:
        return jsonify({"status": "error", "reason": "No report found"}), 404

    for article in data.get('articles', []):
        if article.get('id') == article_id:
            article['bookmarked'] = bookmarked
            break

    with open(latest_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    return jsonify({"status": "ok", "article_id": article_id, "bookmarked": bookmarked})
