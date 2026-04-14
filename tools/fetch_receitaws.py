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
         registration_date, enrichment_status}

    On failure returns {enrichment_status: "partial"}.

    Note: free tier limit — always pause 20s between calls in batch.
    """
    clean = _clean_cnpj(cnpj)
    if len(clean) != 14:
        return {"cnpj": cnpj, "enrichment_status": "partial", "error": "invalid_cnpj"}

    url = RECEITAWS_URL.format(cnpj=clean)

    try:
        resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})

        if resp.status_code == 404:
            return {"cnpj": cnpj, "enrichment_status": "partial", "error": "cnpj_not_found"}

        if resp.status_code == 429:
            # Rate limited — wait and retry once
            time.sleep(3)
            resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})

        resp.raise_for_status()
        data = resp.json()

        if data.get("status") == "ERROR":
            return {"cnpj": cnpj, "enrichment_status": "partial", "error": data.get("message", "unknown")}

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

    except requests.exceptions.Timeout:
        time.sleep(3)
        try:
            resp = requests.get(url, timeout=15, headers={"User-Agent": "WaterEver/1.0"})
            resp.raise_for_status()
            data = resp.json()
            return {
                "company_name": data.get("nome", ""),
                "cnpj": cnpj,
                "enrichment_status": "full",
            }
        except Exception:
            return {"cnpj": cnpj, "enrichment_status": "partial", "error": "timeout"}

    except Exception as e:
        return {"cnpj": cnpj, "enrichment_status": "partial", "error": str(e)}
