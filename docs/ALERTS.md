# MINDORA — Seuils d'Alertes & Escalade Production

> **Note environnement** : `BLOQUÉ PAR : Canaux externes (Discord/Slack webhooks, compte UptimeRobot, projet Sentry Cloud) non configurés dans le sandbox.` Les seuils et procédures ci-dessous sont prêts pour activation immédiate dès déploiement avec `.env` complet.

---

## 1. Matrice des seuils d'alerte

| Métrique / Signal | Source | Seuil Warning (P2) | Seuil Critique (P1) | Action automatique / Astreinte |
| --- | --- | --- | --- | --- |
| **Disponibilité API (`/api/v1/health/ready`)** | UptimeRobot (5 min) | 1 échec de sonde | 2 échecs consécutifs (HTTP != 200) | Alerte immédiate Email + SMS + Discord + Escalade 15 min |
| **Disponibilité Web & Admin** | UptimeRobot (5 min) | Latence > 2.5s | HTTP 5xx ou Timeout | Vérifier reverse-proxy / serveur Node.js |
| **Taux d'erreurs Backend / Frontend** | Sentry (`@sentry/node`, `@sentry/react`) | `> 5 erreurs / min` | `> 10 erreurs / min` | Alerte Sentry Issue Spike + inspection stacktrace |
| **Latence API P95** | Proxy / APM / Logs HTTP | `P95 > 1.5s` sur 5 min | `P95 > 3.0s` sur 5 min | Profiler `/api/ai/chat`, `/api/workspace`, requêtes DB |
| **CPU Serveur** | Infra / Docker / Host | `CPU > 70%` (10 min) | `CPU > 80%` (5 min) | Vérifier boucles, trafic inhabituel, scaler instance |
| **Mémoire RAM** | Infra / Node `process.memoryUsage()` | `RAM > 75%` | `RAM > 80%` | Inspecter heap Node, redémarrer worker avec graceful shutdown |
| **Stockage Disque (`data/` & `uploads/`)** | Host monitoring | `Disque > 75%` | `Disque > 85%` | Purger anciens médias orphelins / archiver backups |

---

## 2. Canaux de notification

1. **Discord (`#mindora-ops-alerts`)** — Réception temps réel de toutes les alertes Warning & Critical via Incoming Webhook UptimeRobot et intégration Sentry.
2. **Slack (`#alerts-prod`)** — Canal secondaire synchronisé avec Sentry Issue Alerts et CI GitHub Actions (`.github/workflows/android-release.yml`).
3. **Email (`ops@mindora.dev`)** — Récapitulatif + alertes P1/P2 pour traçabilité.
4. **SMS / Appel (Astreinte P1 uniquement)** — Déclenché uniquement si `API Ready Down` ou `Errors > 10/min` pendant plus de 5 minutes.

---

## 3. Matrice d'escalade

| Temps écoulé sans acquittement | Destinataire | Canal |
| --- | --- | --- |
| `T + 0 min` | Ingénieur d'astreinte (Niveau 1) | Discord + Email + SMS (si P1) |
| `T + 15 min` | Tech Lead / Responsable Infra (Niveau 2) | SMS + Appel + Slack mention `@channel` |
| `T + 30 min` | Direction Produit / Fondateur (Niveau 3) | Appel téléphonique + Email urgence + activation message `/status` |

---

## 4. Comment tester les alertes sans impacter les utilisateurs

### Test 1 — Vérifier le Healthcheck Readiness
```bash
curl -fsS http://127.0.0.1:3000/api/v1/health/ready
# Résultat attendu : {"status":"ready","service":"mindora-api",...}
```

### Test 2 — Tester la capture d'erreur Sentry (avec ou sans DSN)
Exécuter en environnement de staging ou local :
```bash
npx tsx -e 'import { initSentry, captureException } from "./server/sentry"; initSentry(); captureException(new Error("Synthetic Sentry Alert Test"), { tags: { test: "alert_drill" } });'
```
- **Avec `SENTRY_DSN` configuré** : l'événement apparaît sous 5 secondes dans Sentry Issues (`tag: test=alert_drill`). Répéter >10 fois en <1 min en staging pour valider le déclenchement de la règle `>10 errors/min`.
- **Sans `SENTRY_DSN`** : la console affiche `[Sentry mock] Captured exception: Synthetic Sentry Alert Test`.

### Test 3 — Tester les alertes UptimeRobot
1. Dans UptimeRobot → *Alert Contacts* → cliquer sur **Send Test Notification** pour valider Discord, Slack et Email.
2. Sur un moniteur de staging, changer temporairement le Keyword attendu pour une valeur inexistante pendant 5 minutes et vérifier que l'alerte `DOWN` puis `UP` remonte bien dans le canal `#mindora-ops-alerts`.
