"""
Routes: /api/whatsapp
Handles WhatsApp Business API send, broadcast, webhook, and conversation history.
"""

import csv
import json
import os
import uuid
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from tools.send_whatsapp import send_broadcast, send_template_message, send_text_message

whatsapp_bp = Blueprint("whatsapp", __name__)

CONVERSATIONS_CSV = os.path.join("data", "whatsapp_conversations.csv")
CSV_FIELDNAMES = ["id", "from", "message", "timestamp", "direction", "status", "agent_response"]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _ensure_csv():
    if not os.path.exists(CONVERSATIONS_CSV):
        with open(CONVERSATIONS_CSV, "w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=CSV_FIELDNAMES)
            writer.writeheader()


def _append_row(row: dict):
    _ensure_csv()
    with open(CONVERSATIONS_CSV, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDNAMES)
        writer.writerow(row)


def _read_all_rows() -> list:
    _ensure_csv()
    with open(CONVERSATIONS_CSV, "r", encoding="utf-8") as f:
        return list(csv.DictReader(f))


# ---------------------------------------------------------------------------
# Send routes
# ---------------------------------------------------------------------------

@whatsapp_bp.route("/whatsapp/send", methods=["POST"])
def send():
    """Send a plain text message to one contact."""
    body = request.get_json()
    if not body or "to" not in body or "message" not in body:
        return jsonify({"status": "error", "message": "missing fields: to, message"}), 400

    result = send_text_message(to=body["to"], message=body["message"])
    status_code = 200 if result["status"] == "ok" else 502
    return jsonify(result), status_code


@whatsapp_bp.route("/whatsapp/broadcast", methods=["POST"])
def broadcast():
    """Send same message to multiple contacts."""
    body = request.get_json()
    if not body or "contacts" not in body or "message" not in body:
        return jsonify({"status": "error", "message": "missing fields: contacts, message"}), 400

    if not isinstance(body["contacts"], list):
        return jsonify({"status": "error", "message": "contacts must be a list"}), 400

    result = send_broadcast(contacts=body["contacts"], message=body["message"])
    return jsonify(result)


# ---------------------------------------------------------------------------
# Webhook
# ---------------------------------------------------------------------------

@whatsapp_bp.route("/whatsapp/webhook", methods=["GET"])
def webhook_verify():
    """Handle Meta webhook verification challenge."""
    verify_token = os.environ.get("WHATSAPP_WEBHOOK_VERIFY_TOKEN", "waterever_webhook_2026")
    mode = request.args.get("hub.mode")
    token = request.args.get("hub.verify_token")
    challenge = request.args.get("hub.challenge")

    if mode == "subscribe" and token == verify_token:
        return challenge, 200

    return jsonify({"status": "error", "message": "verification failed"}), 403


@whatsapp_bp.route("/whatsapp/webhook", methods=["POST"])
def webhook_receive():
    """Receive incoming messages from Meta and persist to CSV."""
    payload = request.get_json(silent=True) or {}

    try:
        entries = payload.get("entry", [])
        for entry in entries:
            for change in entry.get("changes", []):
                value = change.get("value", {})
                for msg in value.get("messages", []):
                    row = {
                        "id": str(uuid.uuid4()),
                        "from": msg.get("from", ""),
                        "message": msg.get("text", {}).get("body", ""),
                        "timestamp": msg.get("timestamp", datetime.now(timezone.utc).isoformat()),
                        "direction": "inbound",
                        "status": "new",
                        "agent_response": "",
                    }
                    _append_row(row)
    except Exception:
        pass  # Meta requires 200 immediately — never block on processing errors

    return jsonify({"status": "ok"}), 200


# ---------------------------------------------------------------------------
# Conversations
# ---------------------------------------------------------------------------

@whatsapp_bp.route("/whatsapp/conversations", methods=["GET"])
def conversations():
    """Return all conversations grouped by phone number, sorted by timestamp desc."""
    rows = _read_all_rows()

    # Group by sender phone number
    grouped: dict = {}
    for row in rows:
        phone = row.get("from", "unknown")
        grouped.setdefault(phone, []).append(row)

    # Sort messages within each group by timestamp desc
    result = []
    for phone, messages in grouped.items():
        messages_sorted = sorted(messages, key=lambda r: r.get("timestamp", ""), reverse=True)
        result.append({
            "phone": phone,
            "total_messages": len(messages_sorted),
            "last_message": messages_sorted[0].get("timestamp"),
            "messages": messages_sorted,
        })

    # Sort groups by last message desc
    result.sort(key=lambda g: g.get("last_message") or "", reverse=True)
    return jsonify({"status": "ok", "data": result})


# ---------------------------------------------------------------------------
# Test route
# ---------------------------------------------------------------------------

@whatsapp_bp.route("/whatsapp/test", methods=["GET"])
def test_send():
    """Send a test message to WHATSAPP_TEST_NUMBER to verify the integration."""
    test_number = os.environ.get("WHATSAPP_TEST_NUMBER")
    if not test_number:
        return jsonify({"status": "error", "message": "env var WHATSAPP_TEST_NUMBER not set"}), 400

    result = send_text_message(to=test_number, message="Teste Water Ever — integração WhatsApp ativa.")
    status_code = 200 if result["status"] == "ok" else 502
    return jsonify(result), status_code
