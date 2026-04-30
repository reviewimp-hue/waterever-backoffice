"""
Agent: market_intelligence
Department: Marketing
Function: Fetches recent news via SerpAPI Google News, then uses Claude
          (text-only, no tools) to classify and extract insights.
          Always includes real source URLs and publication dates.

Input params:
{
  "segments": ["functional_beverages", "protein_water"],
  "countries": ["BR", "US", "DE"],
  "custom_segment": "optional free text segment",
  "custom_countries": ["optional additional country names"],
  "max_articles": 20
}

Output: structured news feed with articles, trends, competitor insights.
"""

import os, csv, json, uuid, re, time
import anthropic
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
REPORTS_DIR = os.path.join(DATA_DIR, 'reports')
CONFIG_PATH = os.path.join(DATA_DIR, 'market_intelligence_config.json')


def _load_config() -> dict:
    if not os.path.exists(CONFIG_PATH):
        return {"segments": [], "countries": [], "competitors": []}
    with open(CONFIG_PATH) as f:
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
            'agent': 'market_intelligence',
            'department': 'marketing',
            'status': status,
            'summary': summary
        })


def _build_search_queries(
    segments: list,
    countries: list,
    custom_segment: str,
    custom_countries: list,
    config: dict
) -> tuple[list[dict], list[str]]:
    """
    Build Google News search queries.
    Returns:
      - segment_queries: list of dicts {query, gl, hl} — one per keyword/country combo
      - competitor_queries: list of query strings (no locale override needed)
    """
    segment_keywords = []
    for seg_id in segments:
        seg = next((s for s in config['segments'] if s['id'] == seg_id), None)
        if seg:
            segment_keywords.extend(seg.get('keywords', [seg['label']]))
    if custom_segment:
        segment_keywords.append(custom_segment)

    # Build per-country locale map from config
    country_locale_map = {}
    for code in countries:
        country = next((c for c in config['countries'] if c['code'] == code), None)
        if country:
            country_locale_map[code] = {
                "label": country['label'],
                "gl": code.lower(),
                "hl": country.get('language', 'en'),
            }

    # Fallback locale: use first selected country, or en/us
    if country_locale_map:
        first = next(iter(country_locale_map.values()))
        default_gl = first['gl']
        default_hl = first['hl']
    else:
        default_gl = "us"
        default_hl = "en"

    segment_queries = []
    for keyword in segment_keywords[:3]:
        if country_locale_map:
            for locale in list(country_locale_map.values())[:2]:
                segment_queries.append({
                    "query": f"{keyword} {locale['label']}",
                    "gl": locale['gl'],
                    "hl": locale['hl'],
                })
        else:
            segment_queries.append({"query": keyword, "gl": default_gl, "hl": default_hl})
        # Also a generic (non-country-qualified) query in default locale
        segment_queries.append({"query": keyword, "gl": default_gl, "hl": default_hl})

    # Deduplicate and cap at 8 queries
    seen_q = set()
    unique_queries = []
    for q in segment_queries:
        key = (q['query'], q['gl'], q['hl'])
        if key not in seen_q:
            seen_q.add(key)
            unique_queries.append(q)
    segment_queries = unique_queries[:8]

    # One explicit query per competitor (max 5) — always in default locale
    competitor_names = [c['name'] for c in config.get('competitors', [])]
    competitor_queries = competitor_names[:5]

    return segment_queries, competitor_queries


TIMEFRAME_MAP = {
    "24h": "qdr:d",
    "7d":  "qdr:w",
    "30d": "qdr:m",
    "90d": "qdr:y",
    "1y":  "qdr:y",
}


