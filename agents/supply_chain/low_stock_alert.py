"""
Agent: low_stock_alert
Department: Supply Chain
Function: Sends WhatsApp alert when SKU hits critical stock level.
          Reads from inventory_latest.json — runs after inventory_tracker.

SOP:
1. Load inventory_latest.json
2. Find SKUs with critical or low status
3. Send WhatsApp alert to founder (from config)
4. Log execution
"""

import os, csv, json
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')


def _log(status, summary):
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
            'agent': 'low_stock_alert',
            'department': 'supply_chain',
            'status': status,
            'summary': summary
        })


def run(params=None):
    """Send WhatsApp alerts for critical/low stock SKUs."""
    inventory_path = os.path.join(REPORTS_DIR, 'inventory_latest.json')

    if not os.path.exists(inventory_path):
        return {
            "status": "error",
            "summary": "inventory_latest.json not found — run inventory_tracker first"
        }

    with open(inventory_path) as f:
        inventory_data = json.load(f)

    alerts = inventory_data.get('alerts', [])

    if not alerts:
        output = {
            "run_at": datetime.now(timezone.utc).isoformat(),
            "alerts_sent": 0,
            "status": "ok",
            "summary": "No stock alerts to send."
        }
        _log("ok", output['summary'])
        return output

    alert_lines = []
    for alert in alerts:
        level = alert.get('level', '').upper()
        emoji = "🔴" if level == 'CRITICAL' else "🟡"
        alert_lines.append(f"{emoji} {alert.get('message', '')}")

    pos_created = inventory_data.get('draft_pos_created', [])
    if pos_created:
        po_list = ', '.join(p['po_number'] for p in pos_created)
        alert_lines.append(f"\n📋 Draft POs created: {po_list}")
        alert_lines.append("→ Pending approval in backoffice.")

    message = (
        f"🔔 *Water Ever — Stock Alert*\n"
        f"{datetime.now().strftime('%d/%m/%Y %H:%M')}\n\n"
        + "\n".join(alert_lines)
    )

    alerts_sent = 0
    whatsapp_number = os.environ.get('WHATSAPP_TEST_NUMBER', '')

    if whatsapp_number:
        try:
            from tools.send_whatsapp import send_text_message
            result = send_text_message(whatsapp_number, message)
            if result.get('status') == 'ok':
                alerts_sent = len(alerts)
                print(f"[low_stock_alert] WhatsApp alert sent to {whatsapp_number}")
            else:
                print(f"[low_stock_alert] WhatsApp failed: {result.get('reason')}")
        except Exception as e:
            print(f"[low_stock_alert] WhatsApp error: {e}")
    else:
        print(f"[low_stock_alert] WHATSAPP_TEST_NUMBER not set — alert logged only")
        print(f"[low_stock_alert] Message:\n{message}")

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "alerts_found": len(alerts),
        "alerts_sent": alerts_sent,
        "message": message,
        "status": "ok",
        "summary": f"Stock alert: {len(alerts)} alerts, {alerts_sent} sent via WhatsApp."
    }

    _log("ok", output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2))
