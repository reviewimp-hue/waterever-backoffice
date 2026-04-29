"""
Agent: lead_qualifier
Department: Sales
Function: Classify B2B leads by interest level based on email replies,
          WhatsApp interactions, and profile data.
          Routes leads through the sales pipeline automatically.

SOP:
1. Load all customers with status "contacted"
2. Check Gmail inbox for replies from lead emails
3. Analyze reply sentiment using Claude API
4. Classify: hot (replied positively), warm (opened/replied neutrally), cold (no reply)
5. Update lead status in customers.csv
6. Flag hot leads for immediate follow-up
7. Log execution

Classification rules:
- hot: replied with interest, asked for pricing/samples, requested meeting
- warm: replied but neutral, needs follow-up
- cold: no reply in 7+ days after contact
- qualified: expressed clear purchase intent
"""

import os
from dotenv import load_dotenv
load_dotenv()

import csv
import json
import time
import sys
import anthropic
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')
CUSTOMERS_CSV = os.path.join(DATA_DIR, 'customers.csv')

STATUS_MAP = {
    'qualified': 'qualified',
    'hot': 'replied',
    'warm': 'replied',
    'cold': 'contacted',
}


def _load_customers() -> list[dict]:
    if not os.path.exists(CUSTOMERS_CSV):
        return []
    with open(CUSTOMERS_CSV, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def _update_customer(place_id: str, updates: dict):
    customers = _load_customers()
    for c in customers:
        if c.get('place_id') == place_id:
            for k, v in updates.items():
                c[k] = v

    fieldnames = list(customers[0].keys()) if customers else []
    with open(CUSTOMERS_CSV, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction='ignore')
        writer.writeheader()
        writer.writerows(customers)


def _check_replies(lead_email: str, lead_name: str) -> list[dict]:
    """
    Check Gmail inbox for replies from a specific lead.
    Uses thread-based detection to find actual replies.
    """
    try:
        from tools.send_email import _get_service
        service = _get_service()

        query = f"from:{lead_email} in:inbox"

        results = service.users().messages().list(
            userId='me',
            maxResults=5,
            q=query
        ).execute()

        messages = results.get('messages', [])

        if not messages:
            print(f"[lead_qualifier] No replies found for {lead_name} ({lead_email})")
            return []

        emails = []
        for msg in messages:
            detail = service.users().messages().get(
                userId='me',
                id=msg['id'],
                format='metadata',
                metadataHeaders=['From', 'Subject', 'Date', 'In-Reply-To']
            ).execute()

            headers = {
                h['name']: h['value']
                for h in detail.get('payload', {}).get('headers', [])
            }

            from_header = headers.get('From', '')

            # Only count as reply if it's NOT from our own account
            our_email = 'waterever.mail@gmail.com'
            if our_email.lower() in from_header.lower():
                print(f"[lead_qualifier] Skipping — email is from our own account: {from_header}")
                continue

            emails.append({
                "message_id": msg['id'],
                "from": from_header,
                "subject": headers.get('Subject', ''),
                "date": headers.get('Date', ''),
                "snippet": detail.get('snippet', ''),
                "is_reply": bool(headers.get('In-Reply-To'))
            })

        print(f"[lead_qualifier] Found {len(emails)} real replies for {lead_name}")
        return emails

    except Exception as e:
        print(f"[lead_qualifier] Error checking replies for {lead_email}: {e}")
        return []


def _classify_reply(reply_text: str, lead_name: str) -> dict:
    """Use Claude API to classify email reply sentiment and intent."""
    try:
        client = anthropic.Anthropic(api_key=os.environ.get('ANTHROPIC_API_KEY'))

        prompt = f"""
Analyze this email reply from {lead_name} to a Water Ever B2B sales email.
Classify the lead's interest level.

Reply snippet:
{reply_text[:500]}

Return ONLY valid JSON:
{{
  "classification": "hot|warm|cold|qualified",
  "confidence": 0.0-1.0,
  "intent": "brief description of what the lead wants",
  "recommended_action": "what the sales team should do next",
  "urgency": "high|medium|low"
}}

Classification guide:
- qualified: explicit purchase intent, asked for invoice/samples/pricing
- hot: positive interest, wants to learn more, asked questions
- warm: replied but noncommittal or asking to contact later
- cold: negative, not interested, or asking to unsubscribe
"""

        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=300,
            messages=[{"role": "user", "content": prompt}]
        )

        import re
        content = message.content[0].text.strip()

        # Strip markdown code blocks
        if '```' in content:
            blocks = content.split('```')
            for block in blocks:
                block = block.strip()
                if block.startswith('json'):
                    block = block[4:].strip()
                if block.startswith('{'):
                    content = block
                    break

        # Remove trailing commas before } or ] (common Claude JSON error)
        content = re.sub(r',\s*([}\]])', r'\1', content)

        # Remove comments (// or /* */)
        content = re.sub(r'//.*?\n', '\n', content)

        try:
            return json.loads(content.strip())
        except json.JSONDecodeError as e:
            print(f"[lead_qualifier] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e

    except Exception as e:
        print(f"[lead_qualifier] Classification error: {e}")
        return {
            "classification": "warm",
            "confidence": 0.5,
            "intent": "unknown",
            "recommended_action": "manual review needed",
            "urgency": "low"
        }


def _log(status: str, output: dict):
    log_path = os.path.join(REPORTS_DIR, 'agent_log.csv')
    os.makedirs(REPORTS_DIR, exist_ok=True)
    file_exists = os.path.exists(log_path)
    with open(log_path, 'a', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=[
            'timestamp', 'agent', 'department', 'status', 'summary'
        ])
        if not file_exists:
            writer.writeheader()
        writer.writerow({
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'agent': 'lead_qualifier',
            'department': 'sales',
            'status': status,
            'summary': output.get('summary', '')
        })


def run(params=None):
    """Qualify B2B leads based on email replies and profile data."""
    customers = _load_customers()
    now = datetime.now(timezone.utc)

    to_qualify = [
        c for c in customers
        if c.get('type') == 'b2b'
        and c.get('lead_status') in ('contacted', 'replied')
        and c.get('last_contact', '') > ''
    ]

    print(f"[lead_qualifier] Qualifying {len(to_qualify)} contacted leads")

    results = []
    hot_leads = []
    qualified_leads = []
    cold_leads = []

    for lead in to_qualify:
        email = lead.get('company_email') or lead.get('email', '')
        lead_name = lead.get('name', '')
        last_contact = lead.get('last_contact', '')

        classification_result = None

        if email:
            replies = _check_replies(email, lead_name)

            if replies:
                latest_reply = replies[0]
                classification_result = _classify_reply(
                    latest_reply.get('snippet', ''),
                    lead_name
                )
                print(f"[lead_qualifier] {lead_name}: {classification_result.get('classification')} (confidence: {classification_result.get('confidence')})")
            else:
                # No reply found
                if not last_contact:
                    print(f"[lead_qualifier] {lead_name}: no last_contact date, skipping")
                    continue

                try:
                    last_contact_dt = datetime.fromisoformat(last_contact)
                    if last_contact_dt.tzinfo is None:
                        last_contact_dt = last_contact_dt.replace(tzinfo=timezone.utc)
                    days_since_contact = (now - last_contact_dt).days
                except Exception:
                    print(f"[lead_qualifier] {lead_name}: could not parse last_contact, skipping")
                    continue

                if days_since_contact < 7:
                    print(f"[lead_qualifier] {lead_name}: only {days_since_contact} days since contact, too early")
                    continue

                # 7+ days, no reply → cold
                # Note: to reset a lead status, use the Customers page
                # status pipeline or update customers.csv directly.
                classification_result = {
                    "classification": "cold",
                    "confidence": 0.9,
                    "intent": f"no reply after {days_since_contact} days",
                    "recommended_action": "send follow-up or mark as lost",
                    "urgency": "low"
                }

        if not classification_result:
            continue

        classification = classification_result.get('classification', 'warm')
        new_status = STATUS_MAP.get(classification, 'contacted')

        _update_customer(lead.get('place_id'), {
            'lead_status': new_status,
            'notes': f"[{now.strftime('%Y-%m-%d')}] AI qualifier: {classification} — {classification_result.get('intent', '')}"
        })

        result_entry = {
            "lead": lead_name,
            "email": email,
            "classification": classification,
            "new_status": new_status,
            "confidence": classification_result.get('confidence'),
            "recommended_action": classification_result.get('recommended_action'),
            "urgency": classification_result.get('urgency')
        }

        results.append(result_entry)

        if classification == 'qualified':
            qualified_leads.append(result_entry)
        elif classification == 'hot':
            hot_leads.append(result_entry)
        elif classification == 'cold':
            cold_leads.append(result_entry)

        time.sleep(1)

    output = {
        "run_at": now.isoformat(),
        "leads_evaluated": len(to_qualify),
        "leads_classified": len(results),
        "qualified": len(qualified_leads),
        "hot": len(hot_leads),
        "cold": len(cold_leads),
        "hot_leads": hot_leads,
        "qualified_leads": qualified_leads,
        "all_results": results,
        "status": "ok",
        "summary": f"Qualified {len(results)} leads: {len(qualified_leads)} qualified, {len(hot_leads)} hot, {len(cold_leads)} cold."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'lead_qualifier_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(output['status'], output)
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
