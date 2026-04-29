"""
Flask routes — Quotes (Propostas Comerciais)
"""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from flask import Blueprint, jsonify, request

from tools.save_quote import (
    delete_quote,
    get_quote_by_id,
    load_quotes,
    save_quote,
    update_quote_status,
)
from tools.render_quote_html import render_quote_html

quotes_bp = Blueprint('quotes', __name__)


@quotes_bp.route('/quotes', methods=['GET'])
def get_quotes():
    status_filter = request.args.get('status')
    customer_id = request.args.get('customer_id')
    rows = load_quotes(status_filter=status_filter, customer_id=customer_id)
    return jsonify(rows)


@quotes_bp.route('/quotes', methods=['POST'])
def create_quote():
    body = request.get_json(force=True)
    if not body:
        return jsonify({'error': 'Request body required'}), 400

    required = ['customer_place_id', 'items']
    for field in required:
        if field not in body:
            return jsonify({'error': f'Missing field: {field}'}), 400

    # Enrich items with sku_name if not provided
    from tools.load_config import get_skus
    sku_map = {p['id']: p['name'] for p in get_skus(active_only=False)}

    items = body.get('items', [])
    for item in items:
        if 'sku_name' not in item or not item['sku_name']:
            item['sku_name'] = sku_map.get(item.get('sku_id', ''), item.get('sku_id', ''))

    quote_data = {
        'customer_place_id': body.get('customer_place_id', ''),
        'customer_name': body.get('customer_name', ''),
        'customer_phone': body.get('customer_phone', ''),
        'customer_address': body.get('customer_address', ''),
        'items': items,
        'discount_pct': float(body.get('discount_pct', 0)),
        'valid_days': int(body.get('valid_days', 30)),
        'notes': body.get('notes', ''),
    }

    record = save_quote(quote_data)
    return jsonify(record), 201


@quotes_bp.route('/quotes/<quote_id>/status', methods=['PATCH'])
def patch_quote_status(quote_id):
    body = request.get_json(force=True)
    if not body or 'status' not in body:
        return jsonify({'error': 'status field required'}), 400

    allowed = {'sent', 'accepted', 'rejected', 'cancelled', 'draft'}
    status = body['status']
    if status not in allowed:
        return jsonify({'error': f'Invalid status. Allowed: {allowed}'}), 400

    updated = update_quote_status(quote_id, status)
    if not updated:
        return jsonify({'error': 'Quote not found'}), 404

    quote = get_quote_by_id(quote_id)
    return jsonify(quote)


@quotes_bp.route('/quotes/<quote_id>', methods=['DELETE'])
def delete_quote_route(quote_id):
    deleted = delete_quote(quote_id)
    if not deleted:
        return jsonify({'error': 'Quote not found'}), 404
    return jsonify({'success': True})


@quotes_bp.route('/quotes/<quote_id>/html', methods=['GET'])
def quote_html(quote_id):
    quotes = load_quotes()
    quote = next((q for q in quotes if q.get('id') == quote_id), None)
    if not quote:
        return jsonify({'status': 'error', 'reason': 'not found'}), 404

    html = render_quote_html(quote)
    return html, 200, {'Content-Type': 'text/html; charset=utf-8'}
