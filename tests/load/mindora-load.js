import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.K6_BASE_URL || "http://127.0.0.1:3000";
const DURATION = __ENV.K6_DURATION || "30s";
const VUS = Number(__ENV.K6_VUS || 100);

export const options = {
  vus: VUS,
  duration: DURATION,
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<3000"],
  },
};

export default function () {
  const healthRes = http.get(`${BASE_URL}/health`);
  check(healthRes, {
    "health status 200": (r) => r.status === 200,
    "gateway ok": (r) => r.body && r.body.includes('"status":"ok"'),
  });

  const siteRes = http.get(`${BASE_URL}/`);
  check(siteRes, {
    "site status 200": (r) => r.status === 200,
  });

  const adminRes = http.get(`${BASE_URL}/admin/`);
  check(adminRes, {
    "admin status 200": (r) => r.status === 200,
  });

  const apkHead = http.head(`${BASE_URL}/app-debug.apk`);
  check(apkHead, {
    "apk head 200": (r) => r.status === 200,
  });

  sleep(0.2);
}

function metricValue(data, name, key) {
  var metric = data && data.metrics ? data.metrics[name] : null;
  var values = metric && metric.values ? metric.values : null;
  return values && values[key] !== undefined ? values[key] : 0;
}

export function handleSummary(data) {
  const reqs = metricValue(data, "http_reqs", "count");
  const rps = Number(metricValue(data, "http_reqs", "rate")).toFixed(2);
  const failRate = (Number(metricValue(data, "http_req_failed", "rate")) * 100).toFixed(2);
  const avg = Number(metricValue(data, "http_req_duration", "avg")).toFixed(2);
  const p50 = Number(metricValue(data, "http_req_duration", "med")).toFixed(2);
  const p95 = Number(metricValue(data, "http_req_duration", "p(95)")).toFixed(2);
  const p99 = Number(metricValue(data, "http_req_duration", "p(99)")).toFixed(2);

  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>MINDORA k6 Load Test Report</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; background: #0f172a; color: #f8fafc; }
    table { border-collapse: collapse; width: 100%; max-width: 720px; margin-top: 1rem; }
    th, td { border: 1px solid #334155; padding: 0.75rem; text-align: left; }
    th { background: #1e293b; }
  </style>
</head>
<body>
  <h1>MINDORA — Rapport de charge k6 (${VUS} VUs / ${DURATION})</h1>
  <p>Cible : ${BASE_URL}</p>
  <table>
    <tr><th>Métrique</th><th>Valeur</th></tr>
    <tr><td>Requêtes totales</td><td>${reqs}</td></tr>
    <tr><td>Débit (RPS)</td><td>${rps} req/s</td></tr>
    <tr><td>Taux d'erreur</td><td>${failRate}%</td></tr>
    <tr><td>Latence moyenne</td><td>${avg} ms</td></tr>
    <tr><td>Latence P50</td><td>${p50} ms</td></tr>
    <tr><td>Latence P95 (objectif &lt; 3000 ms)</td><td>${p95} ms</td></tr>
    <tr><td>Latence P99</td><td>${p99} ms</td></tr>
  </table>
</body>
</html>`;

  return {
    "tests/load/k6-report.html": html,
    stdout: JSON.stringify(
      {
        vus: VUS,
        duration: DURATION,
        requests: reqs,
        rps: Number(rps),
        error_rate_pct: Number(failRate),
        avg_ms: Number(avg),
        p50_ms: Number(p50),
        p95_ms: Number(p95),
        p99_ms: Number(p99),
      },
      null,
      2
    ) + "\n",
  };
}
