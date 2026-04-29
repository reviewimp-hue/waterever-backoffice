"""
Tool: fetch_receitaws
Queries ReceitaWS (free, no API key) to enrich a CNPJ with company data.

Usage:
    from tools.fetch_receitaws import fetch_receitaws
    data = fetch_receitaws("12.345.678/0001-99")
"""

import re
import time
import requests

RECEITAWS_URL = "https://www.receitaws.com.br/v1/cnpj/{cnpj}"


def _clean_cnpj(cnpj: str) -> str:
    """Strip all non-digit characters from CNPJ."""
    return re.sub(r"\D", "", cnpj)


def fetch_receitaws(cnpj: str) -> dict:
    """
    Fetch company data for a CNPJ from ReceitaWS.

    Returns:
        {company_name, cnpj, address, email, phone, size, status,
         registration_date, enrichment_status: "full"}

    On invalid CNPJ: {enrichment_status: "invalid_cnpj"}
    On 404 / not found: {enrichment_status: "not_found"}
    On other failure: {enrichment_status: "partial", error: ...}

    Note: free tier limit — always pause 20s between calls in batch.
    """
    clean = _clean_cnpj(cnpj)
    if len(clean) != 14:
        return {"cnpj": cnpj, "enrichment_status": "invalid_cnpj"}

    url = RECEITAWS_URL.format(cnpj=clean)

    def _parse_response(data: dict) -> dict:
        if data.get("status") == "ERROR":
            return {"cnpj": cnpj, "enrichment_status": "not_found", "error": data.get("message", "unknown")}
        address_parts = [
            data.get("logradouro", ""),
            data.get("numero", ""),
            data.get("bairro", ""),
            data.get("municipio", ""),
            data.get("uf", ""),
            data.get("cep", ""),
        ]
        address = ", ".join(p for p in address_parts if p)
        return {
            "company_name": data.get("nome", ""),
            "cnpj": cnpj,
            "address": address,
            "email": data.get("email") or None,
            "phone": data.get("telefone") or None,
            "size": data.get("porte", ""),
            "status": data.get("situacao", ""),
            "registration_date": data.get("abertura", ""),
            "enrichment_status": "full",
        }

    try:
        resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})

        if resp.status_code == 404:
            return {"cnpj": cnpj, "enrichment_status": "not_found"}

        if resp.status_code == 429:
            time.sleep(30)
            resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})

        resp.raise_for_status()
        return _parse_response(resp.json())

    except requests.exceptions.Timeout:
        time.sleep(3)
        try:
            resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})
            resp.raise_for_status()
            return _parse_response(resp.json())
        except Exception:
            return {"cnpj": cnpj, "enrichment_status": "partial", "error": "timeout"}

    except Exception as e:
        return {"cnpj": cnpj, "enrichment_status": "partial", "error": str(e)}


def search_cnpj_by_name(company_name: str, city: str = "") -> str | None:
    """
    Search for a CNPJ using company name via BrasilAPI.
    Returns the first matching CNPJ or None if not found.

    Uses BrasilAPI which is free and requires no API key:
    GET https://brasilapi.com.br/api/cnpj/v1/search?query={name}
    """
    import urllib.parse

    query = company_name.strip()
    if city:
        query = f"{query} {city}"

    encoded = urllib.parse.quote(query)
    url = f"https://brasilapi.com.br/api/cnpj/v1/search?query={encoded}"

    try:
        resp = requests.get(url, timeout=15)
        if resp.status_code != 200:
            return None

        data = resp.json()
        cnpjs = data.get("cnpjs", []) or (data if isinstance(data, list) else [])

        if cnpjs:
            first = cnpjs[0]
            if isinstance(first, dict):
                return first.get("cnpj") or first.get("tax_id")
            return str(first)
    except Exception as e:
        print(f"[fetch_receitaws] search_cnpj_by_name error: {e}")

    return None
