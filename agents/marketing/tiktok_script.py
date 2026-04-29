"""
Agent: tiktok_script
Department: Marketing
Function: Generates 15-30s TikTok video scripts for Water Ever.
          Focus: lifestyle urban, subtle luxury, authentic feel.

SOP:
1. Receive SKU, duration, and hook style as input
2. Generate script with hook, body, CTA using Claude API
3. Save to approval queue
4. Log execution

Input params:
{
  "sku_id": "WE-001",
  "duration_seconds": 30,
  "hook_style": "question|statement|visual|trending"
}
"""

import os, csv, json, uuid
import anthropic
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')

SKU_MAP = {
    "WE-001": {"name": "Noir Citrus", "vibe": "morning energy, clean start, urban professional"},
    "WE-002": {"name": "Pure Mineral", "vibe": "minimalist, pure, effortless routine"},
    "WE-003": {"name": "Soft Bergamot", "vibe": "luxury, sensorial, elevated self-care"}
}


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
            'agent': 'tiktok_script',
            'department': 'marketing',
            'status': status,
            'summary': summary
        })


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def run(params=None):
    """Generate TikTok video script for approval queue."""
    params = params or {}
    sku_id = params.get('sku_id', 'WE-001')
    duration = params.get('duration_seconds', 30)
    hook_style = params.get('hook_style', 'statement')

    sku = SKU_MAP.get(sku_id, SKU_MAP['WE-001'])

    mi_report = _load_json('mi_report_latest.json')
    mi_context = ''
    if mi_report and mi_report.get('content_inspiration'):
        mi_context = f"\nMarket intelligence brief (use as creative direction): {mi_report['content_inspiration']}"

    try:
        client = anthropic.Anthropic()

        prompt = f"""
You are the TikTok content strategist for Water Ever — a premium functional hydration brand.

Brand: Water Ever
Positioning: Quiet luxury meets modern wellness. Urban lifestyle.
Slogan: "Hydration with intention"
Voice on TikTok: Authentic, aspirational but relatable, never salesy.
Language: Brazilian Portuguese

SKU: {sku_id} — {sku['name']}
Vibe: {sku['vibe']}

Duration: {duration} seconds
Hook style: {hook_style}{mi_context}

Write a TikTok video script with:
1. HOOK (0-3s): {hook_style} hook — must stop the scroll
2. BODY (3-{duration-5}s): show the product naturally in a lifestyle moment
3. CTA ({duration-5}-{duration}s): soft call to action

Script format:
- [VISUAL]: describe what camera shows
- [TEXT ON SCREEN]: overlay text if any
- [VOICEOVER/AUDIO]: what's said or music direction
- [CAPTION]: what appears as text

Keep it authentic. Show real moments: morning routine, post-pilates,
work desk, café. Never a gym or sport setting.

Return ONLY valid JSON:
{{
  "hook": "hook text (first 3 seconds)",
  "script": [
    {{"timestamp": "0-3s", "visual": "...", "text_on_screen": "...", "audio": "..."}},
    {{"timestamp": "3-{duration-5}s", "visual": "...", "text_on_screen": "...", "audio": "..."}},
    {{"timestamp": "{duration-5}-{duration}s", "visual": "...", "text_on_screen": "...", "audio": "..."}}
  ],
  "caption": "TikTok caption with hashtags",
  "music_direction": "type of music that fits",
  "estimated_engagement": "why this will perform"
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
            script_data = json.loads(content.strip())
        except json.JSONDecodeError as e:
            print(f"[tiktok_script] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    script_data = json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e

    except Exception as e:
        print(f"[tiktok_script] Error: {e}")
        script_data = {
            "hook": "A água que combina com o seu estilo de vida.",
            "script": [],
            "caption": "#WaterEver #HydrationWithIntention",
            "music_direction": "Lo-fi/chill",
            "estimated_engagement": "N/A — fallback script"
        }

    queue_path = os.path.join(REPORTS_DIR, 'tiktok_queue.json')
    queue = []
    if os.path.exists(queue_path):
        with open(queue_path) as f:
            try:
                queue = json.load(f)
            except Exception:
                queue = []

    queue_item = {
        "id": str(uuid.uuid4()),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "agent": "tiktok_script",
        "sku_id": sku_id,
        "sku_name": sku['name'],
        "duration_seconds": duration,
        "hook_style": hook_style,
        "status": "pending_review",
        **script_data
    }
    queue.append(queue_item)

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(queue_path, 'w', encoding='utf-8') as f:
        json.dump(queue, f, indent=2, ensure_ascii=False)

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "script": queue_item,
        "queue_size": len(queue),
        "status": "ok",
        "summary": f"TikTok script generated for {sku_id} {duration}s — pending approval."
    }

    _log("ok", output['summary'])
    return output


if __name__ == "__main__":
    result = run({"sku_id": "WE-001", "duration_seconds": 30, "hook_style": "question"})
    print(json.dumps(result['script']['script'], indent=2, ensure_ascii=False))
    print("\nCaption:", result['script']['caption'])
