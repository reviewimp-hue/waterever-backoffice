"""
Tool: scrape_google_maps
Searches Google Maps Places API using a geographic grid to maximize results.

Search strategy:
    - cities provided  → divides city bounding box into a grid of points,
                         runs Nearby Search per cell × per category (up to max_results)
    - only states      → text search "{category} {state} Brazil"
    - no location      → text search "{category} Brazil"

Grid cell radius: 2km (ensures full coverage without gaps).
Deduplication: by place_id across all grid cells and categories.
"""

import os
import math
import time
import unicodedata
import requests
from tools.load_config import config

_MAX_RESULTS  = config["lead_generation"]["max_results_per_search"]
_GRID_RADIUS_M = 2000  # meters per grid cell

TEXT_SEARCH_URL   = "https://maps.googleapis.com/maps/api/place/textsearch/json"
NEARBY_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
DETAILS_URL       = "https://maps.googleapis.com/maps/api/place/details/json"
GEOCODE_URL       = "https://maps.googleapis.com/maps/api/geocode/json"


# ── Geocoding / grid helpers ──────────────────────────────────────────────────

def _get_city_bbox(city: str, state: str, api_key: str) -> dict | None:
    """
    Return the viewport bounding box for a city via Geocoding API.
    Returns {"lat_min", "lat_max", "lng_min", "lng_max"} or None on failure.
    """
    address = f"{city}, {state}, Brazil" if state else f"{city}, Brazil"
    resp = requests.get(
        GEOCODE_URL,
        params={"address": address, "key": api_key},
        timeout=10,
    )
    data = resp.json()
    if data.get("status") != "OK" or not data.get("results"):
        return None
    viewport = data["results"][0]["geometry"]["viewport"]
    return {
        "lat_min": viewport["southwest"]["lat"],
        "lat_max": viewport["northeast"]["lat"],
        "lng_min": viewport["southwest"]["lng"],
        "lng_max": viewport["northeast"]["lng"],
    }


def _generate_grid(bbox: dict, radius_m: int) -> list[tuple[float, float]]:
    """
    Generate a list of (lat, lng) center points covering the bbox.
    Spacing equals radius_m so adjacent circles overlap and leave no gaps.
    """
    # 1 degree latitude ≈ 111,320 m (constant)
    # 1 degree longitude ≈ 111,320 * cos(lat) m (varies with latitude)
    lat_step = radius_m / 111_320
    mid_lat  = (bbox["lat_min"] + bbox["lat_max"]) / 2
    lng_step = radius_m / (111_320 * math.cos(math.radians(mid_lat)))

    points = []
    lat = bbox["lat_min"]
    while lat <= bbox["lat_max"]:
        lng = bbox["lng_min"]
        while lng <= bbox["lng_max"]:
            points.append((round(lat, 6), round(lng, 6)))
            lng += lng_step
        lat += lat_step

    return points


# ── API call helpers ──────────────────────────────────────────────────────────

def _nearby_search(lat: float, lng: float, radius_m: int, keyword: str, api_key: str) -> list[dict]:
    """Nearby Search with pagination (up to 3 pages = 60 results max)."""
    results = []
    params = {
        "location": f"{lat},{lng}",
        "radius": radius_m,
        "keyword": keyword,
        "key": api_key,
    }
    for _ in range(3):
        resp = requests.get(NEARBY_SEARCH_URL, params=params, timeout=10)
        data = resp.json()
        if data.get("status") not in ("OK", "ZERO_RESULTS"):
            break
        results.extend(data.get("results", []))
        token = data.get("next_page_token")
        if not token:
            break
        time.sleep(2)
        params = {"pagetoken": token, "key": api_key}
    return results


def _text_search(query: str, api_key: str) -> list[dict]:
    """Text Search with pagination (up to 3 pages = 60 results max)."""
    results = []
    params = {"query": query, "key": api_key}
    for _ in range(3):
        resp = requests.get(TEXT_SEARCH_URL, params=params, timeout=10)
        data = resp.json()
        if data.get("status") not in ("OK", "ZERO_RESULTS"):
            break
        results.extend(data.get("results", []))
        token = data.get("next_page_token")
        if not token:
            break
        time.sleep(2)
        params = {"pagetoken": token, "key": api_key}
    return results


def _get_place_details(place_id: str, api_key: str) -> dict:
    """Fetch phone, website and neighborhood from Place Details API."""
    resp = requests.get(
        DETAILS_URL,
        params={
            "place_id": place_id,
            "fields": "formatted_phone_number,website,address_components,formatted_address",
            "key": api_key,
        },
        timeout=10,
    )
    data = resp.json()
    result = data.get("result", {})

    neighborhood = ""
    neighborhood_types = [
        "sublocality_level_1",
        "sublocality",
        "neighborhood",
        "sublocality_level_2",
    ]
    for component in result.get("address_components", []):
        types = component.get("types", [])
        if any(t in types for t in neighborhood_types):
            neighborhood = component.get("long_name", "")
            break

    if not neighborhood:
        formatted = result.get("formatted_address", "")
        if " - " in formatted:
            parts = formatted.split(" - ")
            if len(parts) >= 2:
                bairro_part = parts[1].split(",")[0].strip()
                if bairro_part and len(bairro_part) > 2 and not bairro_part.isupper():
                    neighborhood = bairro_part

    return {
        "phone": result.get("formatted_phone_number"),
        "website": result.get("website"),
        "neighborhood": neighborhood,
    }


