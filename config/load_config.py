# tools/load_config.py
# ============================================================
# Loads config/company.yaml and returns it as a Python dict.
# Import this at the top of any agent or tool that needs
# company-specific settings.
#
# Usage:
#   from tools.load_config import config
#   company_name = config["company"]["name"]
#   skus = config["products"]
# ============================================================

import yaml
import os

_CONFIG_PATH = os.path.join(
    os.path.dirname(__file__),
    "..",
    "config",
    "company.yaml"
)

def _load() -> dict:
    with open(_CONFIG_PATH, "r", encoding="utf-8") as f:
        return yaml.safe_load(f)

# Single instance — imported once, reused everywhere
config = _load()


# ── Convenience helpers ──────────────────────────────────────

def get_skus(active_only: bool = True) -> list[dict]:
    """Returns list of product SKUs."""
    products = config.get("products", [])
    if active_only:
        return [p for p in products if p.get("active", True)]
    return products

def get_channels(channel_type: str = None) -> list[dict]:
    """Returns sales channels. Filter by type: 'd2c' or 'b2b'."""
    channels = config.get("channels", [])
    if channel_type:
        return [c for c in channels if c.get("type") == channel_type]
    return channels

def get_b2b_categories() -> list[str]:
    """Returns list of B2B target category labels."""
    cats = config.get("lead_generation", {}).get("target_categories", [])
    return [c["label"] for c in cats]

def get_active_agents(department: str) -> list[str]:
    """Returns list of active agent names for a department."""
    dept = config.get("agents", {}).get(department, {})
    return [name for name, active in dept.items() if active]

def get_inventory_threshold(level: str = "low") -> int:
    """Returns inventory threshold. level: 'low' or 'critical'."""
    inv = config.get("inventory", {})
    if level == "critical":
        return inv.get("critical_stock_threshold_units", 100)
    return inv.get("low_stock_threshold_units", 500)
