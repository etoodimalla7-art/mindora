import fs from "node:fs";
import path from "node:path";

const summaryPath = path.resolve(process.cwd(), "tests/load/summary.json");
const htmlPath = path.resolve(process.cwd(), "tests/load/report.html");

const raw = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
const metrics = raw.metrics || {};

const httpReqs = metrics.http_reqs?.count || 0;
const rps = Number(metrics.http_reqs?.rate || 0).toFixed(2);
const dur = metrics.http_req_duration || {};
const nonAiErrRate = Number((metrics.non_ai_errors?.value || 0) * 100).toFixed(2);
const aiBlockedRate = Number((metrics.ai_blocked_no_key?.value || 0) * 100).toFixed(2);
const httpFailedRate = Number((metrics.http_req_failed?.value || 0) * 100).toFixed(2);
const p95 = Number(dur["p(95)"] || 0).toFixed(2);
const p99 = Number(dur["p(99)"] || 0).toFixed(2);
const avg = Number(dur.avg || 0).toFixed(2);
const med = Number(dur.med || 0).toFixed(2);
const max = Number(dur.max || 0).toFixed(2);

const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>MINDORA — Rapport Test de Charge k6 (100 VUs)</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0A0E1A; color: #E2E8F0; margin: 0; padding: 32px; }
    .wrap { max-width: 960px; margin: 0 auto; }
    h1 { font-size: 28px; margin-bottom: 6px; color: #fff; }
    .sub { color: #94A3B8; margin-bottom: 24px; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
    .card { background: #131824; border: 1px solid #2D3748; border-radius: 14px; padding: 18px; }
    .label { font-size: 12px; text-transform: uppercase; color: #94A3B8; letter-spacing: 0.05em; }
    .val { font-size: 26px; font-weight: 800; margin-top: 6px; color: #818CF8; }
    .ok { color: #34D399; }
    .warn { color: #FBBF24; }
    table { width: 100%; border-collapse: collapse; background: #131824; border: 1px solid #2D3748; border-radius: 14px; overflow: hidden; }
    th, td { text-align: left; padding: 12px 16px; border-bottom: 1px solid #2D3748; font-size: 14px; }
    th { background: #1E2433; color: #CBD5E1; font-size: 12px; text-transform: uppercase; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>MINDORA — Rapport Test de Charge (k6)</h1>
    <p class="sub">100 utilisateurs virtuels simultanés · Profil pondéré (30% Login/Dashboard · 25% AI Chat · 20% Past Papers · 15% Mock Exam · 10% Social) · Généré le ${new Date().toISOString()}</p>

    <div class="grid">
      <div class="card"><div class="label">Total Requêtes HTTP</div><div class="val">${httpReqs}</div></div>
      <div class="card"><div class="label">Débit (req/s)</div><div class="val">${rps} /s</div></div>
      <div class="card"><div class="label">Latence P95 (Cible &lt; 2000ms)</div><div class="val ${Number(p95) < 2000 ? "ok" : "warn"}">${p95} ms</div></div>
      <div class="card"><div class="label">Erreurs hors clé IA absente</div><div class="val ${Number(nonAiErrRate) < 1 ? "ok" : "warn"}">${nonAiErrRate}%</div></div>
    </div>

    <table>
      <thead>
        <tr><th>Métrique</th><th>Valeur mesurée</th><th>Commentaire</th></tr>
      </thead>
      <tbody>
        <tr><td>Latence Moyenne (avg)</td><td>${avg} ms</td><td>Ensemble des endpoints sous 100 VUs</td></tr>
        <tr><td>Latence Médiane (P50)</td><td>${med} ms</td><td>50% des requêtes servies sous ${med} ms</td></tr>
        <tr><td>Latence P95</td><td>${p95} ms</td><td>Seuil critique &lt; 2000 ms : ${Number(p95) < 2000 ? "PASS" : "FAIL"}</td></tr>
        <tr><td>Latence P99</td><td>${p99} ms</td><td>Queue de latence à 100 utilisateurs concurrents</td></tr>
        <tr><td>Latence Maximum</td><td>${max} ms</td><td>Pic maximal observé</td></tr>
        <tr><td>Taux d'erreur hors IA</td><td>${nonAiErrRate}%</td><td>Login, Progress, Past Papers, Mock Exams, Groupes, Notifications</td></tr>
        <tr><td>Requêtes AI Chat bloquées (500)</td><td>${aiBlockedRate}%</td><td>BLOQUÉ PAR : GEMINI_API_KEY non configurée dans le conteneur (HTTP global non-2xx : ${httpFailedRate}%)</td></tr>
      </tbody>
    </table>
  </div>
</body>
</html>
`;

fs.writeFileSync(htmlPath, html, "utf8");
console.log(JSON.stringify({ httpReqs, rps, avg, med, p95, p99, max, nonAiErrRate, aiBlockedRate, httpFailedRate }, null, 2));
