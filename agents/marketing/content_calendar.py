"""
Agent: content_calendar
Department: Marketing
Function: Generates weekly content plan for Instagram, TikTok and WhatsApp.
          Uses revenue data and SKU performance to prioritize content.

SOP:
1. Load revenue data from revenue_latest.json
2. Load SKU performance (best/worst sellers)
3. Use Claude API to generate 7-day content calendar
4. Return structured calendar with posts per channel per day
5. Save to data/reports/content_calendar_latest.json
6. Log execution
"""

import os, csv, json
import anthropic
from datetime import datetime, timezone, date, timedelta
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
            'agent': 'content_calendar',
            'department': 'marketing',
            'status': status,
            'summary': summary
        })


def run(params=None):
    """Generate weekly content calendar."""
    revenue_data = _load_json('revenue_latest.json')
    mi_report = _load_json('mi_report_latest.json')

    today = date.today()
    days_until_monday = (7 - today.weekday()) % 7 or 7
    week_start = today + timedelta(days=days_until_monday)
    week_end = week_start + timedelta(days=6)

    best_sku = revenue_data.get('best_sku', {})
    worst_sku = revenue_data.get('worst_sku', {})
    insights = revenue_data.get('insights', [])

    mi_context = ''
    if mi_report and mi_report.get('content_inspiration'):
        inspiration = mi_report['content_inspiration']
        top_recs = mi_report.get('action_recommendations', [])[:3]
        recs_text = '; '.join(r['action'] for r in top_recs) if top_recs else ''
        mi_context = f"\nMarket intelligence context (use as creative direction):\n{inspiration}"
        if recs_text:
            mi_context += f"\nTop recommendations from market analysis: {recs_text}"

    try:
        client = anthropic.Anthropic()

        prompt = f"""
You are the marketing agent for Water Ever — quiet luxury hydration brand.
Slogan: "Hydration with intention"
SKUs: WE-001 Noir Citrus, WE-002 Pure Mineral, WE-003 Soft Bergamot

Week: {week_start.isoformat()} to {week_end.isoformat()}{mi_context}
Focus SKU this week: {worst_sku.get('sku_name', 'Soft Bergamot')} (needs more visibility)
Top performer: {best_sku.get('sku_name', 'Noir Citrus')}

Generate exactly 7 posts — one per day, alternating channels.
Keep each caption_brief under 100 characters.

Return ONLY this exact JSON structure with no extra text:
{{
  "week_start": "{week_start.isoformat()}",
  "week_end": "{week_end.isoformat()}",
  "strategy_note": "one sentence max",
  "posts": [
    {{"day": "Monday", "date": "{(week_start).isoformat()}", "channel": "instagram", "format": "reels", "sku_focus": "WE-001", "objective": "brand_awareness", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "09:00"}},
    {{"day": "Tuesday", "date": "{(week_start + timedelta(days=1)).isoformat()}", "channel": "tiktok", "format": "reels", "sku_focus": "WE-003", "objective": "engagement", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "18:00"}},
    {{"day": "Wednesday", "date": "{(week_start + timedelta(days=2)).isoformat()}", "channel": "instagram", "format": "feed", "sku_focus": "WE-002", "objective": "conversion", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "12:00"}},
    {{"day": "Thursday", "date": "{(week_start + timedelta(days=3)).isoformat()}", "channel": "tiktok", "format": "reels", "sku_focus": "WE-001", "objective": "brand_awareness", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "19:00"}},
    {{"day": "Friday", "date": "{(week_start + timedelta(days=4)).isoformat()}", "channel": "instagram", "format": "carousel", "sku_focus": "WE-003", "objective": "engagement", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "17:00"}},
    {{"day": "Saturday", "date": "{(week_start + timedelta(days=5)).isoformat()}", "channel": "instagram", "format": "story", "sku_focus": "WE-002", "objective": "retention", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "10:00"}},
    {{"day": "Sunday", "date": "{(week_start + timedelta(days=6)).isoformat()}", "channel": "tiktok", "format": "reels", "sku_focus": "WE-003", "objective": "brand_awareness", "caption_brief": "brief here", "hashtags": ["#WaterEver"], "best_time": "11:00"}}
  ]
}}

Fill in caption_brief and hashtags with real content.
Keep the exact structure — do not add or remove any fields.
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
            calendar_data = json.loads(content.strip())
        except json.JSONDecodeError as e:
            print(f"[content_calendar] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    calendar_data = json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e

    except Exception as e:
        print(f"[content_calendar] Error generating calendar: {e}")
        calendar_data = {
            "week_start": week_start.isoformat(),
            "week_end": week_end.isoformat(),
            "strategy_note": "Default calendar — Claude API unavailable",
            "posts": []
        }

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        **calendar_data,
        "total_posts": len(calendar_data.get('posts', [])),
        "status": "ok",
        "summary": f"Content calendar generated: {len(calendar_data.get('posts', []))} posts for week {week_start.isoformat()}."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'content_calendar_latest.json'), 'w') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    _log("ok", output['summary'])
    return output


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2, ensure_ascii=False))
