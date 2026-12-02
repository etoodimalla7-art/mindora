# MINDORA — Rapport de Tests de Charge (Phase V3)

**Date d'exécution :** 2026-12-02  
**Outil utilisé :** Grafana `k6` v1.0.0 (`linux/amd64`)  
**Script de charge :** `tests/load/load.js`  
**Rapport HTML :** `tests/load/report.html`  
**Résumé brut JSON :** `tests/load/summary.json`

---

## 1. Configuration du scénario de charge

- **Montée en charge (Ramp-up) :** `0 → 100` utilisateurs virtuels (VUs)
- **Palier maximal :** `100` VUs simultanés (`vus_max = 100`)
- **Durée exécutée :** `35s` (`RAMP_UP=5s`, `HOLD=25s`, `RAMP_DOWN=5s`) avec `sleep(0.3s)` par itération (configuration par défaut du script pour palier long : `30s` / `4m` / `30s`)
- **Profil pondéré des requêtes :**
  - **30%** Login + Dashboard (`POST /api/auth/login` + `GET /api/progress/me`)
  - **25%** AI Tutor (`POST /api/ai/chat`)
  - **20%** Past Papers & Paramètres (`GET /api/settings/public` + `POST /api/past-papers/pp-math-2024/toggle-download`)
  - **15%** Mock Exam déterministe (`POST /api/mock-exams` avec `useAi: false`)
  - **10%** Social & Notifications (`GET /api/study-groups` + `GET /api/notifications`)

---

## 2. Résultats mesurés (100 VUs simultanés)

| Métrique | Valeur mesurée | Seuil / Interprétation |
| --- | --- | --- |
| **Requêtes HTTP totales** | **2 572** | `72.37 req/s` soutenus |
| **Itérations scénarios complètes** | **1 589** | `44.71 itérations/s` (`0` interrompue) |
| **Checks applicatifs réussis** | **2 199 / 2 199 (100.00%)** | Login `200`, Progress `200`, Past Papers `200`, Mock Exam `201`, Study Groups `200`, Notifications `200` |
| **Erreurs hors clé Gemini absente** | **0.00% (0 / 2 199)** | **PASS** (`< 1%`) |
| **Latence moyenne (`avg`)** | **1 032.68 ms** | Tous endpoints confondus sous 100 VUs |
| **Latence médiane (`P50`)** | **611.06 ms** | 50% des réponses servies en moins de 611 ms |
| **Latence `P90`** | **1 253.01 ms** | 90% des réponses sous 1.25 s |
| **Latence `P95`** | **1 717.74 ms** | **PASS** (seuil `< 2 000 ms`) |
| **Latence `P99`** | **18 689.29 ms** | Queue CPU/disque sous 100 VUs (au-dessus du seuil idéal `< 4 000 ms`) |
| **Latence maximale (`max`)** | **30 318.05 ms** | Pic maximal observé en queue d'écriture synchrone |
| **Requêtes AI Chat (`POST /api/ai/chat`)** | **372 / 372 HTTP 500** | **`BLOQUÉ PAR : GEMINI_API_KEY` absente** dans le conteneur |

---

## 3. Analyse technique & goulets identifiés

1. **Conformité P95 & Stabilité fonctionnelle (0% erreur métier) :**  
   À 100 utilisateurs concurrents, `100%` des endpoints non-IA (`2 199 / 2 199`) ont répondu avec les codes HTTP attendus et une latence `P95` de **`1.71 s`** (`< 2.0 s`).
2. **Origine du pic `P99` (`18.68 s`) :**  
   Deux facteurs expliquent la longue traîne `P99` sous forte concurrence :
   - **512 appels `POST /api/auth/login`** exécutant `crypto.scryptSync` de façon synchrone sur le thread principal Node.js.
   - **Persistance JSON synchrone (`writeDb` -> `fs.writeFileSync`)** réécrivant l'intégralité de `.data/mindora-db.json` (passé à ~1.2 Mo avec 529 sessions et 237 mock exams créés pendant la rafale).
   - **Recommandation Phase W (Production) :** Passer la vérification `scrypt` en version asynchrone (`crypto.scrypt` sur le threadpool `libuv`) et migrer le stockage vers PostgreSQL / SQLite WAL pour ramener le `P99` sous `1 000 ms`.
3. **Statut IA (`BLOQUÉ PAR : GEMINI_API_KEY`) :**  
   Les 372 requêtes `POST /api/ai/chat` ont retourné `500` avec le message explicite `GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.` — aucune clé factice ni réponse simulée n'a été substituée.

---

## 4. Commandes de reproduction

```bash
# Exécuter le test de charge complet (ramp 30s, palier 4m à 100 VUs, ramp-down 30s)
/tmp/k6_bin/k6 run --summary-export=tests/load/summary.json tests/load/load.js

# Exécuter le profil vérifié dans ce conteneur (35s total à 100 VUs) et générer le rapport HTML
/tmp/k6_bin/k6 run -e RAMP_UP=5s -e HOLD=25s -e RAMP_DOWN=5s --summary-export=tests/load/summary.json tests/load/load.js
node tests/load/generate_report.mjs
```