def _fetch_news_serpapi(
    queries: list,
    max_per_query: int = 4,
    timeframe: str = "7d",
    default_gl: str = "us",
    default_hl: str = "en",
) -> list[dict]:
    """
    Fetch news articles from Google News via SerpAPI.
    queries: list of str OR list of dicts {query, gl, hl}
    timeframe: "24h" | "7d" | "30d" | "90d" | "1y"
    """
    from serpapi import GoogleSearch

    api_key = os.environ.get('SERPAPI_KEY')
    if not api_key:
        raise RuntimeError("SERPAPI_KEY not set in environment")

    tbs_value = TIMEFRAME_MAP.get(timeframe, "qdr:w")

    all_articles = []
    seen_urls = set()

    for q in queries:
        if isinstance(q, dict):
            query_str = q['query']
            gl = q.get('gl', default_gl)
            hl = q.get('hl', default_hl)
        else:
            query_str = q
            gl = default_gl
            hl = default_hl

        print(f"[market_intelligence] Searching ({timeframe}, gl={gl}, hl={hl}): {query_str}")

        try:
            params = {
                "engine": "google_news",
                "q": query_str,
                "api_key": api_key,
                "num": max_per_query,
                "gl": gl,
                "hl": hl,
                "tbs": tbs_value
            }

            search = GoogleSearch(params)
            results = search.get_dict()

            news_results = results.get("news_results", [])

            for item in news_results:
                url = item.get("link", "")
                if not url or url in seen_urls:
                    continue
                seen_urls.add(url)

                # source is an object with 'name' key
                source = item.get("source", {})
                source_name = source.get("name", "") if isinstance(source, dict) else str(source)

                # prefer iso_date for clean parsing
                iso_date = item.get("iso_date", "")
                date_display = item.get("date", "")
                if iso_date:
                    try:
                        from datetime import datetime as dt
                        parsed = dt.fromisoformat(iso_date.replace('Z', '+00:00'))
                        date_clean = parsed.strftime('%Y-%m-%d')
                        date_display = parsed.strftime('%B %d, %Y')
                    except Exception:
                        date_clean = iso_date[:10]
                else:
                    date_clean = ""

                all_articles.append({
                    "title": item.get("title", ""),
                    "source": source_name,
                    "url": url,
                    "date": date_clean,
                    "date_display": date_display,
                    "snippet": item.get("snippet", item.get("title", "")),
                    "thumbnail": item.get("thumbnail", ""),
                    "query": query_str
                })

                # Also check nested stories
                for story in item.get("stories", []):
                    story_url = story.get("link", "")
                    if not story_url or story_url in seen_urls:
                        continue
                    seen_urls.add(story_url)
                    story_source = story.get("source", {})
                    story_source_name = story_source.get("name", "") if isinstance(story_source, dict) else str(story_source)
                    story_iso = story.get("iso_date", "")
                    story_date = story_iso[:10] if story_iso else date_clean
                    all_articles.append({
                        "title": story.get("title", ""),
                        "source": story_source_name,
                        "url": story_url,
                        "date": story_date,
                        "date_display": story.get("date", date_display),
                        "snippet": story.get("snippet", story.get("title", "")),
                        "thumbnail": story.get("thumbnail", ""),
                        "query": query_str
                    })

            time.sleep(0.5)

        except Exception as e:
            print(f"[market_intelligence] SerpAPI error for '{query_str}': {e}")
            continue

    print(f"[market_intelligence] Fetched {len(all_articles)} raw articles")
    return all_articles


