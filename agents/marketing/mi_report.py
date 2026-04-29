"""
Agent: mi_report
Department: Marketing
Function: Reads articles from market_intelligence_latest.json and generates a
          strategic synthesis report: topic summary, bag of words, trends,
          and action recommendations for Water Ever.

Output feeds content_calendar, instagram_caption, and tiktok_script agents.
"""

import os, csv, json, re
import anthropic
from collections import Counter
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')

STOPWORDS = {
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'as', 'that', 'this', 'it', 'its', 'has', 'have', 'had', 'not', 'new',
    'more', 'will', 'can', 'may', 'also', 'about', 'up', 'out', 'into',
    'than', 'over', 'their', 'they', 'we', 'our', 'your', 'how', 'what',
    'which', 'who', 'when', 'after', 'before', 'all', 'one', 'two', 'said',
    'says', 'show', 'shows', 'get', 'gets', 'make', 'makes', 'use', 'uses',
    'do', 'does', 'just', 'now', 'even', 'well', 'back', 'only', 'first',
    'last', 'most', 'some', 'such', 'no', 'so', 'if', 'other', 'there',
    'de', 'da', 'do', 'em', 'no', 'na', 'os', 'as', 'um', 'uma', 'com',
    'por', 'para', 'que', 'se', 'ao', 'dos', 'das',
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
            'agent': 'mi_report',
            'department': 'marketing',
            'status': status,
            'summary': summary,
        })


def _load_json(filename):
    path = os.path.join(REPORTS_DIR, filename)
    if not os.path.exists(path):
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def _compute_word_frequencies(articles: list[dict]) -> list[dict]:
    """Count word frequencies across all article headlines and summaries."""
    text = ' '.join(
        f"{a.get('headline', '')} {a.get('summary', '')}"
        for a in articles
    ).lower()

    words = re.findall(r'\b[a-záéíóúàâêôãõüç]{3,}\b', text)
    counts = Counter(w for w in words if w not in STOPWORDS)
    top = counts.most_common(40)

    result = []
    for word, count in top:
        weight = 'high' if count >= 5 else ('medium' if count >= 3 else 'low')
        result.append({'word': word, 'count': count, 'weight': weight})
    return result


def _build_articles_text(articles: list[dict]) -> str:
    lines = []
    for i, a in enumerate(articles):
        lines.append(
            f"Article {i+1}: [{a.get('category', '')}] {a.get('headline', '')} "
            f"({a.get('source_name', '')}, {a.get('published_date', '')})\n"
            f"Summary: {a.get('summary', '')}\n"
            f"Relevance: {a.get('relevance', '')}"
        )
    return '\n---\n'.join(lines)


