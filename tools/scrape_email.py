"""
Tool: scrape_email
Scrapes email addresses from a company website.

Strategy (in order):
1. Try /contato, /contact, /fale-conosco, /sobre pages
2. Fallback to homepage
3. Extract emails via regex from HTML content
4. Filter out generic/invalid emails

Usage:
    from tools.scrape_email import scrape_email
    email = scrape_email("https://www.academia.com.br")
"""

import re
import time
import requests
from urllib.parse import urljoin, urlparse

# Pages most likely to contain contact email
CONTACT_PATHS = [
    "/contato",
    "/contact",
    "/fale-conosco",
    "/fale-com-a-gente",
    "/sobre",
    "/sobre-nos",
    "/about",
    "/quem-somos",
]

# Domains to exclude from results
EXCLUDED_DOMAINS = {
    "sentry.io", "example.com", "email.com", "test.com",
    "wixpress.com", "squarespace.com", "wordpress.com",
    "googleapis.com", "gstatic.com", "facebook.com",
    "instagram.com", "whatsapp.com", "google.com",
}

# Patterns that indicate a fake or template email
EXCLUDED_PATTERNS = [
    r"^email@", r"^seu@", r"^your@", r"^info@example",
    r"@seudominio", r"@yourdomain", r"noreply@", r"no-reply@",
]

EMAIL_REGEX = re.compile(
    r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9.-]+"
)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}


def _normalize_url(website: str) -> str:
    """Ensure URL has scheme."""
    website = website.strip()
    if not website.startswith(("http://", "https://")):
        website = "https://" + website
    return website.rstrip("/")


def _fetch_page(url: str, timeout: int = 8) -> str | None:
    """Fetch HTML content of a page. Returns None on failure."""
    try:
        resp = requests.get(url, headers=HEADERS, timeout=timeout, allow_redirects=True)
        if resp.status_code == 200:
            return resp.text
    except Exception as e:
        print(f"[scrape_email] Failed to fetch {url}: {e}")
    return None


def _extract_emails(html: str, base_domain: str) -> list[str]:
    """Extract and filter valid emails from HTML content."""
    raw = EMAIL_REGEX.findall(html)
    valid = []

    for email in raw:
        email = email.lower().strip(".,;:\"'")
        domain = email.split("@")[-1]

        # Skip image/file extensions mistaken for emails
        if any(email.endswith(ext) for ext in [".png", ".jpg", ".gif", ".svg", ".css", ".js"]):
            continue

        # Skip excluded domains
        if any(excl in domain for excl in EXCLUDED_DOMAINS):
            continue

        # Skip template/fake patterns
        if any(re.search(pat, email) for pat in EXCLUDED_PATTERNS):
            continue

        # Prefer emails from the same domain as the website
        if base_domain and base_domain in domain:
            valid.insert(0, email)  # prioritize own domain emails
        else:
            valid.append(email)

    # Deduplicate preserving order
    seen = set()
    result = []
    for e in valid:
        if e not in seen:
            seen.add(e)
            result.append(e)

    return result


def scrape_email(website: str) -> str | None:
    """
    Scrape email from a company website.

    Tries contact pages first, then homepage.
    Returns the most relevant email found, or None.

    Args:
        website: Company website URL (with or without https://)

    Returns:
        Email string or None if not found
    """
    if not website or website == "—":
        return None

    url = _normalize_url(website)
    parsed = urlparse(url)
    base_domain = parsed.netloc.replace("www.", "")

    all_emails = []

    # Strategy 1: try contact pages first
    for path in CONTACT_PATHS:
        contact_url = urljoin(url, path)
        html = _fetch_page(contact_url)
        if html:
            emails = _extract_emails(html, base_domain)
            if emails:
                all_emails.extend(emails)
                break  # found emails in contact page — stop
        time.sleep(0.3)

    # Strategy 2: fallback to homepage if no emails found yet
    if not all_emails:
        html = _fetch_page(url)
        if html:
            all_emails = _extract_emails(html, base_domain)

    if all_emails:
        # Return first email (own domain emails are prioritized)
        print(f"[scrape_email] Found email for {base_domain}: {all_emails[0]}")
        return all_emails[0]

    print(f"[scrape_email] No email found for {website}")
    return None
