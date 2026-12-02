# MINDORA — Production Monitoring Runbook

> **Statut des intégrations externes dans ce workspace**
> - **UptimeRobot / LogRocket / PostHog Cloud / Sentry Cloud** : `BLOQUÉ PAR : Comptes externes et clés d'environnement (VITE_POSTHOG_KEY, SENTRY_DSN, VITE_SENTRY_DSN, UPTIME_ROBOT_API_KEY) non configurés dans ce sandbox.`
> - **Endpoints et SDK locaux** : Opérationnels et prêts à basculer dès renseignement des variables `.env` (fallback console structuré actif en dev/test).

---

## 1. Endpoints de santé & Readiness (Healthchecks)

Le serveur Express (`server.ts`) expose deux endpoints dédiés au monitoring :

| Endpoint | Usage | Réponse attendue (`200 OK`) |
| --- | --- | --- |
| `GET /api/v1/health/ready` | Readiness check complet (DB JSON chargée, uptime, statut Sentry) | `{ "status": "ready", "service": "mindora-api", "timestamp": "...", "uptimeSeconds": ..., "usersLoaded": ..., "sentryEnabled": ... }` |
| `GET /api/health` | Liveness check léger | `{ "status": "ok", "service": "mindora-api", "sentryEnabled": ..., "uptimeSeconds": ... }` |

---

## 2. Configuration UptimeRobot (Gratuit — Intervalle 5 min)

