import {
  createNewUserRecord,
  getDb,
  hashPassword,
  hydrateDbFromPostgres,
  saveDb,
} from "../server/db";
import { closePgPool, flushPendingPgSave } from "../server/pgStore";
import { buildOtpAuthUri, generateBase32Secret } from "../server/totp";
import { AppLanguage, AppTheme } from "../src/types/mindora";

const ADMIN_EMAIL = (process.env.MINDORA_ADMIN_EMAIL || "admin@mindora.dev")
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.MINDORA_ADMIN_PASSWORD || "MindoraAdmin2024!";
const DEMO_EMAIL = (process.env.MINDORA_DEMO_EMAIL || "demo@mindora.dev")
  .trim()
  .toLowerCase();
const DEMO_PASSWORD = process.env.MINDORA_DEMO_PASSWORD || "DemoPass123!";

function upsertSeedUsers() {
  const db = getDb();

  // 1. Seed / Update Super Admin account
  let adminUser = Object.values(db.users).find((u) => u.email === ADMIN_EMAIL);
  if (!adminUser) {
    adminUser = createNewUserRecord({
      name: "Admin MINDORA",
      email: ADMIN_EMAIL,
      phone: "+237655001122",
      password: ADMIN_PASSWORD,
    });
    db.users[adminUser.id] = adminUser;
  } else {
    adminUser.passwordHash = hashPassword(ADMIN_PASSWORD);
  }

  adminUser.name = adminUser.name || "Admin MINDORA";
  adminUser.role = "super_admin";
  adminUser.emailVerified = true;
  adminUser.onboardingCompleted = true;
  adminUser.country = "Cameroon";
  adminUser.educationSystem = "Francophone";
  adminUser.level = "Terminale";
  adminUser.specialty = "Série C";
  adminUser.subjects = ["Mathematics", "Physics"];
  adminUser.language = AppLanguage.FR;
  adminUser.theme = AppTheme.SYSTEM;
  adminUser.credits = Math.max(adminUser.credits || 0, 500);
  adminUser.subscriptionTier = "Scholar Pro";
  adminUser.bio =
    adminUser.bio || "Super Administrateur MINDORA — Modération académique & support.";
  adminUser.city = adminUser.city || "Yaoundé";
  if (!adminUser.totpSecret) {
    adminUser.totpSecret = generateBase32Secret();
  }
  if (typeof adminUser.totpEnabled !== "boolean") {
    adminUser.totpEnabled = false;
  }

  // 2. Seed / Update Demo Student account
  let demoUser = Object.values(db.users).find((u) => u.email === DEMO_EMAIL);
  if (!demoUser) {
    demoUser = createNewUserRecord({
      name: "Étudiant Démo MINDORA",
      email: DEMO_EMAIL,
      phone: "+237677002233",
      password: DEMO_PASSWORD,
    });
    db.users[demoUser.id] = demoUser;
  } else {
    demoUser.passwordHash = hashPassword(DEMO_PASSWORD);
  }

  demoUser.role = "student";
  demoUser.emailVerified = true;
  demoUser.onboardingCompleted = true;
  demoUser.country = "Cameroon";
  demoUser.educationSystem = "Francophone";
  demoUser.level = "Terminale";
  demoUser.specialty = "Série C";
  demoUser.subjects = ["Mathematics", "Physics", "Chemistry"];
  demoUser.language = AppLanguage.FR;
  demoUser.credits = Math.max(demoUser.credits || 0, 30);
  demoUser.city = demoUser.city || "Douala";
  demoUser.bio =
    demoUser.bio || "Élève de Terminale C préparant le Baccalauréat sur MINDORA.";

  saveDb();

  const otpauthUri = buildOtpAuthUri({
    secret: adminUser.totpSecret,
    email: adminUser.email,
    issuer: "MINDORA",
  });

  console.log("════════════════════════════════════════════════════");
  console.log("  MINDORA — Seed Admin & Demo Accounts");
  console.log("════════════════════════════════════════════════════");
  console.log(`Admin account : ${adminUser.email}`);
  console.log(`Admin role    : ${adminUser.role} (id: ${adminUser.id})`);
  console.log(`Admin pass    : ${ADMIN_PASSWORD}`);
  console.log(`2FA enforced  : ${adminUser.totpEnabled ? "ENABLED" : "READY (enable in /admin/)"}`);
  console.log(`2FA secret    : ${adminUser.totpSecret}`);
  console.log(`2FA otpauth   : ${otpauthUri}`);
  console.log("----------------------------------------------------");
  console.log(`Demo student  : ${demoUser.email} (id: ${demoUser.id})`);
  console.log(`Demo pass     : ${DEMO_PASSWORD}`);
  console.log("════════════════════════════════════════════════════");
}

async function main() {
  await hydrateDbFromPostgres();
  upsertSeedUsers();
  await flushPendingPgSave();
  await closePgPool();
}

main().catch(async (err) => {
  console.error("Failed to seed admin/demo accounts:", err);
  await closePgPool();
  process.exit(1);
});
