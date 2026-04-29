"""
Agent: email_outreach
Department: Sales
Function: Send personalized cold emails to B2B leads.
          Reads qualified leads, writes personalized email using Claude API,
          sends via Gmail, logs to CRM.

SOP:
1. Load leads with status "new" or "contacted" from customers.csv
2. Filter: has email, not bounced, not contacted in last 7 days
3. For each lead: generate personalized email using Claude API
4. Send via Gmail (tools/send_email.py)
5. Update lead status to "contacted" in customers.csv
6. Log execution

Output schema:
{
  "run_at": "ISO datetime",
  "leads_processed": 3,
  "emails_sent": 2,
  "emails_failed": 1,
  "results": [...],
  "status": "ok"
}
"""

import os
import csv
import json
import time
import sys
import anthropic
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')
CUSTOMERS_CSV = os.path.join(DATA_DIR, 'customers.csv')

BRAND_CONTEXT = """
Water Ever is a premium functional hydration brand — flavored water with 35g protein, 269ml.
Positioning: quiet luxury, not sports. Aesthetic references: The Row, Aesop.
Slogan: Hydration with intention.
SKUs: Noir Citrus (WE-001), Pure Mineral (WE-002), Soft Bergamot (WE-003).
B2B price: R$ 12.90/unit. Minimum order: 24 units per SKU.
Target B2B accounts: gyms, pilates studios, yoga studios, premium cafés, wellness spaces.
"""

B2B_EMAIL_TEMPLATE = """
You are a sales agent for Water Ever, a premium functional hydration brand.
Write a short, personalized B2B cold email in Brazilian Portuguese to {business_name},
a {category} located in {city}.

Brand context:
{brand_context}

Email requirements:
- Maximum 150 words
- Tone: calm, elegant, confident — never pushy or aggressive
- Mention the specific business type ({category}) naturally
- Reference the city if relevant
- One clear CTA: schedule a tasting or request samples
- Subject line: short, elegant, no emojis
- Sign off as: Equipe Water Ever

Return ONLY valid JSON:
{{
  "subject": "email subject line",
  "body_html": "full HTML email body with <p> tags",
  "body_text": "plain text version"
}}
"""


def _load_customers() -> list[dict]:
    if not os.path.exists(CUSTOMERS_CSV):
        return []
    with open(CUSTOMERS_CSV, newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def _update_customer_field(place_id: str, field: str, value: str):
    customers = _load_customers()
    for c in customers:
        if c.get('place_id') == place_id:
            c[field] = value

    fieldnames = list(customers[0].keys()) if customers else []
    with open(CUSTOMERS_CSV, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames, extrasaction='ignore')
        writer.writeheader()
        writer.writerows(customers)


def _generate_email(lead: dict) -> dict | None:
    """Use Claude API to generate personalized email."""
    try:
        client = anthropic.Anthropic(api_key=os.environ.get('ANTHROPIC_API_KEY'))

        prompt = B2B_EMAIL_TEMPLATE.format(
            business_name=lead.get('name', ''),
            category=lead.get('category', 'estabelecimento'),
            city=lead.get('city', 'Brasil'),
            brand_context=BRAND_CONTEXT
        )

        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1000,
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
            print(f"[email_outreach] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e

    except Exception as e:
        print(f"[email_outreach] Error generating email for {lead.get('name')}: {e}")
        return None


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
            'agent': 'email_outreach',
            'department': 'sales',
            'status': status,
            'summary': output.get('summary', '')
        })


def run(params=None):
    """Send personalized cold emails to B2B leads."""
    from tools.send_email import send_email

    max_emails = params.get('max_emails', 5) if params else 5

    customers = _load_customers()
    now = datetime.now(timezone.utc)
    seven_days_ago = (now - timedelta(days=7)).isoformat()

    eligible = [
        c for c in customers
        if c.get('type') == 'b2b'
        and (c.get('company_email') or c.get('email'))
        and c.get('email_bounced', 'False') != 'True'
        and c.get('email_invalid', 'False') != 'True'
        and c.get('lead_status') in ('new', 'contacted')
        and (not c.get('last_contact') or c.get('last_contact', '') < seven_days_ago)
    ][:max_emails]

    print(f"[email_outreach] Found {len(eligible)} eligible leads")

    results = []
    emails_sent = 0
    emails_failed = 0

    for lead in eligible:
        email_to = lead.get('company_email') or lead.get('email')
        print(f"[email_outreach] Processing: {lead.get('name')} → {email_to}")

        email_content = _generate_email(lead)
        if not email_content:
            emails_failed += 1
            results.append({
                "lead": lead.get('name'),
                "status": "failed",
                "reason": "email generation failed"
            })
            continue

        send_result = send_email(
            to=email_to,
            subject=email_content.get('subject', 'Water Ever — Proposta'),
            body_html=email_content.get('body_html', ''),
            body_text=email_content.get('body_text', '')
        )

        if send_result.get('status') == 'ok':
            emails_sent += 1
            _update_customer_field(lead.get('place_id'), 'lead_status', 'contacted')
            _update_customer_field(lead.get('place_id'), 'last_contact', now.isoformat())
            results.append({
                "lead": lead.get('name'),
                "email": email_to,
                "subject": email_content.get('subject'),
                "status": "sent",
                "message_id": send_result.get('message_id')
            })
        else:
            emails_failed += 1
            results.append({
                "lead": lead.get('name'),
                "email": email_to,
                "status": "failed",
                "reason": send_result.get('reason')
            })

        time.sleep(2)

    output = {
        "run_at": now.isoformat(),
        "leads_processed": len(eligible),
        "emails_sent": emails_sent,
        "emails_failed": emails_failed,
        "results": results,
        "status": "ok" if emails_failed == 0 else "warning",
        "summary": f"Email outreach: {emails_sent} sent, {emails_failed} failed out of {len(eligible)} leads."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'email_outreach_latest.json'), 'w') as f:
        json.dump(output, f, indent=2)

    _log(output['status'], output)
    return output


if __name__ == "__main__":
    result = run({"max_emails": 2})
    print(json.dumps(result, indent=2))
