"""
Tool: scrape_google_maps
Searches Google Maps Places API by neighborhood to maximize results.

Search strategy:
    - cities provided  → searches each neighborhood within the city
                         × each category (up to 300 unique results)
    - only states      → text search "{category} {state} Brazil"
    - no location      → text search "{category} Brazil"

City validation: discards results from neighboring cities.
Deduplication: by place_id across all neighborhood searches.
"""

import os
import time
import unicodedata
import requests
from tools.load_config import config

_MAX_RESULTS = config["lead_generation"]["max_results_per_search"]

TEXT_SEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"
DETAILS_URL     = "https://maps.googleapis.com/maps/api/place/details/json"


def _text_search(query: str, api_key: str) -> list[dict]:
    """Run a text search, follow next_page_token up to 3 pages."""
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

    # Strategy 1: extract from address_components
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

    # Strategy 2: fallback — extract from formatted_address
    # Format: "Rua X, 123 - BAIRRO, Cidade - SP, CEP, Brazil"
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
    """
    Normalize text for city matching:
    - Lowercase
    - Remove accents (São Paulo → sao paulo)
    - Strip extra whitespace
    """
    text = text.lower().strip()
    nfkd = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in nfkd if not unicodedata.combining(c))
    return text


def _filter_by_city(places: list[dict], city: str) -> list[dict]:
    """
    Keep places whose address plausibly belongs to the target city.
    Uses relaxed matching — checks city name OR known district/neighborhood patterns.
    Discards only results that explicitly mention a DIFFERENT city.
    """
    city_normalized = _normalize_text(city)

    # Known neighboring cities to explicitly exclude when target is São Paulo
    OTHER_CITIES = [
        "guaruja", "santos", "campinas", "osasco",
        "guarulhos", "santo andre", "sao bernardo",
        "mogi das cruzes", "suzano", "diadema",
    ]

    filtered = []
    for place in places:
        address = place.get("formatted_address", "") or place.get("vicinity", "")
        address_normalized = _normalize_text(address)

        # PASS: address contains the target city name
        if city_normalized in address_normalized:
            filtered.append(place)
            continue

        # PASS: address contains only state/country level info (no specific other city)
        # These are ambiguous — keep them, better to include than exclude
        if " - sp" in address_normalized or city_normalized not in address_normalized:
            if not any(c in address_normalized for c in OTHER_CITIES):
                filtered.append(place)
                continue

        # DISCARD: address explicitly mentions a different known city
        name = place.get("name", "unknown")
        print(f"[scrape_google_maps] Discarded '{name}' — address: '{address}'")

    return filtered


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
    """Map category label to better Google Maps search terms."""
    return CATEGORY_QUERY_MAP.get(category.lower().strip(), category.lower().strip())


# ── Neighborhood map ──────────────────────────────────────────────────────────

CITY_NEIGHBORHOODS = {
    "são paulo": [
        "Jardins", "Pinheiros", "Vila Madalena", "Moema", "Itaim Bibi",
        "Vila Olimpia", "Brooklin", "Santo André", "Perdizes", "Lapa",
        "Santana", "Vila Mariana", "Paraíso", "Bela Vista", "República",
        "Centro", "Tatuapé", "Penha", "Ipiranga", "Campo Belo",
        "Morumbi", "Butantã", "Jabaquara", "Santo Amaro", "Saúde",
    ],
    "rio de janeiro": [
        "Ipanema", "Leblon", "Copacabana", "Barra da Tijuca", "Botafogo",
        "Flamengo", "Tijuca", "Méier", "Madureira", "Centro",
        "Recreio", "Jacarepaguá", "Vila Isabel", "Grajaú", "Andaraí",
    ],
    "belo horizonte": [
        "Savassi", "Lourdes", "Funcionários", "Centro", "Pampulha",
        "Buritis", "Belvedere", "Santa Efigênia", "Floresta", "Mangabeiras",
    ],
    "curitiba": [
        "Batel", "Água Verde", "Centro", "Bigorrilho", "Mercês",
        "Bacacheri", "Portão", "Boa Vista", "Xaxim", "Hauer",
    ],
    "porto alegre": [
        "Moinhos de Vento", "Petrópolis", "Bela Vista", "Centro",
        "Boa Vista", "Menino Deus", "Auxiliadora", "Higienópolis", "Navegantes",
    ],
    "salvador": [
        "Barra", "Pituba", "Itaigara", "Graça", "Centro",
        "Ondina", "Rio Vermelho", "Stella Maris", "Caminho das Árvores",
    ],
    "fortaleza": [
        "Meireles", "Aldeota", "Cocó", "Varjota", "Centro",
        "Benfica", "Fátima", "Papicu", "Dionísio Torres",
    ],
    "campinas": [
        "Centro", "Cambuí", "Jardim Guanabara", "Bosque", "Taquaral",
        "Nova Campinas", "Barão Geraldo", "Jardim América",
    ],
    "default": ["Centro", "Norte", "Sul", "Leste", "Oeste"],
}


def _get_neighborhoods(city: str) -> list[str]:
    """Return neighborhood list for a city, or default cardinal zones."""
    normalized = _normalize_text(city)
    for key in CITY_NEIGHBORHOODS:
        key_normalized = _normalize_text(key)
        if key_normalized in normalized or normalized in key_normalized:
            return CITY_NEIGHBORHOODS[key]
    return CITY_NEIGHBORHOODS["default"]


def scrape_google_maps(
    countries: list[str],
    states: list[str],
    cities: list[str],
    categories: list[str],
    min_rating: float = 0,
) -> list[dict]:
    """
    Search Google Maps for businesses matching categories, using the best
    available location scope.

    Strategy:
        cities provided  → searches each neighborhood × each category (up to 300 results)
        only states      → text search per state × category
        no location      → text search per category + "Brazil"

    Returns deduplicated list of lead dicts.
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
            rating = place.get("rating")  # None if no rating
            if rating is not None and min_rating > 0 and rating < min_rating:
                continue
            # If rating is None → include (no rating available)
            # If min_rating is 0 → include everything
            seen_ids.add(place_id)
            lead = _place_to_lead(place, category, city, state, api_key)
            all_leads.append(lead)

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

    # ── Strategy A: cities provided ──────────────────────────────────────────
    if cities:
        for city in cities:
            state_label = states[0] if states else ""
            neighborhoods = _get_neighborhoods(city)

            for category in categories:
                mapped = _map_category(category)
                seen_in_city: set[str] = set()

                for neighborhood in neighborhoods:
                    if len(all_leads) >= _MAX_RESULTS:
                        break

                    query = f"{mapped} {neighborhood} {city}"
                    if state_label:
                        query = f"{mapped} {neighborhood} {city} {state_label}"

                    raw = _safe_text(query)

                    # Filter by city name in address
                    filtered = _filter_by_city(raw, city)

                    # Deduplicate within this city search
                    new_results = []
                    for place in filtered:
                        pid = place.get("place_id")
                        if pid and pid not in seen_in_city:
                            seen_in_city.add(pid)
                            new_results.append(place)

                    _collect(new_results, category, city, state_label)

                    time.sleep(0.5)  # small pause between neighborhood queries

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
