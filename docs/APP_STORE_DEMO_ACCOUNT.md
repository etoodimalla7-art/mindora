# MINDORA — Compte de Démonstration App Store Review (Apple)

> À copier-coller dans **App Store Connect → App Review Information → Sign-in required** (`Demo Account`).
> Ce compte est pré-vérifié (`emailVerified: true`, `onboardingCompleted: true`) et ne déclenche **aucun OTP / 2FA bloquant**.

---

## 1. Identifiants App Review (Compte Étudiant)

| Champ App Store Connect | Valeur |
|---|---|
| **Sign-in required** | `Yes` |
| **User Name / Email** | `demo@mindora.dev` |
| **Password** | `DemoPass123!` |
| **Rôle & Profil** | Étudiant (`Terminale · Série C`, système francophone / bilingue FR-EN, 30 crédits IA inclus) |
| **2FA / OTP bloquant** | **Désactivé** (connexion directe par e-mail + mot de passe) |

> **Vérification avant soumission** : s'assurer que le backend de production (`https://mindora-w3jv.onrender.com`) a bien exécuté `npx tsx scripts/seed_admin_demo.ts` afin que `demo@mindora.dev` existe avec un quota IA actif.

---

## 2. Notes pour l'évaluateur Apple (App Review Notes — Copier/Coller EN)

```text
Thank you for reviewing MINDORA!

DEMO ACCOUNT (Pre-verified, no OTP/2FA required):
- Email: demo@mindora.dev
- Password: DemoPass123!

KEY COMPLIANCE FLOWS TO VERIFY:
1. Third-Party AI Consent (Guideline 5.1.2(i)):
   - Open the "AI Tutor" tab and send any question (or tap a suggested prompt).
   - Before any request is transmitted, MINDORA displays a mandatory disclosure modal naming Google Gemini, listing the exact data shared (prompt, subject/level, and optional attachments), and requiring explicit "Accept & Enable AI" consent.
   - Consent can also be reviewed or revoked anytime in Profile -> Settings.

2. User-Generated Content Moderation (Guideline 1.2):
   - Open "Learn -> Study Groups" (or "Messages") and open any conversation.
   - Each message and peer profile includes one-tap "Report" and "Block User" actions. Blocking immediately hides all messages from that user and prevents DMs/challenges.
   - Blocked users can be managed/unblocked in Profile -> Settings.

3. Spaced Repetition, Past Papers & Mock Exams:
   - Open "Learn" to test Flashcards (SM-2 rating), Past Papers, Custom Quizzes, and Timed Mock Exams.
   - Switch between French and English instantly from the top bar or Settings.

4. Account Deletion (Guideline 5.1.1(v)):
   - Open Profile -> Settings -> Danger Zone -> "Delete Account" (requires password confirmation) to test full self-service account removal.

5. Privacy Policy:
   - Accessible in-app via Profile -> Settings -> Privacy Policy (route /privacy) and publicly at https://mindora.dev/privacy.

Please contact support@mindora.dev if you need any assistance during review.
```

---

## 3. Points de vigilance avant d'envoyer en Review

1. **Vérifier les crédits & quotas du compte `demo@mindora.dev`** : s'assurer qu'il dispose d'au moins `30` crédits et d'un quota mensuel non saturé pour que le Reviewer puisse tester Tuteur IA + Flashcards IA + Examen blanc sans erreur.
2. **Ne jamais fournir le compte `super_admin` (`admin@mindora.dev`) à Apple** : utiliser exclusivement `demo@mindora.dev`.
3. **Mode paiement / Guideline 3.1.1** : vérifier dans `/admin/operations` si `freeBetaMode` est activé pour le lancement App Store v1.0, ou si StoreKit 2 est activé sur iOS avant de soumettre des écrans d'achat.
4. **Données de test propres** : vérifier que les groupes officiels visibles en production ne contiennent aucun message de test interne ou faux utilisateur compromettant.
