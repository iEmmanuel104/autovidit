"""CLI entry point for the AutoVidit Python worker.

Usage: python -m python.main <job_type> <job_id>
"""
from __future__ import annotations

import sys
import traceback
from datetime import datetime, timezone

from dotenv import load_dotenv

load_dotenv()

from python.config import get_supabase
from python.pipeline.orchestrator import run_job
from python.utils.logger import get_logger
from python.utils.file_manager import cleanup_temp


def main() -> None:
    if len(sys.argv) != 3:
        print("Usage: python -m python.main <job_type> <job_id>", file=sys.stderr)
        sys.exit(1)

    job_type = sys.argv[1]
    job_id = sys.argv[2]
    logger = get_logger(job_id)
    supabase = get_supabase()

    logger.info("Starting job %s of type %s", job_id, job_type)

    # Fetch job details
    result = supabase.table("jobs").select("*").eq("id", job_id).single().execute()
    job = result.data
    if not job:
        logger.error("Job %s not found in database", job_id)
        sys.exit(1)

    # Mark job as active
    supabase.table("jobs").update({
        "status": "active",
        "started_at": datetime.now(timezone.utc).isoformat(),
    }).eq("id", job_id).execute()

    try:
        output_data = run_job(job_type, job_id, job)
        logger.info("Job %s completed successfully", job_id)

        # Update job to completed
        supabase.table("jobs").update({
            "status": "completed",
            "output_data": output_data or {},
            "completed_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", job_id).execute()

        sys.exit(0)

    except Exception as exc:
        error_msg = f"{type(exc).__name__}: {exc}"
        logger.error("Job %s failed: %s", job_id, error_msg)
        logger.debug(traceback.format_exc())

        supabase.table("jobs").update({
            "status": "failed",
            "error_message": error_msg[:2000],
            "completed_at": datetime.now(timezone.utc).isoformat(),
        }).eq("id", job_id).execute()

        sys.exit(1)

    finally:
        try:
            cleanup_temp(job_id)
        except Exception:
            logger.warning("Failed to clean up temp dir for job %s", job_id)


if __name__ == "__main__":
    main()
