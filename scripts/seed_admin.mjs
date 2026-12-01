import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "mindora-db.json");

const email = (process.env.MINDORA_ADMIN_EMAIL || "admin@mindora.dev").trim().toLowerCase();
const password = process.env.MINDORA_ADMIN_PASSWORD || "MindoraAdmin2026!";
const name = process.env.MINDORA_ADMIN_NAME || "MINDORA Academic Admin";

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

fs.mkdirSync(DATA_DIR, { recursive: true });
let db = {
  users: {},
  sessions: {},
  otpChallenges: {},
  customSubjects: [],
  studyPlans: [],
  decks: [],
  mockExams: [],
  documents: [],
  conversations: [],
  sharedChats: {},
  studyGroups: [],
  directConversations: [],
  directMessages: [],
  userAchievements: {},
  battles: [],
  notifications: [],
  notificationPrefs: {},
  supportTickets: [],
  downloadedPaperIds: {},
};

if (fs.existsSync(DB_FILE)) {
  db = { ...db, ...JSON.parse(fs.readFileSync(DB_FILE, "utf8")) };
}

const existing = Object.values(db.users).find((u) => u.email === email);
if (existing) {
  existing.role = "admin";
  existing.emailVerified = true;
  existing.onboardingCompleted = true;
  if (process.env.MINDORA_ADMIN_PASSWORD) {
    existing.passwordHash = hashPassword(password);
  }
  console.log(`Promoted existing account ${email} (${existing.id}) to role=admin.`);
} else {
  const id = `usr-${crypto.randomUUID().slice(0, 12)}`;
  db.users[id] = {
    id,
    name,
    email,
    phone: "",
    bio: "Official MINDORA community & academic curator.",
    dateOfBirth: "",
    city: "Yaoundé",
    role: "admin",
    friendIds: [],
    emailVerified: true,
    country: "Cameroon",
    educationSystem: "Anglophone",
    level: "Upper Sixth",
    specialty: "Sciences",
    subjects: ["Mathematics", "Physics"],
    studyGoal: "exam_pass",
    targetExamDate: "",
    aiStyle: "Concise",
    language: "EN",
    theme: "SYSTEM",
    preferences: { dailyHours: 2, preferredSlot: "Evening", remindersEnabled: true },
    onboardingCompleted: true,
    credits: 250,
    subscriptionTier: "Starter",
    streakDays: 0,
    totalMinutesStudied: 0,
    xp: 0,
    battlesWon: 0,
    passwordHash: hashPassword(password),
    activityDates: [],
    createdAt: new Date().toISOString(),
  };
  console.log(`Created admin account ${email} (${id}).`);
}

fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