1. Créer un compte sur [uptimerobot.com](https://uptimerobot.com).
2. Ajouter **3 moniteurs HTTP(s) / Keyword** avec un intervalle de **5 minutes** :
   - **Monitor 1 — API Readiness**
     - **Friendly Name** : `MINDORA API Ready`
     - **Monitor Type** : `Keyword`
     - **URL** : `https://api.mindora.dev/api/v1/health/ready` (ou l'URL de production déployée)
     - **Keyword** : `"status":"ready"` (Condition : Keyword Exists)
     - **Monitoring Interval** : `5 minutes`
   - **Monitor 2 — Site Public**
     - **Friendly Name** : `MINDORA Public Web`
     - **Monitor Type** : `HTTP(s)`
     - **URL** : `https://mindora.dev`
     - **Monitoring Interval** : `5 minutes`
   - **Monitor 3 — Console Admin**
     - **Friendly Name** : `MINDORA Admin Console`
     - **Monitor Type** : `HTTP(s)`
     - **URL** : `https://admin.mindora.dev` (ou `https://mindora.dev/#/admin`)
     - **Monitoring Interval** : `5 minutes`
3. Configurer les **Alert Contacts** :
   - Email équipe technique (`ops@mindora.dev`)
   - SMS / Téléphone d'astreinte (plan Pro ou webhook Twilio/PagerDuty)
   - Webhook Discord (`#mindora-alerts`) et Slack (`#alerts-prod`)
4. Publier la page de statut publique UptimeRobot (`Status Pages` → *Add Public Status Page* → associer les 3 moniteurs → pointer `status.mindora.dev`).

---

## 3. Error Monitoring — Sentry (Backend & Frontend)

### Architecture en place
- **Backend** : `/server/sentry.ts` (`@sentry/node`) initialisé au démarrage de `server.ts` avant les routes API, capturant les exceptions `/api/ai/chat`, erreurs de boot et erreurs Express via `Sentry.setupExpressErrorHandler(app)`.
- **Frontend** : `/src/utils/sentry.ts` (`@sentry/react` avec `Sentry.browserTracingIntegration()`) initialisé dans `/src/main.tsx`, avec `<MindoraErrorBoundary>` englobant `<App />`.
- **Fallback sans DSN** : Si `SENTRY_DSN` ou `VITE_SENTRY_DSN` est vide, aucun événement n'est envoyé à un tiers ; les erreurs sont journalisées proprement en console avec le préfixe `[Sentry mock]`.

### Mise en service en production
1. Créer deux projets sur [sentry.io](https://sentry.io) :
   - `mindora-api` (Platform : **Node.js / Express**) → récupérer `SENTRY_DSN`
   - `mindora-web` (Platform : **React**) → récupérer `VITE_SENTRY_DSN`
2. Renseigner les variables dans l'environnement de production :
   ```env
   SENTRY_DSN="https://<key>@o<org>.ingest.sentry.io/<project_api>"
   VITE_SENTRY_DSN="https://<key>@o<org>.ingest.sentry.io/<project_web>"
   SENTRY_ENVIRONMENT="production"
   ```
3. Créer une règle d'alerte Sentry : **Alerts → Create Alert → Issues** :
   - Condition : *Number of errors is greater than 10 in 1 minute*
   - Action : Notification Discord / Slack + Email astreinte.

---

## 4. Product Analytics — PostHog & Console Admin `/admin/analytics`

### Architecture dual-sink
- **Client SDK** : `posthog-js` configuré dans `/src/utils/analytics.ts` (`initAnalytics`, `trackEvent`, `identifyUser`, `resetAnalytics`).
- **Persistance interne garantie** : Chaque `trackEvent` émet aussi un `POST /api/analytics/events` validé par liste blanche (`ANALYTICS_EVENT_NAMES`), stocké dans `mindora_db.json` et exploité en temps réel dans `/admin/analytics` et `/admin/analytics/events` (export CSV anonymisé inclus).
- **Activation PostHog Cloud** :
  ```env
  VITE_POSTHOG_HOST="https://app.posthog.com"
  VITE_POSTHOG_KEY="phc_..."
  ```

---

## 5. Session Replay (Optionnel — LogRocket ou PostHog Replay)

- Si PostHog Cloud est activé, le Session Replay intégré peut être activé en retirant le masquage par défaut tout en gardant les champs mots de passe/OTP strictement masqués (`maskAllInputs: true`).
- Alternative dédiée : **LogRocket** (`npm install logrocket`) initialisé uniquement en production lorsque `VITE_LOGROCKET_APP_ID` est défini, avec `LogRocket.identify(user.id)` sans PII sensible.

---

## 6. Playbook de réponse aux incidents (Incident Response)

### Niveaux de sévérité
- **P1 — Critique** : API hors ligne (`/api/v1/health/ready` != 200), fuite de données, login ou tuteur IA totalement bloqués. **SLA réponse : < 15 min**.
- **P2 — Majeur** : Latence P95 > 3s, taux d'erreur > 10/min sur un module (Mock Exam, Uploads, Push). **SLA réponse : < 1 h**.
- **P3 — Mineur** : Dégradation UI localisée ou job non critique. **SLA réponse : < 24 h**.

### Procédure en 5 étapes
1. **Détecter** : Vérifier l'alerte UptimeRobot / Sentry et exécuter `curl -fsS https://api.mindora.dev/api/v1/health/ready`.
2. **Diagnostiquer** :
   - Inspecter les issues récentes dans Sentry (`SENTRY_ENVIRONMENT=production`).
   - Inspecter le flux temps réel admin (`/admin/activity`) et les événements (`/admin/analytics/events`).
   - Vérifier CPU, RAM, espace disque et logs du processus Node (`tsx server.ts` / Docker).
3. **Mitiger** :
   - Redémarrer le service si fuite mémoire / process bloqué.
   - Si le bug provient d'une défaillance externe (Gemini / SMTP), activer le mode maintenance depuis la configuration serveur ou isoler la route concernée.
4. **Rollback** :
   - Identifier le dernier commit stable : `git log -n 5 --oneline`
   - Revenir à la version stable et redéployer l'artefact `npm run build && npm run start` (ou image container précédente).
5. **Post-mortem** : Documenter la cause racine, le délai de détection/résolution et la règle de test/alerte ajoutée dans `/docs/DECISIONS.md` sous 48h.

---

## 7. Rotation d'astreinte (On-Call)

- **Primaire (Semaines paires / impaires)** : Ingénieur Backend/Fullstack principal (alerte directe P1/P2 via SMS + Discord).
- **Secondaire (Escalade +15 min sans acquittement)** : Tech Lead / Admin MINDORA (`admin@mindora.dev`).
- **Revue hebdomadaire** : Chaque lundi à 09h00 WAT — revue des alertes Sentry, latence P95, rétention J7 et conversion funnel sur `/admin/analytics`.
