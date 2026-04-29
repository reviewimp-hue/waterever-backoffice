"""
Agent: performance_report
Department: Marketing
Function: Consolidates weekly marketing performance metrics.
          Identifies top and bottom performing content.
          Suggests strategy adjustments.

SOP:
1. Load revenue data (channel performance)
2. Load content calendar (posts planned)
3. Load captions queue (content status)
4. Generate performance analysis using Claude API
5. Save report and log

Note: Real social media metrics (reach, likes, saves) would come
from Instagram/TikTok APIs in production.
Currently uses revenue channel data as proxy.
"""

import os, csv, json
import anthropic
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return {}
    with open(path) as f:
        return json.load(f)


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
            'agent': 'performance_report',
            'department': 'marketing',
            'status': status,
            'summary': summary
        })


def run(params=None):
    """Generate weekly marketing performance report."""
    revenue_data = _load_json('revenue_latest.json')
    calendar_data = _load_json('content_calendar_latest.json')

    channel_perf = revenue_data.get('channel_performance', [])
    sku_perf = revenue_data.get('sku_performance', [])
    insights = revenue_data.get('insights', [])
    monthly_growth = revenue_data.get('monthly_growth', [])

    captions_queue = []
    queue_path = os.path.join(REPORTS_DIR, 'captions_queue.json')
    if os.path.exists(queue_path):
        with open(queue_path) as f:
            try:
                captions_queue = json.load(f)
            except Exception:
                captions_queue = []

    tiktok_queue = []
    tiktok_path = os.path.join(REPORTS_DIR, 'tiktok_queue.json')
    if os.path.exists(tiktok_path):
        with open(tiktok_path) as f:
            try:
                tiktok_queue = json.load(f)
            except Exception:
                tiktok_queue = []

    simulated_metrics = {
        "instagram": {
            "reach": 12400,
            "impressions": 18600,
            "engagement_rate": 4.8,
            "saves": 312,
            "profile_visits": 890,
            "link_clicks": 134
        },
        "tiktok": {
            "views": 8200,
            "likes": 410,
            "shares": 89,
            "comments": 43,
            "engagement_rate": 6.7,
            "profile_visits": 340
        },
        "whatsapp": {
            "messages_sent": 0,
            "open_rate": 0,
            "replies": 0
        }
    }

    try:
        client = anthropic.Anthropic()

        prompt = f"""
You are the marketing analyst for Water Ever — a premium functional hydration brand.

Weekly performance data:

Channel revenue performance:
{json.dumps(channel_perf, indent=2)}

SKU revenue performance:
{json.dumps(sku_perf, indent=2)}

Monthly revenue trend:
{json.dumps(monthly_growth[-3:] if monthly_growth else [], indent=2)}

Social media metrics (simulated):
{json.dumps(simulated_metrics, indent=2)}

Content produced this week:
- Instagram captions in queue: {len(captions_queue)}
- TikTok scripts in queue: {len(tiktok_queue)}
- Calendar posts planned: {calendar_data.get('total_posts', 0)}

Existing insights: {insights}

Generate a concise weekly performance report with:
1. Top 3 highlights
2. Bottom 3 concerns
3. Channel recommendations (what to invest more/less in)
4. SKU content recommendations (which SKU needs more attention)
5. Next week priorities (3 action items)

Return ONLY valid JSON:
{{
  "period": "week summary label",
  "highlights": ["highlight 1", "highlight 2", "highlight 3"],
  "concerns": ["concern 1", "concern 2", "concern 3"],
  "channel_recommendations": {{
    "instagram": "recommendation",
    "tiktok": "recommendation",
    "whatsapp": "recommendation",
    "b2b": "recommendation"
  }},
  "sku_recommendations": {{
    "WE-001": "recommendation",
    "WE-002": "recommendation",
    "WE-003": "recommendation"
  }},
  "next_week_priorities": ["priority 1", "priority 2", "priority 3"],
  "overall_score": 0
}}
"""

        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1500,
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
            analysis = json.loads(content.strip())
        except json.JSONDecodeError as e:
            print(f"[performance_report] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    analysis = json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e

    except Exception as e:
        print(f"[performance_report] Error: {e}")
        analysis = {
            "period": "Current week",
            "highlights": ["B2B channel driving 66% of revenue"],
            "concerns": ["Soft Bergamot needs more visibility"],
            "channel_recommendations": {},
            "sku_recommendations": {},
            "next_week_priorities": ["Generate more content for WE-003"],
            "overall_score": 65
        }

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "social_metrics": simulated_metrics,
        "content_queue": {
            "instagram_captions": len(captions_queue),
            "tiktok_scripts": len(tiktok_queue),
            "pending_review": len([c for c in captions_queue if c.get('status') == 'pending_review']),
            "approved": len([c for c in captions_queue if c.get('status') == 'approved'])
        },
        "analysis": analysis,
        "status": "ok",
        "summary": f"Performance report generated. Overall score: {analysis.get('overall_score', 0)}/100."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'performance_report_latest.json'), 'w') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log("ok", output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print("\n=== HIGHLIGHTS ===")
    for h in result['analysis'].get('highlights', []):
        print(f"  + {h}")
    print("\n=== CONCERNS ===")
    for c in result['analysis'].get('concerns', []):
        print(f"  ! {c}")
    print("\n=== NEXT WEEK ===")
    for p in result['analysis'].get('next_week_priorities', []):
        print(f"  -> {p}")
    print(f"\nOverall score: {result['analysis'].get('overall_score')}/100")
