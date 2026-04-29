"""
Tool: send_email
Sends emails via Gmail API using OAuth2 token.
Reads credentials from config/gmail_token.json.

Usage:
    from tools.send_email import send_email
    result = send_email(
        to="contact@academia.com.br",
        subject="Water Ever — Proposta Comercial",
        body_html="<p>Olá...</p>",
        body_text="Olá..."
    )
"""

import os
import base64
import json
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

CONFIG_DIR = os.path.join(os.path.dirname(__file__), '..', 'config')
TOKEN_PATH = os.path.join(CONFIG_DIR, 'gmail_token.json')
SCOPES = [
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.readonly'
]


def _get_service():
    """Build Gmail API service from saved token."""
    if not os.path.exists(TOKEN_PATH):
        raise RuntimeError(f"Gmail token not found at {TOKEN_PATH}. Run OAuth flow first.")

    creds = Credentials.from_authorized_user_file(TOKEN_PATH, SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            from google.auth.transport.requests import Request
            creds.refresh(Request())
            with open(TOKEN_PATH, 'w') as f:
                f.write(creds.to_json())
        else:
            raise RuntimeError("Gmail token expired. Re-run OAuth flow.")

    return build('gmail', 'v1', credentials=creds)


def send_email(
    to: str,
    subject: str,
    body_html: str,
    body_text: str = None,
    from_name: str = "Water Ever",
    reply_to: str = None
) -> dict:
    """
    Send an email via Gmail API.

    Returns:
        {status: "ok", message_id: str} or {status: "error", reason: str}
    """
    try:
        service = _get_service()

        message = MIMEMultipart('alternative')
        message['To'] = to
        message['Subject'] = subject
        message['From'] = f"{from_name} <me>"
        if reply_to:
            message['Reply-To'] = reply_to

        if body_text:
            message.attach(MIMEText(body_text, 'plain', 'utf-8'))

        message.attach(MIMEText(body_html, 'html', 'utf-8'))

        raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
        result = service.users().messages().send(
            userId='me',
            body={'raw': raw}
        ).execute()

        print(f"[send_email] Sent to {to} — message_id: {result.get('id')}")
        return {
            "status": "ok",
            "message_id": result.get('id'),
            "to": to,
            "subject": subject
        }

    except HttpError as e:
        reason = str(e)
        print(f"[send_email] HttpError sending to {to}: {reason}")
        return {"status": "error", "reason": reason, "to": to}

    except Exception as e:
        reason = str(e)
        print(f"[send_email] Error sending to {to}: {reason}")
        return {"status": "error", "reason": reason, "to": to}


def read_inbox(max_results: int = 10, query: str = "") -> list[dict]:
    """
    Read recent emails from Gmail inbox.

    Returns list of {message_id, from, subject, date, snippet}
    """
    try:
        service = _get_service()

        results = service.users().messages().list(
            userId='me',
            maxResults=max_results,
            q=query or "in:inbox"
        ).execute()

        messages = results.get('messages', [])
        emails = []

        for msg in messages:
            detail = service.users().messages().get(
                userId='me',
                id=msg['id'],
                format='metadata',
                metadataHeaders=['From', 'Subject', 'Date']
            ).execute()

            headers = {
                h['name']: h['value']
                for h in detail.get('payload', {}).get('headers', [])
            }

            emails.append({
                "message_id": msg['id'],
                "from": headers.get('From', ''),
                "subject": headers.get('Subject', ''),
                "date": headers.get('Date', ''),
                "snippet": detail.get('snippet', '')
            })

        return emails

    except Exception as e:
        print(f"[send_email] Error reading inbox: {e}")
        return []


if __name__ == "__main__":
    result = send_email(
        to="waterever.mail@gmail.com",
        subject="Water Ever — Gmail API Test",
        body_html="<h2>Gmail API funcionando!</h2><p>Integração Water Ever OK.</p>",
        body_text="Gmail API funcionando! Integração Water Ever OK."
    )
    print(result)
