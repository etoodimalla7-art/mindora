/**
 * Idempotent seed script for E2E & OWASP automated suites:
 * - scripts/run_e2e_v2.mjs
 * - scripts/run_security_v4.mjs
 *
 * Ensures admin@mindora.dev and demo@mindora.dev exist, are verified,
 * have unlocked login state, and are saved to .data/mindora-db.json.
 * Usage: npx tsx scripts/seed_e2e.ts
 * Note: Restart the dev server after seeding if it is already running in memory.
 */
import { createNewUserRecord, getDb, hashPassword, saveDb } from "../server/db";
import { generateBase32Secret } from "../server/totp";
import { AppLanguage, AppTheme } from "../src/types/mindora";

const ADMIN_EMAIL = (process.env.MINDORA_ADMIN_EMAIL || "admin@mindora.dev")
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.MINDORA_ADMIN_PASSWORD || "MindoraAdmin2024!";
const DEMO_EMAIL = (process.env.MINDORA_DEMO_EMAIL || "demo@mindora.dev")
  .trim()
  .toLowerCase();
const DEMO_PASSWORD = process.env.MINDORA_DEMO_PASSWORD || "DemoPass123!";

function runSeedE2E() {
  const db = getDb();

  let admin = Object.values(db.users).find((u) => u.email === ADMIN_EMAIL);
  if (!admin) {
    admin = createNewUserRecord({
      name: "Admin MINDORA",
      email: ADMIN_EMAIL,
      phone: "+237655001122",
      password: ADMIN_PASSWORD,
    });
    db.users[admin.id] = admin;
  } else {
    admin.passwordHash = hashPassword(ADMIN_PASSWORD);
  }
  admin.role = "super_admin";
  admin.emailVerified = true;
  admin.onboardingCompleted = true;
  admin.suspended = false;
  admin.failedLoginAttempts = 0;
  admin.lockedUntil = undefined;
  admin.country = "Cameroon";
  admin.educationSystem = "Francophone";
  admin.level = "Terminale";
  admin.specialty = "Série C";
  admin.subjects = ["Mathematics", "Physics"];
  admin.language = AppLanguage.FR;
  admin.theme = AppTheme.SYSTEM;
  admin.credits = Math.max(admin.credits || 0, 500);
  admin.subscriptionTier = "Scholar Pro";
  admin.totpEnabled = false;
  if (!admin.totpSecret) admin.totpSecret = generateBase32Secret();

  let demo = Object.values(db.users).find((u) => u.email === DEMO_EMAIL);
  if (!demo) {
    demo = createNewUserRecord({
      name: "Étudiant Démo MINDORA",
      email: DEMO_EMAIL,
      phone: "+237677002233",
      password: DEMO_PASSWORD,
    });
    db.users[demo.id] = demo;
  } else {
    demo.passwordHash = hashPassword(DEMO_PASSWORD);
  }
  demo.role = "student";
  demo.emailVerified = true;
  demo.onboardingCompleted = true;
  demo.suspended = false;
  demo.failedLoginAttempts = 0;
  demo.lockedUntil = undefined;
  demo.totpEnabled = false;
  demo.country = "Cameroon";
  demo.educationSystem = "Francophone";
  demo.level = "Terminale";
  demo.specialty = "Série C";
  demo.subjects = ["Mathematics", "Physics", "Chemistry"];
  demo.language = AppLanguage.FR;
  demo.credits = Math.max(demo.credits || 0, 30);

  saveDb();
  console.log(`Seeded E2E accounts: ${admin.email} (super_admin), ${demo.email} (student)`);
}

runSeedE2E();
