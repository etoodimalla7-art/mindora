# MINDORA — Tests E2E Qualité (Phase V2)

Date d'exécution : `2026-12-02`  
Environnement cible : `http://localhost:3000` (API Express + WebSocket `ws` + persistance JSON `.data/mindora-db.json`)  
Script automatisé : `scripts/run_e2e_v2.mjs` (`node scripts/run_e2e_v2.mjs`)

---

## Synthèse des 6 scénarios E2E

| Scénario | Couverture fonctionnelle | Statut | Remarque |
|---|---|---|---|
| **1. Nouvel utilisateur complet** | Register -> OTP mail -> Onboarding -> Progress -> AI Chat -> Mock Exam -> Logout | **PASS** *(AI Chat bloqué par variable externe)* | `GEMINI_API_KEY` absente : `/api/ai/chat` retourne `500`; Mock Exam (`useAi: false`) + scoring 100% passent |
| **2. Social (Groupes + DM + WebSocket)** | Création groupe -> Join via inviteCode -> Message groupe + WS -> DM + WS | **PASS** | Événements WebSocket `message:created` et `dm:created` reçus en temps réel |
| **3. Contribute + Modération** | Upload PDF multipart -> Queue Admin -> Approve (`+5` crédits) -> Balance | **PASS** | Crédits utilisateur `0 -> 5`, statut `PENDING -> APPROVED` |
| **4. Battle + Achievements** | Création Battle -> Accept -> WS `battle:updated` -> Submit answers -> Achievements | **PASS** | Vainqueur déclaré (`100-0`), succès `ach-battle-complete` & `ach-battle-victor` débloqués |
| **5. Profil + Follow** | Update nom/bio/ville -> Upload avatar PNG -> Follow -> Following & Followers | **PASS** | Upload PNG stocké dans `.data/uploads/`, `followersCount=1` |
| **6. Support + Review** | Contact public -> Inbox Admin -> Submit review 5★ -> Approve Admin -> Site public | **PASS** | Avis publié après modération sur `GET /api/reviews/public` |

---

## Détail des scénarios, commandes `curl` & preuves observées

### Scénario 1 — Nouvel utilisateur complet

1. **Inscription (`POST /api/auth/register`)**
   ```bash
   curl -s -X POST http://localhost:3000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Amina Nguema","email":"e2e.u1@mindora.test","phone":"+237670112233","password":"MindoraE2E#2026","language":"FR"}'
   ```
   - **Réponse observée** : `201 Created` (`{"status":"verification_sent","email":"e2e.u1....@mindora.test","cooldownSeconds":60,"message":"Verification code dispatched to your email."}`)
   - **Assertions** : Aucun code OTP à 6 chiffres dans la réponse JSON ; OTP journalisé uniquement côté serveur dans `.data/dev-mail.log`.

2. **Vérification OTP (`POST /api/auth/verify-otp`)**
   ```bash
   curl -s -c cookies.txt -X POST http://localhost:3000/api/auth/verify-otp \
     -H "Content-Type: application/json" \
     -d '{"email":"e2e.u1@mindora.test","code":"<OTP_DEV_MAIL_LOG>"}'
   ```
   - **Réponse observée** : `200 OK` (`verified: true`, cookie `HttpOnly` `mindora_sid` positionné).

3. **Onboarding (`PATCH /api/users/me`) & Progression initiale (`GET /api/progress/me`)**
   ```bash
   curl -s -b cookies.txt -X PATCH http://localhost:3000/api/users/me \
     -H "Content-Type: application/json" \
     -d '{"country":"Cameroon","educationSystem":"Francophone","level":"Terminale C","specialty":"Sciences","subjects":["Mathématiques","Physique-Chimie"],"targetExamDate":"<J+3>","onboardingCompleted":true}'

   curl -s -b cookies.txt http://localhost:3000/api/progress/me
   ```
   - **Réponse observée** : `200 OK` (`streakDays=0`, `readinessPercent=0` — zéro métrique fictive).

4. **Tuteur IA (`POST /api/ai/chat`)**
   - **Réponse observée** : `500 Internal Server Error` (`{"error":"GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets."}`).
   - **Diagnostic honnête (R5)** : `BLOQUÉ PAR : GEMINI_API_KEY absente de l'environnement serveur`.

