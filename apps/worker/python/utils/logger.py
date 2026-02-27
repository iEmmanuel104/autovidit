"""Structured logging with job_id context."""
from __future__ import annotations

import logging
import sys


def get_logger(job_id: str | None = None) -> logging.Logger:
    name = f"autovidit.{job_id}" if job_id else "autovidit"
    logger = logging.getLogger(name)

    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        fmt = f"[%(levelname)s][{job_id or 'worker'}] %(message)s"
        handler.setFormatter(logging.Formatter(fmt))
        logger.addHandler(handler)
        logger.setLevel(logging.DEBUG)
        logger.propagate = False

    return logger