def _analyze_with_claude(
    articles: list[dict],
    segment_labels: list[str],
    country_labels: list[str],
    competitor_names: list[str],
    max_articles: int = 15
) -> dict:
    """
    Use Claude to analyze and classify fetched articles.
    No web_search tool — Claude only processes provided text.
    """
    client = anthropic.Anthropic()

    def _safe(text: str) -> str:
        """Strip characters that break JSON strings."""
        return re.sub(r'[\x00-\x1f\x22\x5c]', ' ', str(text or '')).strip()

    articles_text = ""
    for i, a in enumerate(articles[:max_articles]):
        competitor_flag = " [COMPETITOR SEARCH]" if a.get('_competitor_search') else ""
        articles_text += (
            f"\nArticle {i+1}{competitor_flag}:"
            f"\nTitle: {_safe(a.get('title', ''))}"
            f"\nSource: {_safe(a.get('source', ''))}"
            f"\nURL: {a.get('url', '')}"
            f"\nDate: {a.get('date', '')} ({_safe(a.get('date_display', ''))})"
            f"\nSnippet: {_safe(a.get('snippet', ''))}"
            f"\n---"
        )

    prompt = f"""You are a market intelligence analyst for Water Ever — premium functional hydration brand (quiet luxury positioning, protein water 269ml, Brazil-focused but global awareness).

CRITICAL: Return ONLY a single valid JSON object. No markdown, no code fences, no line breaks inside string values. All string values must be on a single line.

Analyze these {len(articles[:max_articles])} news articles about {', '.join(segment_labels)} in {', '.join(country_labels)}.
Known competitors: {', '.join(competitor_names[:6])}
Note: articles tagged [COMPETITOR SEARCH] were fetched via a direct search for that competitor's name — classify them as category "competitor" and prioritize extracting competitor_activity from them.

For each relevant article, classify and extract insights.
Return ONLY valid JSON:

{{
  "summary": "2 sentence executive summary of the market landscape",
  "articles": [
    {{
      "id": "uuid here",
      "headline": "article title",
      "source_name": "source",
      "source_url": "url",
      "published_date": "YYYY-MM-DD",
      "published_date_display": "Month DD, YYYY",
      "country": "2-letter code",
      "segment": "segment name",
      "category": "competitor|trend|market_data|regulatory|consumer_behavior|innovation",
      "summary": "2 sentence summary",
      "relevance": "1 sentence — why this matters for Water Ever",
      "relevance_score": 8,
      "is_highlighted": false
    }}
  ],
  "highlighted": [
    {{
      "headline": "most important item",
      "source_url": "url",
      "published_date": "YYYY-MM-DD",
      "summary": "why this is critical",
      "relevance": "impact for Water Ever",
      "category": "trend",
      "is_highlighted": true
    }}
  ],
  "trends": [
    {{
      "trend": "trend name",
      "description": "what it means",
      "evidence": "which articles support this",
      "impact_for_waterever": "how Water Ever should respond",
      "urgency": "high|medium|low"
    }}
  ],
  "competitor_activity": [
    {{
      "competitor": "name",
      "activity": "what they did",
      "source_url": "url",
      "date": "YYYY-MM-DD",
      "threat_level": "high|medium|low",
      "recommended_response": "how Water Ever should react"
    }}
  ]
}}

Include 2-3 highlighted items (most urgent/relevant).
Include 2-3 trends identified from the articles.
Only include competitor_activity if there is actual competitor news.
Keep all source_url values exactly as provided — do not modify URLs.

Articles to analyze:
{articles_text}"""

    def _call_claude(extra_instruction=""):
        full_prompt = prompt + extra_instruction if extra_instruction else prompt
        msg = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=6000,
            messages=[{"role": "user", "content": full_prompt}]
        )
        return msg.content[0].text

    def _parse(raw: str) -> dict:
        # Strip markdown code fences
        text = raw.strip()
        if '```' in text:
            for block in text.split('```'):
                block = block.strip()
                if block.startswith('json'):
                    block = block[4:].strip()
                if block.startswith('{'):
                    text = block
                    break

        # Clean control chars inside JSON strings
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

    response_text = _call_claude()
    try:
        return _parse(response_text)
    except json.JSONDecodeError as first_err:
        print(f"[market_intelligence] JSON parse failed, retrying with fix request: {first_err}")
        response_text = _call_claude(
            "\n\nIMPORTANT: Your previous response had invalid JSON. Return ONLY valid, minified JSON with no line breaks inside string values."
        )
        return _parse(response_text)


