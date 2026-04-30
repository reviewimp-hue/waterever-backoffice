"""
Centralized logging for Water Ever agents.

Usage in any agent:
    from tools.logger import get_logger, log_agent_run

    logger = get_logger("my_agent")
    logger.info("Starting run")
    logger.error("Something failed: %s", err)
    log_agent_run("my_agent", "finance", "ok", "processed 5 SKUs")
"""

import csv
import logging
import os
from datetime import datetime, timezone
from pathlib import Path

REPORTS_DIR = Path(__file__).parent.parent / "data" / "reports"
LOG_FILE = REPORTS_DIR / "agent_log.csv"
_CSV_FIELDS = ["timestamp", "agent", "department", "status", "summary"]


def get_logger(name: str) -> logging.Logger:
    """Return a configured logger for the given agent name."""
    logger = logging.getLogger(f"waterever.{name}")
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter(
            "%(asctime)s [%(name)s] %(levelname)s — %(message)s",
            datefmt="%Y-%m-%dT%H:%M:%S",
        ))
        logger.addHandler(handler)
    logger.setLevel(logging.DEBUG if os.environ.get("FLASK_ENV") == "development" else logging.INFO)
    return logger


def log_agent_run(agent: str, department: str, status: str, summary: str) -> None:
    """Append one structured entry to the shared agent_log.csv."""
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    file_exists = LOG_FILE.exists()
    with open(LOG_FILE, "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=_CSV_FIELDS)
        if not file_exists:
            writer.writeheader()
        writer.writerow({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "agent": agent,
            "department": department,
            "status": status,
            "summary": summary,
        })