def _place_to_lead(place: dict, category: str, city: str, state: str, api_key: str) -> dict:
    """Convert a Places API result dict to a lead dict."""
    place_id = place.get("place_id", "")
    details = {}
    try:
        details = _get_place_details(place_id, api_key)
    except Exception:
        pass

    location = place.get("geometry", {}).get("location", {})
    return {
        "name": place.get("name", ""),
        "address": place.get("formatted_address") or place.get("vicinity", ""),
        "neighborhood": details.get("neighborhood", ""),
        "phone": details.get("phone"),
        "website": details.get("website"),
        "place_id": place_id,
        "rating": place.get("rating"),
        "rating_count": place.get("user_ratings_total", 0),
        "lat": location.get("lat"),
        "lng": location.get("lng"),
        "city": city,
        "state": state,
        "category": category,
        "contact_missing": details.get("phone") is None,
    }


def _normalize_text(text: str) -> str:
    text = text.lower().strip()
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(c for c in nfkd if not unicodedata.combining(c))


# ── Category query mapping ────────────────────────────────────────────────────

CATEGORY_QUERY_MAP = {
    "academia":       "academia gym fitness",
    "pilates studio": "pilates studio",
    "yoga studio":    "yoga studio",
    "café premium":   "cafe coffee specialty",
    "natural store":  "loja natural organico",
    "wellness space": "spa wellness center",
    "spa":            "spa beauty",
    "hotel":          "hotel",
    "resort":         "resort",
}


def _map_category(category: str) -> str:
    return CATEGORY_QUERY_MAP.get(category.lower().strip(), category.lower().strip())


# ── Main function ─────────────────────────────────────────────────────────────

def scrape_google_maps(
    countries: list[str],
    states: list[str],
    cities: list[str],
    categories: list[str],
    min_rating: float = 0,
) -> list[dict]:
    """
    Search Google Maps for businesses matching categories.

    Strategy:
        cities provided  → grid of Nearby Search queries covering the city bbox
        only states      → text search per state × category
        no location      → text search per category + "Brazil"

    Returns deduplicated list of lead dicts (up to max_results_per_search).
    """
    api_key = os.environ.get("GOOGLE_MAPS_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_MAPS_API_KEY not set in environment")

    seen_ids: set[str] = set()
    all_leads: list[dict] = []

    def _collect(raw_results: list[dict], category: str, city: str, state: str) -> None:
        for place in raw_results:
            if len(all_leads) >= _MAX_RESULTS:
                return
            place_id = place.get("place_id")
            if not place_id or place_id in seen_ids:
                continue
            rating = place.get("rating")
            if rating is not None and min_rating > 0 and rating < min_rating:
                continue
            seen_ids.add(place_id)
            lead = _place_to_lead(place, category, city, state, api_key)
            all_leads.append(lead)

    def _safe_nearby(lat, lng, radius, keyword):
        try:
            return _nearby_search(lat, lng, radius, keyword, api_key)
        except requests.exceptions.RequestException:
            time.sleep(2)
            try:
                return _nearby_search(lat, lng, radius, keyword, api_key)
            except Exception as e:
                print(f"[scrape_google_maps] Error on nearby search: {e}")
                return []

    def _safe_text(query):
        try:
            return _text_search(query, api_key)
        except requests.exceptions.RequestException:
            time.sleep(2)
            try:
                return _text_search(query, api_key)
            except Exception as e:
                print(f"[scrape_google_maps] Error on text search: {e}")
                return []

    # ── Strategy A: cities provided — geographic grid ─────────────────────────
    if cities:
        for city in cities:
            state_label = states[0] if states else ""

            bbox = _get_city_bbox(city, state_label, api_key)
            if not bbox:
                print(f"[scrape_google_maps] Could not get bbox for '{city}', skipping.")
                continue

            grid = _generate_grid(bbox, _GRID_RADIUS_M)
            print(f"[scrape_google_maps] {city}: {len(grid)} grid cells (radius={_GRID_RADIUS_M}m)")

            for category in categories:
                keyword = _map_category(category)

                for lat, lng in grid:
                    if len(all_leads) >= _MAX_RESULTS:
                        break

                    raw = _safe_nearby(lat, lng, _GRID_RADIUS_M, keyword)
                    _collect(raw, category, city, state_label)
                    time.sleep(0.3)

        return all_leads

    # ── Strategy B: only states ───────────────────────────────────────────────
    if states:
        for state in states:
            for category in categories:
                if len(all_leads) >= _MAX_RESULTS:
                    return all_leads
                mapped = _map_category(category)
                query = f"{mapped} {state} Brazil"
                raw = _safe_text(query)
                _collect(raw, category, "", state)

        return all_leads

    # ── Strategy C: no location — nationwide ─────────────────────────────────
    for category in categories:
        if len(all_leads) >= _MAX_RESULTS:
            return all_leads
        mapped = _map_category(category)
        query = f"{mapped} Brazil"
        raw = _safe_text(query)
        _collect(raw, category, "", "")

    return all_leads