def run(params=None) -> dict:
    """
    Run market intelligence: fetch via SerpAPI, analyze with Claude.
    """
    params = params or {}
    segments = params.get('segments', ['functional_beverages'])
    countries = params.get('countries', ['BR'])
    custom_segment = params.get('custom_segment', '')
    custom_countries = params.get('custom_countries', [])
    max_articles = params.get('max_articles', 15)
    timeframe = params.get('timeframe', '7d')

    config = _load_config()

    segment_labels = []
    for seg_id in segments:
        seg = next((s for s in config['segments'] if s['id'] == seg_id), None)
        if seg:
            segment_labels.append(seg['label'])
    if custom_segment:
        segment_labels.append(custom_segment)

    country_labels = []
    for code in countries:
        country = next((c for c in config['countries'] if c['code'] == code), None)
        if country:
            country_labels.append(country['label'])
    country_labels.extend(custom_countries or [])

    competitor_names = [c['name'] for c in config.get('competitors', [])]

    print(f"[market_intelligence] Searching: {segment_labels} in {country_labels}")

    try:
        # Step 1: Build search queries
        segment_queries, competitor_queries = _build_search_queries(
            segments, countries, custom_segment, custom_countries, config
        )
        print(f"[market_intelligence] {len(segment_queries)} segment queries, {len(competitor_queries)} competitor queries")

        # Step 2: Fetch articles — segment budget + competitor budget (2 articles each)
        segment_budget = max(2, max_articles // len(segment_queries)) if segment_queries else 2
        raw_articles = _fetch_news_serpapi(segment_queries, max_per_query=segment_budget, timeframe=timeframe)

        # Hard limit: cap segment articles to max_articles before adding competitors
        if len(raw_articles) > max_articles:
            print(f"[market_intelligence] Trimming {len(raw_articles)} raw articles to max_articles={max_articles}")
            raw_articles = raw_articles[:max_articles]

        if competitor_queries:
            print(f"[market_intelligence] Searching competitors: {competitor_queries}")
            competitor_articles = _fetch_news_serpapi(competitor_queries, max_per_query=2, timeframe=timeframe)
            # Tag competitor articles so Claude knows they came from a direct competitor search
            for a in competitor_articles:
                a['_competitor_search'] = True
            raw_articles = raw_articles + competitor_articles

        print(f"[market_intelligence] Total raw articles to analyze: {len(raw_articles)} (segment cap: {max_articles})")

        if not raw_articles:
            print(f"[market_intelligence] No articles fetched")
            intelligence_data = {
                "searched_at": datetime.now(timezone.utc).isoformat(),
                "segments": segment_labels,
                "countries": country_labels,
                "summary": "No articles found for the selected parameters.",
                "highlighted": [],
                "articles": [],
                "trends": [],
                "competitor_activity": []
            }
        else:
            # Step 3: Analyze with Claude (text only — no web_search tool)
            print(f"[market_intelligence] Analyzing {len(raw_articles)} articles with Claude...")
            analysis = _analyze_with_claude(
                raw_articles,
                segment_labels,
                country_labels,
                competitor_names,
                max_articles=max_articles
            )

            # Add UUIDs to articles missing IDs
            for article in analysis.get('articles', []):
                if not article.get('id') or len(article.get('id', '')) < 10:
                    article['id'] = str(uuid.uuid4())

            intelligence_data = {
                "searched_at": datetime.now(timezone.utc).isoformat(),
                "segments": segment_labels,
                "countries": country_labels,
                **analysis
            }

            articles_count = len(intelligence_data.get('articles', []))
            trends_count = len(intelligence_data.get('trends', []))
            competitors_count = len(intelligence_data.get('competitor_activity', []))
            print(f"[market_intelligence] Results: {articles_count} articles, {trends_count} trends, {competitors_count} competitor activities")

    except Exception as e:
        print(f"[market_intelligence] Error: {e}")
        intelligence_data = {
            "searched_at": datetime.now(timezone.utc).isoformat(),
            "segments": segment_labels,
            "countries": country_labels,
            "summary": f"Search failed: {str(e)}",
            "highlighted": [],
            "articles": [],
            "trends": [],
            "competitor_activity": []
        }

    output = {
        "run_at": datetime.now(timezone.utc).isoformat(),
        "params": {
            "segments": segment_labels,
            "countries": country_labels,
            "custom_segment": custom_segment,
            "max_articles": max_articles,
            "timeframe": timeframe
        },
        **intelligence_data,
        "status": "ok" if intelligence_data.get('articles') else "warning",
        "summary": f"Market intelligence: {len(intelligence_data.get('articles', []))} articles, {len(intelligence_data.get('trends', []))} trends found."
    }

    os.makedirs(REPORTS_DIR, exist_ok=True)
    with open(os.path.join(REPORTS_DIR, 'market_intelligence_latest.json'), 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    history_path = os.path.join(REPORTS_DIR, 'market_intelligence_history.json')
    history = []
    if os.path.exists(history_path):
        with open(history_path, encoding='utf-8') as f:
            try:
                history = json.load(f)
            except Exception:
                history = []

    history.insert(0, {
        "run_at": output['run_at'],
        "segments": segment_labels,
        "countries": country_labels,
        "articles_found": len(intelligence_data.get('articles', [])),
        "trends_found": len(intelligence_data.get('trends', []))
    })
    history = history[:10]

    with open(history_path, 'w', encoding='utf-8') as f:
        json.dump(history, f, indent=2, ensure_ascii=False)

    _log(output['status'], output['summary'])
    return output


if __name__ == "__main__":
    result = run({
        "segments": ["functional_beverages", "protein_water"],
        "countries": ["BR", "US", "DE"],
        "max_articles": 15
    })

    print(f"\n=== SUMMARY ===")
    print(result.get('summary', ''))

    print(f"\n=== HIGHLIGHTED ===")
    for item in result.get('highlighted', []):
        print(f"  * {item.get('headline', '')}")
        print(f"    {item.get('source_url', '')}")

    print(f"\n=== TRENDS ===")
    for trend in result.get('trends', []):
        print(f"  -> {trend.get('trend', '')}: {trend.get('description', '')}")

    print(f"\n=== COMPETITOR ACTIVITY ===")
    for comp in result.get('competitor_activity', []):
        print(f"  ! {comp.get('competitor', '')}: {comp.get('activity', '')}")
