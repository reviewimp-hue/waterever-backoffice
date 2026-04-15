"""
Tool: scrape_google_maps
Calls Google Maps Places API to find businesses near each city × category pair.

Usage:
    from tools.scrape_google_maps import scrape_google_maps
    leads = scrape_google_maps(
        countries=["BR"],
        states=["SP"],
        cities=["São Paulo", "Campinas"],
        radius_km=5,
        categories=["pilates", "yoga"],
        min_rating=3.5,
    )
"""

import os
import time
import requests
from tools.load_config import config

_MAX_RESULTS = config["lead_generation"]["max_results_per_search"]


GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json"
NEARBY_URL  = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"


def _geocode(city: str, api_key: str) -> tuple[float, float] | None:
    """Convert city name to (lat, lng). Returns None on failure."""
    resp = requests.get(GEOCODE_URL, params={"address": city, "key": api_key}, timeout=10)
    data = resp.json()
    if data.get("status") == "OK" and data.get("results"):
        loc = data["results"][0]["geometry"]["location"]
        return loc["lat"], loc["lng"]
    return None


def _nearby_search(lat: float, lng: float, radius_m: int, keyword: str, api_key: str) -> list[dict]:
    """Run a single nearby search, follow next_page_token up to 3 pages."""
    results = []
    params = {
        "location": f"{lat},{lng}",
        "radius": radius_m,
        "keyword": keyword,
        "key": api_key,
    }
    for _ in range(3):  # max 3 pages
        resp = requests.get(NEARBY_URL, params=params, timeout=10)
        data = resp.json()
        if data.get("status") not in ("OK", "ZERO_RESULTS"):
            break
        results.extend(data.get("results", []))
        token = data.get("next_page_token")
        if not token:
            break
        time.sleep(2)  # required delay before next_page_token is valid
        params = {"pagetoken": token, "key": api_key}
    return results


def _get_phone(place_id: str, api_key: str) -> str | None:
    """Fetch phone from Place Details (not included in nearby search)."""
    resp = requests.get(
        DETAILS_URL,
        params={"place_id": place_id, "fields": "formatted_phone_number", "key": api_key},
        timeout=10,
    )
    data = resp.json()
    if data.get("status") == "OK":
        return data.get("result", {}).get("formatted_phone_number")
    return None


def scrape_google_maps(
    countries: list[str],
    states: list[str],
    cities: list[str],
    radius_km: int,
    categories: list[str],
    min_rating: float = 3.5,
) -> list[dict]:
    """
    Search Google Maps for businesses matching each city × category pair.

    Returns deduplicated list of:
        {name, address, phone, place_id, rating, lat, lng,
         city, state, category, contact_missing}
    """
    api_key = os.environ.get("GOOGLE_MAPS_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_MAPS_API_KEY not set in environment")

    radius_m = radius_km * 1000
    seen_ids: set[str] = set()
    all_leads: list[dict] = []

    for city in cities:
        coords = _geocode(city, api_key)
        if not coords:
            print(f"[scrape_google_maps] Could not geocode city: {city} — skipping")
            continue
        lat, lng = coords

        # Infer state label from states list (first match or first item)
        state_label = states[0] if states else ""

        for category in categories:
            raw_results = None
            try:
                raw_results = _nearby_search(lat, lng, radius_m, category, api_key)
            except requests.exceptions.RequestException:
                time.sleep(2)
                try:
                    raw_results = _nearby_search(lat, lng, radius_m, category, api_key)
                except Exception as e:
                    print(f"[scrape_google_maps] Rate limit / error on {city}/{category}: {e}")
                    continue

            for place in raw_results:
                place_id = place.get("place_id")
                if not place_id or place_id in seen_ids:
                    continue

                rating = place.get("rating", 0.0)
                if rating < min_rating:
                    continue

                seen_ids.add(place_id)

                # Phone requires a Details call
                phone = None
                try:
                    phone = _get_phone(place_id, api_key)
                except Exception:
                    pass

                location = place.get("geometry", {}).get("location", {})
                lead = {
                    "name": place.get("name", ""),
                    "address": place.get("vicinity", ""),
                    "phone": phone,
                    "place_id": place_id,
                    "rating": rating,
                    "lat": location.get("lat"),
                    "lng": location.get("lng"),
                    "city": city,
                    "state": state_label,
                    "category": category,
                    "contact_missing": phone is None,
                }
                all_leads.append(lead)
                if len(all_leads) >= _MAX_RESULTS:
                    return all_leads

    return all_leads