5. **Mock Exam + Soumission (`POST /api/mock-exams`, `PATCH /answers`, `POST /submit`) & Logout (`POST /api/auth/logout`)**
   - **Réponse observée** : `POST /api/mock-exams` (`useAi: false`) -> `201 Created` (`exam-06db5112`), `PATCH /answers` -> `200 OK`, `POST /submit` -> `200 OK` (`scorePercent: 100`), `POST /api/auth/logout` -> `200 OK`.

---

### Scénario 2 — Social (Groupes + DM + WebSocket)

1. User A crée un groupe (`POST /api/study-groups`) -> **`201 Created`** (`grp-7addf852`, `inviteCode=MIND-4F7DF1`).
2. User B rejoint par code (`POST /api/study-groups/join-by-code`) -> **`200 OK`**.
3. User B se connecte au WebSocket `/api/study-groups/grp-7addf852/ws?token=<TOKEN_B>`.
4. User A envoie un message (`POST /api/study-groups/grp-7addf852/messages`) -> **`201 Created`** ; User B reçoit immédiatement la trame WS `{"event":"message:created", ...}`.
5. User B ouvre un DM (`POST /api/dm/conversations`) -> **`201 Created`**, User A se connecte à `/api/dm/<CONV_ID>/ws`, User B envoie un DM -> **`201 Created`**, User A reçoit la trame WS `{"event":"dm:created", ...}`.

---

### Scénario 3 — Contribute + Modération

1. User A soumet un PDF valide (6 pages, signature `%PDF-1.4`) via multipart `POST /api/contribute/upload` -> **`201 Created`** (`doc-4577f57f`, `status="pending"`, `credits_potential=5`).
2. Admin (`admin@mindora.dev`) se connecte (`POST /api/auth/login`) -> **`200 OK`**, liste la file (`GET /api/admin/contributions?status=PENDING`) -> **`200 OK`**.
3. Admin approuve (`PATCH /api/admin/contributions/doc-4577f57f/approve`) -> **`200 OK`** (`credits_awarded=5`).
4. User A vérifie `GET /api/credits/balance` (`0 -> 5`) et `GET /api/contribute/my-contributions` (`status="APPROVED"`).

---

### Scénario 4 — Battle + Achievements

1. User A défie User B (`POST /api/battles`, `subject="Biology"`) -> **`201 Created`** (`btl-8e6328a2`).
2. User B accepte (`POST /api/battles/btl-8e6328a2/accept`) -> **`200 OK`** (`status="active"`).
3. User A & User B se connectent en WebSocket sur `/api/battles/btl-8e6328a2/ws`.
4. Soumission des réponses (`POST /api/battles/btl-8e6328a2/submit-answer`) -> **`200 OK`**, vainqueur déclaré (`score=100-0`), événement WS `battle:updated` diffusé.
5. `GET /api/users/me/achievements` du vainqueur -> **`200 OK`**, succès débloqués incluant `ach-battle-complete` et `ach-battle-victor`.

---

### Scénario 5 — Profil + Follow

1. User A met à jour `name`, `bio`, `city` (`PATCH /api/users/me`) -> **`200 OK`**.
2. User A uploade un avatar PNG valide (`POST /api/users/me/avatar`) -> **`200 OK`** (`/api/uploads/bdf64c70-a652-4d46-a6c5-925e06b51645.png`).
3. User B suit User A (`POST /api/users/<ID_A>/follow`) -> **`201 Created`** (`followersCount=1`).
4. `GET /api/users/<ID_B>/following` -> **`200 OK`** (`total=1`, contient User A) ; `GET /api/users/<ID_A>/followers` -> **`200 OK`** (`total=1`, contient User B).

---

### Scénario 6 — Support + Review

1. User A envoie un message via `POST /api/contact` -> **`201 Created`** (`id=msg-af6d0df9`).
2. Admin consulte `GET /api/admin/contact-messages` -> **`200 OK`** (message présent).
3. User A poste un avis 5★ (`POST /api/reviews`) -> **`201 Created`** (`rev-d0321563`, `status="pending"`).
4. Admin approuve l'avis (`PATCH /api/admin/reviews/rev-d0321563/status` avec `{"status":"approved"}`) -> **`200 OK`**.
5. Site public (`GET /api/reviews/public`) -> **`200 OK`**, l'avis approuvé `rev-d0321563` est visible publiquement.
