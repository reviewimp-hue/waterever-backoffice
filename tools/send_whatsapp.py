"""
Tool: send_whatsapp
Sends messages via WhatsApp Business API (Meta Graph API v20.0).
No business logic — deterministic execution only.
"""

import os
import time
import uuid
import requests


def _get_credentials() -> tuple[str, str]:
    token = os.environ.get("WHATSAPP_API_TOKEN")
    phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")
    return token, phone_number_id


def _post_message(payload: dict) -> dict:
    token, phone_number_id = _get_credentials()
    if not token or not phone_number_id:
        return {"status": "error", "reason": "missing env vars: WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID"}

    url = f"https://graph.facebook.com/v20.0/{phone_number_id}/messages"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=10)
        data = response.json()
        if response.status_code == 200 and "messages" in data:
            return {"status": "ok", "message_id": data["messages"][0]["id"]}
        return {"status": "error", "reason": data.get("error", {}).get("message", str(data))}
    except requests.RequestException as exc:
        return {"status": "error", "reason": str(exc)}


def send_text_message(to: str, message: str) -> dict:
    """Send a plain text message via WhatsApp Business API."""
    payload = {
        "messaging_product": "whatsapp",
        "to": to,
        "type": "text",
        "text": {"body": message},
    }
    return _post_message(payload)


def send_template_message(to: str, template_name: str, language: str = "pt_BR") -> dict:
    """Send a pre-approved template message."""
    payload = {
        "messaging_product": "whatsapp",
        "to": to,
        "type": "template",
        "template": {
            "name": template_name,
            "language": {"code": language},
        },
    }
    return _post_message(payload)


def send_broadcast(contacts: list, message: str) -> dict:
    """Send same text message to multiple contacts with a 1s pause between sends."""
    sent = 0
    failed = 0
    errors = []

    for contact in contacts:
        result = send_text_message(to=contact, message=message)
        if result["status"] == "ok":
            sent += 1
        else:
            failed += 1
            errors.append({"to": contact, "reason": result.get("reason", "unknown")})
        time.sleep(1)

    return {"sent": sent, "failed": failed, "errors": errors}
