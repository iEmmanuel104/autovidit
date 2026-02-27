"""Retry with exponential backoff decorator."""
from __future__ import annotations

import time
import functools
from typing import TypeVar, Callable, Any

from python.utils.logger import get_logger

T = TypeVar("T")

logger = get_logger("retry")


class QuotaExhaustedError(Exception):
    """Raised when all services for a category are out of quota."""
    pass


def retry_with_backoff(
    fn: Callable[..., T] | None = None,
    *,
    max_retries: int = 3,
    base_delay: float = 30.0,
) -> Any:
    """Decorator: retry a function with exponential backoff.

    Usage:
        @retry_with_backoff
        def do_something(): ...

        @retry_with_backoff(max_retries=5, base_delay=10)
        def do_something(): ...
    """
    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        @functools.wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> T:
            last_exc: Exception | None = None
            for attempt in range(max_retries + 1):
                try:
                    return func(*args, **kwargs)
                except QuotaExhaustedError:
                    raise
                except Exception as exc:
                    last_exc = exc
                    if attempt < max_retries:
                        delay = base_delay * (2 ** attempt)
                        logger.warning(
                            "Attempt %d/%d for %s failed: %s. Retrying in %.0fs...",
                            attempt + 1, max_retries, func.__name__, exc, delay,
                        )
                        time.sleep(delay)
                    else:
                        logger.error(
                            "All %d attempts for %s failed.", max_retries + 1, func.__name__
                        )
            raise last_exc  # type: ignore[misc]
        return wrapper  # type: ignore[return-value]

    if fn is not None:
        return decorator(fn)
    return decorator
