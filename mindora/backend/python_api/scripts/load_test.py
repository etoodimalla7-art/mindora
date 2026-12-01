"""Async load test runner against the live MINDORA FastAPI backend (Phase F2.3)."""
from __future__ import annotations

import asyncio
import json
import os
import statistics
import time
import uuid

import httpx

BASE_URL = os.environ.get("MINDORA_LOAD_BASE_URL", "http://127.0.0.1:8001/api/v1")
CONCURRENCY = int(os.environ.get("MINDORA_LOAD_CONCURRENCY", "100"))
TOTAL_REQUESTS = int(os.environ.get("MINDORA_LOAD_REQUESTS", "200"))


def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    k = max(0, min(len(ordered) - 1, int(round((pct / 100.0) * (len(ordered) - 1)))))
    return ordered[k]


async def seed_user_token(client: httpx.AsyncClient) -> str | None:
    email = f"loadtest_{uuid.uuid4().hex[:10]}@mindora.dev"
    reg = await client.post(
        f"{BASE_URL}/auth/register",
        json={
            "email": email,
            "password": "LoadTestPassword2026!",
            "full_name": "Load Tester",
            "preferred_language": "fr",
            "country_code": "CM",
        },
    )
    if reg.status_code in (200, 201):
        return reg.json().get("tokens", {}).get("access_token")
    return None


async def run_load_test() -> dict:
    timeout = httpx.Timeout(20.0, connect=5.0)
    limits = httpx.Limits(max_connections=CONCURRENCY + 20, max_keepalive_connections=CONCURRENCY)

    async with httpx.AsyncClient(timeout=timeout, limits=limits) as client:
        token = await seed_user_token(client)
        headers = {"Authorization": f"Bearer {token}"} if token else {}

        endpoints = [
            ("GET", "/health/ready", {}),
            ("GET", "/settings/public", {}),
            ("GET", "/subscriptions/plans/public", {}),
        ]
        if token:
            endpoints.extend(
                [
                    ("GET", "/papers", headers),
                    ("GET", "/dashboard", headers),
                    ("GET", "/documents/library", headers),
                    ("GET", "/mock-exams", headers),
                ]
            )

        semaphore = asyncio.Semaphore(CONCURRENCY)
        latencies_ms: list[float] = []
        status_counts: dict[str, int] = {}
        errors = 0

        async def worker(idx: int) -> None:
            nonlocal errors
            method, path, hdrs = endpoints[idx % len(endpoints)]
            async with semaphore:
                start = time.perf_counter()
                try:
                    resp = await client.request(method, f"{BASE_URL}{path}", headers=hdrs)
                    elapsed_ms = (time.perf_counter() - start) * 1000.0
                    latencies_ms.append(elapsed_ms)
                    code = str(resp.status_code)
                    status_counts[code] = status_counts.get(code, 0) + 1
                    if resp.status_code >= 500:
                        errors += 1
                except Exception:
                    elapsed_ms = (time.perf_counter() - start) * 1000.0
                    latencies_ms.append(elapsed_ms)
                    errors += 1
                    status_counts["exception"] = status_counts.get("exception", 0) + 1

        wall_start = time.perf_counter()
        await asyncio.gather(*(worker(i) for i in range(TOTAL_REQUESTS)))
        wall_elapsed = max(0.001, time.perf_counter() - wall_start)

        return {
            "base_url": BASE_URL,
            "concurrency": CONCURRENCY,
            "total_requests": TOTAL_REQUESTS,
            "wall_seconds": round(wall_elapsed, 3),
            "rps": round(TOTAL_REQUESTS / wall_elapsed, 2),
            "errors": errors,
            "error_rate_pct": round((errors / TOTAL_REQUESTS) * 100.0, 2),
            "latency_ms": {
                "min": round(min(latencies_ms), 2) if latencies_ms else 0.0,
                "mean": round(statistics.mean(latencies_ms), 2) if latencies_ms else 0.0,
                "p50": round(percentile(latencies_ms, 50), 2),
                "p95": round(percentile(latencies_ms, 95), 2),
                "p99": round(percentile(latencies_ms, 99), 2),
                "max": round(max(latencies_ms), 2) if latencies_ms else 0.0,
            },
            "status_counts": status_counts,
        }


if __name__ == "__main__":
    report = asyncio.run(run_load_test())
    print(json.dumps(report, indent=2))
