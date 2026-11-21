"""Thin client for the scoring API. Base URL from BAZARO_API_URL (Docker: http://api:8000)."""
from __future__ import annotations

import os

import requests

TIMEOUT = 10


def base_url() -> str:
    return os.environ.get("BAZARO_API_URL", "http://localhost:8000").rstrip("/")


class ApiUnavailable(RuntimeError):
    pass


def _call(method: str, path: str, **kw):
    try:
        r = requests.request(method, base_url() + path, timeout=TIMEOUT, **kw)
    except requests.RequestException as e:
        raise ApiUnavailable(f"The scoring API is not reachable at {base_url()} ({type(e).__name__}).") from e
    if r.status_code >= 400:
        try:
            detail = r.json().get("detail", r.text)
        except ValueError:
            detail = r.text
        raise ApiUnavailable(f"The scoring API returned HTTP {r.status_code}: {detail}")
    return r.json()


def health() -> dict:
    return _call("GET", "/health")


def models() -> dict:
    return _call("GET", "/models")


def score(target: str, records: list, top_k: int = 6) -> dict:
    return _call("POST", f"/score/{target}", json={"records": records, "top_k": top_k})
