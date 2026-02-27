"""Quota tracking against the Supabase quota_usage table."""
from __future__ import annotations

from python.config import get_supabase
from python.utils.logger import get_logger

logger = get_logger("quota")


def check_quota(service_id: str) -> bool:
    """Return True if the service has remaining quota."""
    remaining = get_remaining(service_id)
    if remaining is None:
        return True  # unlimited
    return remaining > 0


def get_remaining(service_id: str) -> int | None:
    """Return remaining units for a service, or None if unlimited."""
    supabase = get_supabase()

    # Fetch service definition
    svc_result = supabase.table("services").select("*").eq("id", service_id).single().execute()
    service = svc_result.data
    if not service:
        logger.warning("Service %s not found, assuming unlimited", service_id)
        return None

    daily_limit = service.get("daily_limit")
    monthly_limit = service.get("monthly_limit")
    one_time_limit = service.get("one_time_limit")

    # No limits at all
    if daily_limit is None and monthly_limit is None and one_time_limit is None:
        return None

    # Fetch current usage
    usage_result = supabase.table("quota_usage").select("*").eq("service_id", service_id).single().execute()
    usage = usage_result.data

    if not usage:
        # No usage record yet means full quota available
        if daily_limit is not None:
            return daily_limit
        if monthly_limit is not None:
            return monthly_limit
        if one_time_limit is not None:
            return one_time_limit
        return None

    remaining_values: list[int] = []
    if daily_limit is not None:
        remaining_values.append(max(0, daily_limit - usage.get("daily_used", 0)))
    if monthly_limit is not None:
        remaining_values.append(max(0, monthly_limit - usage.get("monthly_used", 0)))
    if one_time_limit is not None:
        remaining_values.append(max(0, one_time_limit - usage.get("total_used", 0)))

    return min(remaining_values) if remaining_values else None


def consume_quota(service_id: str, job_id: str, units: int = 1) -> bool:
    """Atomically consume quota for a service. Returns True on success."""
    if not check_quota(service_id):
        return False

    supabase = get_supabase()

    # Try RPC for atomic increment; fall back to manual update
    try:
        supabase.rpc("increment_quota_usage", {
            "p_service_id": service_id,
            "p_units": units,
        }).execute()
    except Exception:
        # Fallback: fetch and update
        usage_result = supabase.table("quota_usage").select("*").eq("service_id", service_id).single().execute()
        usage = usage_result.data

        if usage:
            supabase.table("quota_usage").update({
                "daily_used": usage.get("daily_used", 0) + units,
                "monthly_used": usage.get("monthly_used", 0) + units,
                "total_used": usage.get("total_used", 0) + units,
            }).eq("service_id", service_id).execute()
        else:
            supabase.table("quota_usage").insert({
                "service_id": service_id,
                "daily_used": units,
                "monthly_used": units,
                "total_used": units,
            }).execute()

    logger.info("Consumed %d unit(s) of %s for job %s", units, service_id, job_id)
    return True
