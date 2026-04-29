"""
Agent: instagram_caption
Department: Marketing
Function: Generates on-brand Instagram captions per SKU and objective.
          Output goes to Marketing Approval Queue before publishing.

SOP:
1. Receive SKU, objective, and format as input
2. Generate caption using Claude API in quiet luxury tone
3. Save to data/reports/captions_queue.json (pending approval)
4. Log execution

Input params:
{
  "sku_id": "WE-001",
  "format": "reels|feed|story|carousel",
  "objective": "brand_awareness|conversion|engagement",
  "brief": "optional additional context"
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
    "WE-001": {
        "name": "Noir Citrus",
        "flavor": "citrus — lemon, bergamot notes",
        "mood": "energizing morning ritual, clarity, intention"
    },
    "WE-002": {
        "name": "Pure Mineral",
        "flavor": "clean mineral, neutral, pure",
        "mood": "simplicity, purity, effortless wellness"
    },
    "WE-003": {
        "name": "Soft Bergamot",
        "flavor": "bergamot — floral, delicate, sophisticated",
        "mood": "luxury, refinement, sensorial experience"
    }
}

OBJECTIVE_GUIDANCE = {
    "brand_awareness": "Focus on lifestyle and brand values. No product claims. Aspirational.",
    "conversion": "Subtle CTA. Link in bio. B2B: 'For business inquiries'. D2C: 'Shop now'.",
    "engagement": "Ask a question. Invite reflection. Sensorial language.",
    "retention": "Celebrate the community. Routine and ritual language."
}

FORMAT_GUIDANCE = {
    "reels": "Short punchy hook (first line). Max 150 chars visible before 'more'. Emoji sparingly.",
    "feed": "Editorial tone. 3-4 short paragraphs. 5-8 hashtags at end.",
    "story": "Ultra short. 1-2 sentences max. Direct and visual.",
    "carousel": "Each slide has a line. Build a narrative across slides. Caption introduces the story."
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
            'agent': 'instagram_caption',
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
    """Generate Instagram caption for approval queue."""
    params = params or {}
    sku_id = params.get('sku_id', 'WE-001')
    format_ = params.get('format', 'feed')
    objective = params.get('objective', 'brand_awareness')
    brief = params.get('brief', '')

    sku = SKU_MAP.get(sku_id, SKU_MAP['WE-001'])

    mi_report = _load_json('mi_report_latest.json')
    mi_context = ''
    if mi_report and mi_report.get('content_inspiration'):
        mi_context = f"\nMarket intelligence brief (use as creative direction): {mi_report['content_inspiration']}"

    try:
        client = anthropic.Anthropic()

        prompt = f"""
You are the Instagram copywriter for Water Ever — a premium functional hydration brand.

Brand: Water Ever
Positioning: Quiet luxury. References: The Row, Aesop, Bottega Veneta.
Slogan: "Hydration with intention"
Voice: Calm. Elegant. Confident. Sensorial. Never loud, never clinical, never sports-oriented.
Language: Brazilian Portuguese

SKU: {sku_id} — {sku['name']}
Flavor profile: {sku['flavor']}
Mood/territory: {sku['mood']}

Format: {format_}
Format guidance: {FORMAT_GUIDANCE.get(format_, '')}

Objective: {objective}
Objective guidance: {OBJECTIVE_GUIDANCE.get(objective, '')}

Additional brief: {brief if brief else 'None'}{mi_context}

Generate ONE Instagram caption following all guidelines above.
The caption must feel editorial, not commercial.
Max 2200 characters total.
Include 5-8 hashtags at the end (mix of brand + niche).

Always include: #WaterEver #HydrationWithIntention

Return ONLY valid JSON:
{{
  "caption": "full caption text with hashtags",
  "hook": "first line only (the hook)",
  "char_count": 0,
  "hashtags": ["list", "of", "hashtags"],
  "tone_notes": "brief note on tone choices made"
}}
"""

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
            caption_data = json.loads(content.strip())
        except json.JSONDecodeError as e:
            print(f"[instagram_caption] JSON parse error: {e}")
            match = re.search(r'\{.*\}', content, re.DOTALL)
            if match:
                try:
                    caption_data = json.loads(match.group())
                except Exception:
                    raise e
            else:
                raise e
        caption_data['char_count'] = len(caption_data.get('caption', ''))

    except Exception as e:
        print(f"[instagram_caption] Error: {e}")
        caption_data = {
            "caption": "Hidratação com intenção. #WaterEver #HydrationWithIntention",
            "hook": "Hidratação com intenção.",
            "char_count": 60,
            "hashtags": ["#WaterEver", "#HydrationWithIntention"],
            "tone_notes": "Fallback caption — Claude API error"
        }

    queue_path = os.path.join(REPORTS_DIR, 'captions_queue.json')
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
        "agent": "instagram_caption",
        "sku_id": sku_id,
        "sku_name": sku['name'],
        "format": format_,
        "objective": objective,
        "status": "pending_review",
        **caption_data
    }
    queue.append(queue_item)

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(queue_path, 'w', encoding='utf-8') as f:
        json.dump(queue, f, indent=2, ensure_ascii=False)

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "caption": queue_item,
        "queue_size": len(queue),
        "status": "ok",
        "summary": f"Caption generated for {sku_id} {format_} ({objective}) — pending approval."
    }

    _log("ok", output['summary'])
    return output


if __name__ == "__main__":
    for sku, fmt, obj in [
        ("WE-001", "reels", "brand_awareness"),
        ("WE-002", "feed", "conversion"),
        ("WE-003", "carousel", "engagement"),
    ]:
        result = run({"sku_id": sku, "format": fmt, "objective": obj})
        print(f"\n--- {sku} {fmt} {obj} ---")
        print(result['caption']['caption'][:200])
