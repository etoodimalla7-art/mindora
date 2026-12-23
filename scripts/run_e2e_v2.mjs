import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";

const BASE = "http://localhost:3000";
const WS_BASE = "ws://localhost:3000";
const MAIL_LOG = path.resolve(process.cwd(), ".data/dev-mail.log");
const PUSH_LOG = path.resolve(process.cwd(), ".data/dev-push.log");

function isoAddDays(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Extract latest 6-digit OTP sent to a given email from .data/dev-mail.log
function extractLatestOtp(email) {
  const raw = fs.readFileSync(MAIL_LOG, "utf8");
  const lines = raw.trim().split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (line.includes(`TO=${email}`)) {
      const m = /(?:est\s*:|is:)\s*(\d{6})/.exec(line);
      if (m) return m[1];
    }
  }
  throw new Error(`OTP not found in dev-mail.log for ${email}`);
}

class ClientSession {
  constructor(name) {
    this.name = name;
    this.cookie = "";
    this.token = "";
  }

  async req(urlPath, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (this.cookie) headers.Cookie = this.cookie;
    if (this.token && !headers.Authorization) headers.Authorization = `Bearer ${this.token}`;
    if (opts.json !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const resp = await fetch(`${BASE}${urlPath}`, {
      method: opts.method || "GET",
      headers,
      body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.body,
    });
    const setCookie = resp.headers.get("set-cookie");
    if (setCookie) {
      const sid = setCookie.split(";")[0];
      if (sid.startsWith("mindora_sid=")) {
        if (sid === "mindora_sid=") this.cookie = "";
        else this.cookie = sid;
      }
    }
    const text = await resp.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { status: resp.status, data, headers: resp.headers };
  }

  connectWs(wsPath) {
    return new Promise((resolve, reject) => {
      const sep = wsPath.includes("?") ? "&" : "?";
      const wsUrl = this.token
        ? `${WS_BASE}${wsPath}${sep}token=${encodeURIComponent(this.token)}`
        : `${WS_BASE}${wsPath}`;
      const ws = new WebSocket(wsUrl, {
        headers: this.cookie ? { Cookie: this.cookie } : undefined,
      });
      const events = [];
      ws.on("message", (raw) => {
        try {
          events.push(JSON.parse(String(raw)));
        } catch {
          events.push({ raw: String(raw) });
        }
      });
      ws.on("open", () => resolve({ ws, events }));
      ws.on("error", reject);
    });
  }
}

async function waitForWsEvent(events, eventName, timeoutMs = 4000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const found = events.find((e) => e.event === eventName);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error(`Timed out waiting for WS event: ${eventName}`);
}

function buildMinimalPdfBuffer(pages = 6) {
  const pageRefs = Array.from({ length: pages })
    .map((_, i) => `${i + 10} 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\n`)
    .join("");
  return Buffer.from(
    `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n2 0 obj\n<< /Type /Pages /Count ${pages} >>\nendobj\n${pageRefs}%%EOF`,
    "latin1"
  );
}

// 1x1 valid PNG binary
const VALID_PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

async function runAll() {
  const stamp = Date.now();
  const report = {
    startedAt: new Date().toISOString(),
    baseUrl: BASE,
    v1Notifications: {},
    scenarios: {},
  };

  // =========================================================================
  // SCÉNARIO 1 — Nouvel utilisateur complet
  // =========================================================================
  const s1 = { name: "Scénario 1 — Nouvel utilisateur complet", steps: [], status: "PASS" };
  const user1Email = `e2e.u1.${stamp}@mindora.test`;
  const user1Pass = "MindoraE2E#2026";
  const u1 = new ClientSession("User1");

  const reg1 = await u1.req("/api/auth/register", {
    method: "POST",
    json: {
      name: "Amina Nguema",
      email: user1Email,
      phone: "+237670112233",
      password: user1Pass,
      language: "FR",
    },
  });
  assert.equal(reg1.status, 201, `Register failed: ${JSON.stringify(reg1.data)}`);
  assert.equal(JSON.stringify(reg1.data).match(/\b\d{6}\b/), null, "OTP must NEVER be returned in register response!");
  s1.steps.push({ step: "POST /api/auth/register", status: reg1.status, detail: "201 Created, zero OTP in response" });

  const otp1 = extractLatestOtp(user1Email);
  const ver1 = await u1.req("/api/auth/verify-otp", {
    method: "POST",
    json: { email: user1Email, code: otp1 },
  });
  assert.equal(ver1.status, 200);
  assert.equal(ver1.data.verified, true);
  assert.ok(u1.cookie.includes("mindora_sid="));
  s1.steps.push({ step: "POST /api/auth/verify-otp", status: ver1.status, detail: "OTP read from dev-mail.log & verified, cookie set" });

  // Login to also get bearer token for WS usage later
  const login1 = await u1.req("/api/auth/login", {
    method: "POST",
    json: { email: user1Email, password: user1Pass },
  });
  assert.equal(login1.status, 200);
  u1.token = login1.data.token;

  const onb1 = await u1.req("/api/users/me", {
    method: "PATCH",
    json: {
      country: "Cameroon",
      educationSystem: "Francophone",
      level: "Terminale C",
      specialty: "Sciences",
      subjects: ["Mathématiques", "Physique-Chimie"],
      targetExamDate: isoAddDays(3), // J-3 triggers EXAM_COUNTDOWN in V1!
      onboardingCompleted: true,
    },
  });
  assert.equal(onb1.status, 200);
  assert.equal(onb1.data.user.onboardingCompleted, true);
  s1.steps.push({ step: "PATCH /api/users/me (Onboarding)", status: onb1.status, detail: "Terminale C, J-3 targetExamDate" });

  const prog1 = await u1.req("/api/progress/me");
  assert.equal(prog1.status, 200);
  assert.equal(prog1.data.streakDays, 0);
  assert.equal(prog1.data.readinessPercent, 0);
  s1.steps.push({
    step: "GET /api/progress/me",
    status: prog1.status,
    detail: `streakDays=${prog1.data.streakDays}, readinessPercent=${prog1.data.readinessPercent} (zero fake floor)`,
  });

  // Check AI Tutor behavior honestly (GEMINI_API_KEY may be absent in container)
  const ai1 = await u1.req("/api/ai/chat", {
    method: "POST",
    json: {
      message: "Explique le théorème de Pythagore brièvement",
      subject: "Mathématiques",
      language: "FR",
    },
  });
  s1.steps.push({
    step: "POST /api/ai/chat",
    status: ai1.status,
    detail:
      ai1.status === 200
        ? `AI response (${String(ai1.data.text || "").slice(0, 60)}...)`
        : `BLOQUÉ PAR : ${ai1.data.error}`,
  });

  // Mock exam creation (curriculum deterministic engine if GEMINI_API_KEY absent)
  const examCreate = await u1.req("/api/mock-exams", {
    method: "POST",
    json: {
      title: "Examen Blanc Terminale C",
      subject: "Mathematics",
      difficulty: "Standard",
      durationMinutes: 15,
      count: 3,
      useAi: false,
      language: "FR",
    },
  });
  assert.equal(examCreate.status, 201);
  const examId = examCreate.data.exam.id;
  for (const q of examCreate.data.exam.questions) {
    const ansRes = await u1.req(`/api/mock-exams/${examId}/answers`, {
      method: "PATCH",
      json: { questionId: q.id, answer: q.correctAnswer },
    });
    assert.equal(ansRes.status, 200);
  }
  const examSub = await u1.req(`/api/mock-exams/${examId}/submit`, {
    method: "POST",
    json: { timeSpentSeconds: 95 },
  });
  assert.equal(examSub.status, 200);
  assert.equal(examSub.data.exam.scorePercent, 100);
  s1.steps.push({
    step: "POST /api/mock-exams + submit",
    status: examSub.status,
    detail: `exam=${examId}, score=${examSub.data.exam.scorePercent}%`,
  });

  const logout1 = await u1.req("/api/auth/logout", { method: "POST" });
  assert.equal(logout1.status, 200);
  s1.steps.push({ step: "POST /api/auth/logout", status: logout1.status, detail: "Session cleared cleanly" });
  report.scenarios.scenario1 = s1;

  // =========================================================================
  // V1 — Notifications Completes & Push FCM Proof
  // =========================================================================
  const relogin1 = await u1.req("/api/auth/login", {
    method: "POST",
    json: { email: user1Email, password: user1Pass },
  });
  assert.equal(relogin1.status, 200);
  u1.token = relogin1.data.token;

  const regDevice = await u1.req("/api/notifications/register-device", {
    method: "POST",
    json: { token: `fcm-test-token-${stamp}`, platform: "android" },
  });
  assert.equal(regDevice.status, 201);

  const prefsPut = await u1.req("/api/notifications/preferences", {
    method: "PUT",
    json: {
      studyReminders: true,
      examCountdown: true,
      streakProtection: true,
      achievementAlerts: true,
      battleChallenges: true,
      groupMessages: true,
      dmMessages: true,
      weeklyReport: true,
      quietHoursEnabled: false,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
    },
  });
  assert.equal(prefsPut.status, 200);

  const dispatchRes = await u1.req("/api/notifications/dispatch-check", {
    method: "POST",
    json: { forceWeeklyReport: true, testPushTitle: "Rappel séance MINDORA" },
  });
  assert.equal(dispatchRes.status, 200);
  const notifList = await u1.req("/api/notifications");
  assert.equal(notifList.status, 200);
  assert.ok(notifList.data.notifications.length >= 2, "Expected J-3 exam countdown + weekly report notifications");
  const hasExamCountdown = notifList.data.notifications.some((n) => n.type === "EXAM_COUNTDOWN");
  const hasWeeklyReport = notifList.data.notifications.some((n) => n.type === "WEEKLY_REPORT");
  assert.ok(hasExamCountdown, "Expected EXAM_COUNTDOWN notification");
  assert.ok(hasWeeklyReport, "Expected WEEKLY_REPORT notification");

  const markReadRes = await u1.req("/api/notifications/mark-read", {
    method: "POST",
    json: { all: true },
  });
  assert.equal(markReadRes.status, 200);
  assert.equal(markReadRes.data.unreadCount, 0);

  const pushLogExists = fs.existsSync(PUSH_LOG);
  const pushLogTail = pushLogExists ? fs.readFileSync(PUSH_LOG, "utf8").trim().split("\n").slice(-3) : [];
  report.v1Notifications = {
    registerDeviceStatus: regDevice.status,
    preferencesStatus: prefsPut.status,
    notificationsCount: notifList.data.notifications.length,
    typesGenerated: Array.from(new Set(notifList.data.notifications.map((n) => n.type || n.category))),
    markReadUnreadCount: markReadRes.data.unreadCount,
    pushDeliveredVia: dispatchRes.data.pushResult?.deliveredVia,
    devPushLogLines: pushLogTail.length,
  };

  // Create & verify User 2 for multi-user Scenarios 2, 4, 5
  const user2Email = `e2e.u2.${stamp}@mindora.test`;
  const user2Pass = "MindoraU2#2026";
  const u2 = new ClientSession("User2");
  const reg2 = await u2.req("/api/auth/register", {
    method: "POST",
    json: { name: "Samuel Fotso", email: user2Email, phone: "+237699445566", password: user2Pass, language: "EN" },
  });
  assert.equal(reg2.status, 201);
  const otp2 = extractLatestOtp(user2Email);
  const ver2 = await u2.req("/api/auth/verify-otp", {
    method: "POST",
    json: { email: user2Email, code: otp2 },
  });
  assert.equal(ver2.status, 200);
  const login2 = await u2.req("/api/auth/login", {
    method: "POST",
    json: { email: user2Email, password: user2Pass },
  });
  assert.equal(login2.status, 200);
  u2.token = login2.data.token;
  const user1Id = relogin1.data.workspace.user.id;
  const user2Id = login2.data.workspace.user.id;

  // =========================================================================
  // SCÉNARIO 2 — Social (Groupes + DM + WebSocket)
  // =========================================================================
  const s2 = { name: "Scénario 2 — Social (Groupes + DM + WebSocket)", steps: [], status: "PASS" };
  const grpCreate = await u1.req("/api/study-groups", {
    method: "POST",
    json: {
      name: `Groupe Terminale ${stamp.toString().slice(-4)}`,
      subject: "Mathematics",
      level: "Terminale C",
      description: "Préparation intensive Bac C",
      visibility: "public",
    },
  });
  assert.equal(grpCreate.status, 201);
  const groupId = grpCreate.data.group.id;
  const inviteCode = grpCreate.data.group.inviteCode;
  s2.steps.push({ step: "POST /api/study-groups (User A)", status: grpCreate.status, detail: `group=${groupId}, code=${inviteCode}` });

  const grpJoin = await u2.req("/api/study-groups/join-by-code", {
    method: "POST",
    json: { inviteCode },
  });
  assert.equal(grpJoin.status, 200);
  s2.steps.push({ step: "POST /api/study-groups/join-by-code (User B)", status: grpJoin.status, detail: "Joined by invite code" });

  const grpWsB = await u2.connectWs(`/api/study-groups/${groupId}/ws`);
  await waitForWsEvent(grpWsB.events, "ws:connected");
  const grpMsg = await u1.req(`/api/study-groups/${groupId}/messages`, {
    method: "POST",
    json: { content: "Bonjour le groupe, qui révise les intégrales ?" },
  });
  assert.equal(grpMsg.status, 201);
  const wsGrpEvent = await waitForWsEvent(grpWsB.events, "message:created");
  assert.equal(wsGrpEvent.payload.message.content, "Bonjour le groupe, qui révise les intégrales ?");
  grpWsB.ws.close();
  s2.steps.push({ step: "Group Message + WS push (A -> B)", status: grpMsg.status, detail: `WS event '${wsGrpEvent.event}' received` });

  const dmConvRes = await u2.req("/api/dm/conversations", {
    method: "POST",
    json: { recipientId: user1Id },
  });
  assert.equal(dmConvRes.status, 201);
  const dmConvId = dmConvRes.data.conversation.id;
  const dmWsA = await u1.connectWs(`/api/dm/${dmConvId}/ws`);
  await waitForWsEvent(dmWsA.events, "ws:connected");
  const dmMsg = await u2.req(`/api/dm/conversations/${dmConvId}/messages`, {
    method: "POST",
    json: { content: "Salut Amina, prêt pour un duel Maths ?" },
  });
  assert.equal(dmMsg.status, 201);
  const wsDmEvent = await waitForWsEvent(dmWsA.events, "dm:created");
  assert.equal(wsDmEvent.payload.message.content, "Salut Amina, prêt pour un duel Maths ?");
  dmWsA.ws.close();
  s2.steps.push({ step: "DM Message + WS push (B -> A)", status: dmMsg.status, detail: `WS event '${wsDmEvent.event}' received` });
  report.scenarios.scenario2 = s2;

  // =========================================================================
  // SCÉNARIO 3 — Contribute + Modération
  // =========================================================================
  const s3 = { name: "Scénario 3 — Contribute + Modération", steps: [], status: "PASS" };
  const balBefore = await u1.req("/api/credits/balance");
  const creditsBefore = balBefore.data.credits;

  const pdfForm = new FormData();
  pdfForm.append("title", `Annale Bac C Maths ${stamp}`);
  pdfForm.append("subject", "Mathematics");
  pdfForm.append("level", "Terminale C");
  pdfForm.append("country", "Cameroon");
  pdfForm.append("description", "Sujet complet corrigé");
  pdfForm.append("file", new Blob([buildMinimalPdfBuffer(6)], { type: "application/pdf" }), "bac_c_maths.pdf");

  const upRes = await u1.req("/api/contribute/upload", {
    method: "POST",
    body: pdfForm,
  });
  assert.equal(upRes.status, 201);
  assert.equal(upRes.data.status, "pending");
  const docId = upRes.data.id;
  s3.steps.push({ step: "POST /api/contribute/upload (User)", status: upRes.status, detail: `doc=${docId}, status=${upRes.data.status}, potential=${upRes.data.credits_potential}` });

  const admin = new ClientSession("Admin");
  const admLogin = await admin.req("/api/auth/login", {
    method: "POST",
    json: { email: "admin@mindora.dev", password: "MindoraAdmin2024!" },
  });
  assert.equal(admLogin.status, 200);
  admin.token = admLogin.data.token;

  const admList = await admin.req("/api/admin/contributions?status=PENDING");
  assert.equal(admList.status, 200);
  assert.ok(admList.data.documents.some((d) => d.id === docId));
  s3.steps.push({ step: "GET /api/admin/contributions (Admin)", status: admList.status, detail: "Pending document visible in queue" });

  const admApprove = await admin.req(`/api/admin/contributions/${docId}/approve`, {
    method: "PATCH",
    json: { creditsOverride: 5 },
  });
  assert.equal(admApprove.status, 200);
  assert.equal(admApprove.data.credits_awarded, 5);
  s3.steps.push({ step: "PATCH /api/admin/contributions/:id/approve", status: admApprove.status, detail: `Awarded +${admApprove.data.credits_awarded} credits` });

  const balAfter = await u1.req("/api/credits/balance");
  assert.equal(balAfter.data.credits, creditsBefore + 5);
  const myContribs = await u1.req("/api/contribute/my-contributions");
  const approvedDoc = myContribs.data.documents.find((d) => d.id === docId);
  assert.equal(approvedDoc?.status, "APPROVED");
  s3.steps.push({
    step: "User checks credits + contribution status",
    status: myContribs.status,
    detail: `credits: ${creditsBefore} -> ${balAfter.data.credits}, status=${approvedDoc.status}`,
  });
  report.scenarios.scenario3 = s3;

  // =========================================================================
  // SCÉNARIO 4 — Battle + Achievements
  // =========================================================================
  const s4 = { name: "Scénario 4 — Battle + Achievements", steps: [], status: "PASS" };
  const btlCreate = await u1.req("/api/battles", {
    method: "POST",
    json: { opponentId: user2Id, subject: "Biology" },
  });
  assert.equal(btlCreate.status, 201);
  const battleId = btlCreate.data.battle.id;
  s4.steps.push({ step: "POST /api/battles (User A)", status: btlCreate.status, detail: `battle=${battleId}` });

  const btlAccept = await u2.req(`/api/battles/${battleId}/accept`, { method: "POST" });
  assert.equal(btlAccept.status, 200);
  assert.equal(btlAccept.data.battle.status, "active");
  s4.steps.push({ step: "POST /api/battles/:id/accept (User B)", status: btlAccept.status, detail: "Battle active" });

  const btlWsA = await u1.connectWs(`/api/battles/${battleId}/ws`);
  const btlWsB = await u2.connectWs(`/api/battles/${battleId}/ws`);
  await waitForWsEvent(btlWsA.events, "ws:connected");
  await waitForWsEvent(btlWsB.events, "ws:connected");

  const ansA = {};
  const ansB = {};
  for (const q of btlCreate.data.battle.questions) {
    // Active battles intentionally omit correctAnswer (anti-cheat); submit distinct choices and verify scoring deterministically after finish.
    assert.equal(q.correctAnswer, undefined, "Active battle must not leak correctAnswer");
    ansA[q.id] = q.options[0];
    ansB[q.id] = q.options[1];
  }
  const subA = await u1.req(`/api/battles/${battleId}/submit-answer`, {
    method: "POST",
    json: { answers: ansA, finish: true },
  });
  assert.equal(subA.status, 200);
  const subB = await u2.req(`/api/battles/${battleId}/submit-answer`, {
    method: "POST",
    json: { answers: ansB, finish: true },
  });
  assert.equal(subB.status, 200);
  const finishedBattle = subB.data.battle;
  assert.equal(finishedBattle.status, "finished");

  const expectedChallengerScore = finishedBattle.questions.reduce(
    (sum, q) =>
      sum +
      (String(ansA[q.id] || "").trim().toLowerCase() ===
      String(q.correctAnswer || "").trim().toLowerCase()
        ? q.marks
        : 0),
    0
  );
  const expectedOpponentScore = finishedBattle.questions.reduce(
    (sum, q) =>
      sum +
      (String(ansB[q.id] || "").trim().toLowerCase() ===
      String(q.correctAnswer || "").trim().toLowerCase()
        ? q.marks
        : 0),
    0
  );
  assert.equal(finishedBattle.challengerScore, expectedChallengerScore);
  assert.equal(finishedBattle.opponentScore, expectedOpponentScore);

  const expectedWinnerId =
    expectedChallengerScore > expectedOpponentScore
      ? user1Id
      : expectedOpponentScore > expectedChallengerScore
        ? user2Id
        : null;
  assert.equal(finishedBattle.winnerId, expectedWinnerId);

  const wsBtlUpdate = await waitForWsEvent(btlWsA.events, "battle:updated");
  btlWsA.ws.close();
  btlWsB.ws.close();
  s4.steps.push({
    step: "Submit answers + WS battle:updated",
    status: subB.status,
    detail: `winner=${finishedBattle.winnerId}, score=${finishedBattle.challengerScore}-${finishedBattle.opponentScore} (matches revealed rubric), ws=${wsBtlUpdate.event}`,
  });

  const achRes = await u1.req("/api/users/me/achievements");
  assert.equal(achRes.status, 200);
  const unlockedIds = achRes.data.unlocked.map((u) => u.achievementId);
  assert.ok(
    unlockedIds.includes("ach-battle-complete"),
    `Expected ach-battle-complete on User 1, got ${JSON.stringify(unlockedIds)}`
  );
  if (expectedWinnerId === user1Id) {
    assert.ok(
      unlockedIds.includes("ach-battle-victor"),
      `Expected ach-battle-victor on User 1 winner, got ${JSON.stringify(unlockedIds)}`
    );
  } else if (expectedWinnerId === user2Id) {
    const achRes2 = await u2.req("/api/users/me/achievements");
    assert.equal(achRes2.status, 200);
    const unlockedIds2 = achRes2.data.unlocked.map((u) => u.achievementId);
    assert.ok(
      unlockedIds2.includes("ach-battle-victor"),
      `Expected ach-battle-victor on User 2 winner, got ${JSON.stringify(unlockedIds2)}`
    );
  }
  s4.steps.push({
    step: "GET /api/users/me/achievements",
    status: achRes.status,
    detail: `Unlocked achievements (u1): ${unlockedIds.join(", ")}`,
  });
  report.scenarios.scenario4 = s4;

  // =========================================================================
  // SCÉNARIO 5 — Profil + Follow
  // =========================================================================
  const s5 = { name: "Scénario 5 — Profil + Follow", steps: [], status: "PASS" };
  const profPatch = await u1.req("/api/users/me", {
    method: "PATCH",
    json: {
      name: "Amina Nguema Verified",
      bio: "Élève en Terminale C · Lycée Leclerc Yaoundé",
      city: "Yaoundé",
    },
  });
  assert.equal(profPatch.status, 200);
  assert.equal(profPatch.data.user.city, "Yaoundé");
  s5.steps.push({ step: "PATCH /api/users/me (name, bio, city)", status: profPatch.status, detail: "Updated profile metadata" });

  const avForm = new FormData();
  avForm.append("avatar", new Blob([VALID_PNG_BYTES], { type: "image/png" }), "avatar.png");
  const avRes = await u1.req("/api/users/me/avatar", {
    method: "POST",
    body: avForm,
  });
  assert.equal(avRes.status, 200);
  assert.ok(avRes.data.url.startsWith("/api/uploads/"));
  s5.steps.push({ step: "POST /api/users/me/avatar", status: avRes.status, detail: `Uploaded ${avRes.data.url}` });

  const followRes = await u2.req(`/api/users/${user1Id}/follow`, { method: "POST" });
  assert.ok(followRes.status === 200 || followRes.status === 201);
  assert.equal(followRes.data.followersCount, 1);
  s5.steps.push({ step: "POST /api/users/:id/follow (User B -> A)", status: followRes.status, detail: `followersCount=${followRes.data.followersCount}` });

  const followingRes = await u2.req(`/api/users/${user2Id}/following`);
  assert.equal(followingRes.status, 200);
  assert.ok(followingRes.data.items.some((i) => i.id === user1Id));
  const followersRes = await u1.req(`/api/users/${user1Id}/followers`);
  assert.equal(followersRes.status, 200);
  assert.equal(followersRes.data.total, 1);
  s5.steps.push({
    step: "GET /following & /followers",
    status: followersRes.status,
    detail: `User B following=${followingRes.data.total}, User A followers=${followersRes.data.total}`,
  });
  report.scenarios.scenario5 = s5;

  // =========================================================================
  // SCÉNARIO 6 — Support + Review
  // =========================================================================
  const s6 = { name: "Scénario 6 — Support + Review", steps: [], status: "PASS" };
  const contactRes = await u1.req("/api/contact", {
    method: "POST",
    json: {
      name: "Amina Nguema",
      email: user1Email,
      subject: "Question sur les annales Bac C",
      message: "Bonjour équipe MINDORA, comment accéder aux corrigés hors ligne ?",
    },
  });
  assert.equal(contactRes.status, 201);
  const contactId = contactRes.data.id;
  s6.steps.push({ step: "POST /api/contact", status: contactRes.status, detail: `id=${contactId}` });

  const admContacts = await admin.req("/api/admin/contact-messages");
  assert.equal(admContacts.status, 200);
  assert.ok(admContacts.data.messages.some((m) => m.id === contactId));
  s6.steps.push({ step: "GET /api/admin/contact-messages (Admin)", status: admContacts.status, detail: "Message visible in admin inbox" });

  const revRes = await u1.req("/api/reviews", {
    method: "POST",
    json: {
      rating: 5,
      comment: "Excellente plateforme pour réviser le Bac et affronter mes camarades en duel !",
    },
  });
  assert.equal(revRes.status, 201);
  assert.equal(revRes.data.review.status, "pending");
  const reviewId = revRes.data.review.id;
  s6.steps.push({ step: "POST /api/reviews (5 stars)", status: revRes.status, detail: `review=${reviewId}, status=pending` });

  const revApprove = await admin.req(`/api/admin/reviews/${reviewId}/status`, {
    method: "PATCH",
    json: { status: "approved" },
  });
  assert.equal(revApprove.status, 200);
  assert.equal(revApprove.data.review.status, "approved");

  const pubRevs = await u1.req("/api/reviews/public");
  assert.equal(pubRevs.status, 200);
  assert.ok(pubRevs.data.reviews.some((r) => r.id === reviewId));
  s6.steps.push({
    step: "Admin approve + GET /api/reviews/public",
    status: pubRevs.status,
    detail: `Approved review ${reviewId} live on public site`,
  });
  report.scenarios.scenario6 = s6;

  report.finishedAt = new Date().toISOString();
  console.log(JSON.stringify(report, null, 2));
}

runAll().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
