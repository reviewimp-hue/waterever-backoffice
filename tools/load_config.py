"""
Tool: load_config
Loads config/company.yaml and exposes typed helpers for agents and tools.

Usage:
    from tools.load_config import config, get_skus, get_b2b_categories, get_inventory_threshold
"""

import os
import yaml

_CONFIG_PATH = os.path.join(os.path.dirname(__file__), "..", "config", "company.yaml")

with open(_CONFIG_PATH, "r", encoding="utf-8") as _f:
    config: dict = yaml.safe_load(_f)


def get_skus(active_only: bool = True) -> list[dict]:
    """Return product SKUs from config. Filters to active only by default."""
    products = config.get("products", [])
    if active_only:
        return [p for p in products if p.get("active", True)]
    return products


def get_b2b_categories() -> list[dict]:
    """Return B2B target categories from config as list of {label, google_maps_query}."""
    return config.get("lead_generation", {}).get("target_categories", [])


def get_inventory_threshold(level: str = "low") -> int:
    """
    Return inventory alert threshold in units.

    Args:
        level: "low" (default) or "critical"
    """
    inv = config.get("inventory", {})
    if level == "critical":
        return inv.get("critical_stock_threshold_units", 100)
    return inv.get("low_stock_threshold_units", 500)