def _analyze_with_claude(articles: list[dict], raw_word_freq: list[dict]) -> dict:
    client = anthropic.Anthropic()

    articles_text = _build_articles_text(articles)
    word_freq_text = ', '.join(
        f"{w['word']} ({w['count']})" for w in raw_word_freq[:30]
    )

    prompt = f"""You are a strategic analyst for Water Ever — premium functional hydration brand.

Brand context:
- Quiet luxury positioning, "Hydration with intention"
- SKUs: WE-001 Noir Citrus, WE-002 Pure Mineral, WE-003 Soft Bergamot (protein water, 269ml)
- Brazil-focused, global awareness, target: urban health-conscious adults
- Channels: Instagram, TikTok, WhatsApp, B2B

Analyze the {len(articles)} market intelligence articles below and return ONLY a valid JSON object.

Raw word frequencies from the articles: {word_freq_text}

CRITICAL: Return ONLY a single valid JSON object. No markdown, no code fences, no line breaks inside string values.

{{
  "topic_summary": [
    {{
      "topic": "concise topic name (5-8 words)",
      "description": "3-4 sentence synthesis of articles covering this topic",
      "article_count": 3,
      "relevance_for_waterever": "1-2 sentences on why this matters for Water Ever"
    }}
  ],
  "bag_of_words": [
    {{ "word": "protein", "count": 14, "weight": "high" }},
    {{ "word": "functional", "count": 11, "weight": "medium" }}
  ],
  "trends": [
    {{
      "trend": "trend name",
      "description": "what this trend means for the market",
      "urgency": "high|medium|low",
      "content_angle": "concrete social media angle Water Ever can use to ride this trend"
    }}
  ],
  "action_recommendations": [
    {{
      "action": "specific action to take",
      "rationale": "why — based on market evidence from the articles",
      "priority": "high|medium|low",
      "applicable_to": ["content_calendar", "instagram", "tiktok"]
    }}
  ],
  "content_inspiration": "2-3 sentence brief synthesizing the market moment — ready to inject into content agent prompts as creative direction"
}}

Rules:
- topic_summary: identify 3-5 distinct macro topics across all articles
- bag_of_words: use the raw frequencies as base, but adjust weights semantically; return top 20 most strategically relevant words for Water Ever
- trends: identify 3-5 trends from the articles
- action_recommendations: 4-6 concrete, actionable recommendations tied to article evidence
- content_inspiration: write as a creative brief for a social media team, in English, capturing the zeitgeist

Articles:
{articles_text}"""

    def _parse(raw: str) -> dict:
        text = raw.strip()
        if '```' in text:
            for block in text.split('```'):
                block = block.strip()
                if block.startswith('json'):
                    block = block[4:].strip()
                if block.startswith('{'):
                    text = block
                    break

        buf = []
        in_string = False
        escape_next = False
        for char in text:
            if escape_next:
                buf.append(char)
                escape_next = False
                continue
            if char == '\\':
                escape_next = True
                buf.append(char)
                continue
            if char == '"':
                in_string = not in_string
                buf.append(char)
                continue
            if in_string and char in ('\n', '\r', '\t'):
                buf.append(' ')
                continue
            buf.append(char)
        cleaned = ''.join(buf)
        cleaned = re.sub(r',\s*([}\]])', r'\1', cleaned)

        start = cleaned.find('{')
        end = cleaned.rfind('}') + 1
        if start >= 0 and end > start:
            return json.loads(cleaned[start:end])
        return json.loads(cleaned)

    msg = client.messages.create(
        model='claude-sonnet-4-6',
        max_tokens=4000,
        messages=[{'role': 'user', 'content': prompt}],
    )
    response_text = msg.content[0].text

    try:
        return _parse(response_text)
    except json.JSONDecodeError as err:
        print(f'[mi_report] JSON parse failed, retrying: {err}')
        retry_prompt = prompt + '\n\nIMPORTANT: Return ONLY valid minified JSON with no line breaks inside string values.'
        msg2 = client.messages.create(
            model='claude-sonnet-4-6',
            max_tokens=4000,
            messages=[{'role': 'user', 'content': retry_prompt}],
        )
        return _parse(msg2.content[0].text)


def run(params=None) -> dict:
    """Generate strategic MI report from latest market intelligence articles."""
    mi_data = _load_json('market_intelligence_latest.json')

    if not mi_data:
        output = {
            'run_at': datetime.now(timezone.utc).isoformat(),
            'source_run_at': None,
            'articles_analyzed': 0,
            'topic_summary': [],
            'bag_of_words': [],
            'trends': [],
            'action_recommendations': [],
            'content_inspiration': '',
            'status': 'warning',
            'summary': 'No market intelligence data found. Run a search first.',
        }
        _log('warning', output['summary'])
        return output

    articles = mi_data.get('articles', [])
    if not articles:
        output = {
            'run_at': datetime.now(timezone.utc).isoformat(),
            'source_run_at': mi_data.get('run_at'),
            'articles_analyzed': 0,
            'topic_summary': [],
            'bag_of_words': [],
            'trends': [],
            'action_recommendations': [],
            'content_inspiration': '',
            'status': 'warning',
            'summary': 'No articles in latest MI report to analyze.',
        }
        _log('warning', output['summary'])
        return output

    print(f'[mi_report] Analyzing {len(articles)} articles...')

    raw_word_freq = _compute_word_frequencies(articles)
    print(f'[mi_report] Top words: {[w["word"] for w in raw_word_freq[:10]]}')

    analysis = _analyze_with_claude(articles, raw_word_freq)

    output = {
        'run_at': datetime.now(timezone.utc).isoformat(),
        'source_run_at': mi_data.get('run_at'),
        'articles_analyzed': len(articles),
        **analysis,
        'status': 'ok',
        'summary': (
            f"MI Report: {len(analysis.get('topic_summary', []))} topics, "
            f"{len(analysis.get('trends', []))} trends, "
            f"{len(analysis.get('action_recommendations', []))} recommendations."
        ),
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'mi_report_latest.json'), 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f'[mi_report] Done. {output["summary"]}')
    _log('ok', output['summary'])
    return output


if __name__ == '__main__':
    result = run()
    print(f'\n=== SUMMARY ===\n{result.get("summary")}')
    print(f'\n=== CONTENT INSPIRATION ===\n{result.get("content_inspiration")}')
    for rec in result.get('action_recommendations', []):
        print(f'  [{rec["priority"].upper()}] {rec["action"]}')
