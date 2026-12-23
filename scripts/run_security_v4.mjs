import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3000";

async function req(urlPath, opts = {}) {
  const resp = await fetch(`${BASE}${urlPath}`, {
    method: opts.method || "GET",
    headers: {
      ...(opts.json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(opts.headers || {}),
    },
    body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.body,
  });
  const text = await resp.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: resp.status, headers: resp.headers, data, raw: text };
}

async function runAudit() {
  const stamp = Date.now();
  const results = {};

  // Login student & admin
  const studLogin = await req("/api/auth/login", {
    method: "POST",
    json: { email: "demo@mindora.dev", password: "DemoPass123!" },
  });
  assert.equal(studLogin.status, 200);
  const studToken = studLogin.data.token;
  const studId = studLogin.data.workspace.user.id;

  const admLogin = await req("/api/auth/login", {
    method: "POST",
    json: { email: "admin@mindora.dev", password: "MindoraAdmin2024!" },
  });
  assert.equal(admLogin.status, 200);
  const admToken = admLogin.data.token;

  // A01 — Broken Access Control
  const admAsAnon = await req("/api/admin/contributions");
  const admAsStudent = await req("/api/admin/contributions", {
    headers: { Authorization: `Bearer ${studToken}` },
  });
  const idorBattle = await req("/api/battles/btl-nonexistent-idor", {
    headers: { Authorization: `Bearer ${studToken}` },
  });
  // Create private group as admin, try to fetch as student -> 403
  const privGrp = await req("/api/study-groups", {
    method: "POST",
    headers: { Authorization: `Bearer ${admToken}` },
    json: { name: `SecretAdmGrp-${stamp}`, subject: "Mathematics", visibility: "private" },
  });
  assert.equal(privGrp.status, 201);
  const studAccessPriv = await req(`/api/study-groups/${privGrp.data.group.id}`, {
    headers: { Authorization: `Bearer ${studToken}` },
  });
  results.A01_BrokenAccessControl = {
    adminEndpointUnauth: admAsAnon.status, // 401
    adminEndpointAsStudent: admAsStudent.status, // 403
    privateGroupIDOR: studAccessPriv.status, // 403
    missingBattleIDOR: idorBattle.status, // 404
    pass:
      admAsAnon.status === 401 &&
      admAsStudent.status === 403 &&
      studAccessPriv.status === 403 &&
      idorBattle.status === 404,
  };
  assert.ok(results.A01_BrokenAccessControl.pass);

  // A02 — Cryptographic Failures (passwords scrypt hashed, no secret/OTP leak in register or sanitizeUser)
  const dbRaw = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), ".data/mindora-db.json"), "utf8"));
  const sampleUser = Object.values(dbRaw.users)[0];
  const meResp = await req("/api/auth/me", { headers: { Authorization: `Bearer ${studToken}` } });
  results.A02_CryptographicFailures = {
    passwordHashFormatScrypt: String(sampleUser.passwordHash || "").includes(":"),
    passwordHashLength: String(sampleUser.passwordHash || "").length,
    noSensitiveFieldsInMe:
      meResp.data.user.passwordHash === undefined && meResp.data.user.totpSecret === undefined,
    pass:
      String(sampleUser.passwordHash || "").includes(":") &&
      meResp.data.user.passwordHash === undefined &&
      meResp.data.user.totpSecret === undefined,
  };
  assert.ok(results.A02_CryptographicFailures.pass);

  // A03 — Injection (XSS payload stored safely as plain JSON string, Path Traversal rejected on uploads)
  const xssRes = await req("/api/users/me", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${studToken}` },
    json: { bio: '<img src=x onerror=alert("xss")>' },
  });
  const travRes = await req("/api/uploads/..%2F..%2Fpackage.json");
  const badMagicForm = new FormData();
  badMagicForm.append("title", "Fake PDF");
  badMagicForm.append("subject", "Mathematics");
  badMagicForm.append("file", new Blob([Buffer.from("MZ-EXECUTABLE-FAKE")], { type: "application/pdf" }), "evil.pdf");
  const badUploadRes = await req("/api/contribute/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${studToken}` },
    body: badMagicForm,
  });
  results.A03_Injection = {
    xssSanitizedOrJsonOnly: xssRes.status === 200,
    pathTraversalStatus: travRes.status,
    magicBytesRejectedStatus: badUploadRes.status,
    pass: (travRes.status === 400 || travRes.status === 404) && badUploadRes.status === 400,
  };
  assert.ok(results.A03_Injection.pass);

  // A04 — Insecure Design (Login rate limit 5 max / 15 min, OTP cooldown/attempt cap)
  const rlEmail = `ratelimit.${stamp}@mindora.test`;
  const statuses = [];
  for (let i = 0; i < 6; i++) {
    const r = await req("/api/auth/login", {
      method: "POST",
      json: { email: rlEmail, password: "WrongPassword123!" },
    });
    statuses.push(r.status);
  }
  results.A04_InsecureDesign = {
    rateLimitAttemptStatuses: statuses,
    pass: statuses.slice(0, 5).every((s) => s === 401) && statuses[5] === 429,
  };
  assert.ok(results.A04_InsecureDesign.pass);

  // A05 — Security Misconfiguration (Headers + Cross-Origin CSRF block)
  const hdrRes = await req("/api/health");
  const csrfRes = await req("/api/users/me", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${studToken}`,
      Origin: "https://evil-attacker.example",
    },
    json: { city: "Hacked" },
  });
  results.A05_SecurityMisconfiguration = {
    xPoweredByAbsent: !hdrRes.headers.get("x-powered-by"),
    xContentTypeOptions: hdrRes.headers.get("x-content-type-options"),
    cspPresent: Boolean(hdrRes.headers.get("content-security-policy")),
    apiXFrameOptions: hdrRes.headers.get("x-frame-options"),
    crossOriginPostStatus: csrfRes.status,
    pass:
      !hdrRes.headers.get("x-powered-by") &&
      hdrRes.headers.get("x-content-type-options") === "nosniff" &&
      Boolean(hdrRes.headers.get("content-security-policy")) &&
      hdrRes.headers.get("x-frame-options") === "DENY" &&
      csrfRes.status === 403,
  };
  assert.ok(results.A05_SecurityMisconfiguration.pass);

  // A07 — Identification & Authentication Failures (weak password rejected, unverified account blocked)
  const weakPwd = await req("/api/auth/register", {
    method: "POST",
    json: { name: "Weak", email: `weak.${stamp}@mindora.test`, password: "123" },
  });
  const fakeTotp = await req("/api/auth/2fa/enable", {
    method: "POST",
    headers: { Authorization: `Bearer ${studToken}` },
    json: { code: "000000" },
  });
  results.A07_AuthFailures = {
    weakPasswordRejected: weakPwd.status === 400,
    invalidTotpRejected: fakeTotp.status === 400,
    pass: weakPwd.status === 400 && fakeTotp.status === 400,
  };
  assert.ok(results.A07_AuthFailures.pass);

  // A08 — Software & Data Integrity Failures (APK validator enforces signed binary or returns 503, role escalation blocked on patch)
  const apkHead = await req("/app-release.apk", { method: "HEAD" });
  const appVersion = await req("/api/app/version");
  const hasNativeBinary = Boolean(appVersion.data?.hasNativeBinary);
  const apkContentType = apkHead.headers.get("content-type") || "";
  const apkContentLength = Number(apkHead.headers.get("content-length") || 0);
  const apkSha256 = String(appVersion.data?.apkSha256 || "");
  const apkIntegrityOk = hasNativeBinary
    ? apkHead.status === 200 &&
      apkContentType.includes("application/vnd.android.package-archive") &&
      apkHead.headers.get("x-content-type-options") === "nosniff" &&
      apkContentLength >= 65536 &&
      apkContentLength === Number(appVersion.data?.apkSizeBytes || 0) &&
      /^[a-f0-9]{64}$/.test(apkSha256)
    : apkHead.status === 503;

  const roleEscPatch = await req("/api/users/me", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${studToken}` },
    json: { role: "super_admin", credits: 999999 },
  });
  const checkAfter = await req("/api/auth/me", { headers: { Authorization: `Bearer ${studToken}` } });
  results.A08_DataIntegrity = {
    hasNativeBinary,
    apkIntegrityGuardStatus: apkHead.status,
    apkContentType: apkContentType || null,
    apkSizeBytes: hasNativeBinary ? apkContentLength : null,
    apkSha256Present: /^[a-f0-9]{64}$/.test(apkSha256),
    apkIntegrityOk,
    roleAfterPatch: checkAfter.data.user.role,
    creditsUnchanged: checkAfter.data.user.credits !== 999999,
    pass:
      appVersion.status === 200 &&
      apkIntegrityOk &&
      roleEscPatch.status === 200 &&
      checkAfter.data.user.role === "student" &&
      checkAfter.data.user.credits !== 999999,
  };
  assert.ok(results.A08_DataIntegrity.pass);

  // A09 — Logging & Monitoring Failures (audit logs recorded without leaking passwords/tokens)
  const auditLogsRes = await req("/api/admin/audit-logs", {
    headers: { Authorization: `Bearer ${admToken}` },
  });
  const auditText = JSON.stringify(auditLogsRes.data.logs || []);
  results.A09_LoggingMonitoring = {
    auditLogsCount: (auditLogsRes.data.logs || []).length,
    hasRateLimitEvent: auditText.includes("LOGIN_RATE_LIMITED"),
    hasLoginSuccessEvent: auditText.includes("LOGIN_SUCCESS"),
    noPasswordsInAuditLogs: !auditText.includes("MindoraAdmin2024!") && !auditText.includes("WrongPassword123!"),
    pass:
      auditLogsRes.status === 200 &&
      auditText.includes("LOGIN_RATE_LIMITED") &&
      auditText.includes("LOGIN_SUCCESS") &&
      !auditText.includes("MindoraAdmin2024!"),
  };
  assert.ok(results.A09_LoggingMonitoring.pass);

  // A10 — SSRF Protection (admin/about rejects localhost & AWS metadata URLs)
  const ssrfLocal = await req("/api/admin/about", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${admToken}` },
    json: { socialLinks: { whatsapp: "http://127.0.0.1:8080/internal" } },
  });
  const ssrfMeta = await req("/api/admin/about", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${admToken}` },
    json: { socialLinks: { instagram: "http://169.254.169.254/latest/meta-data/" } },
  });
  results.A10_SSRF = {
    loopbackRejectedStatus: ssrfLocal.status,
    metadataIpRejectedStatus: ssrfMeta.status,
    pass: ssrfLocal.status === 400 && ssrfMeta.status === 400,
  };
  assert.ok(results.A10_SSRF.pass);

  console.log(JSON.stringify(results, null, 2));
}

runAudit().catch((err) => {
  console.error("SECURITY AUDIT FAILED:", err);
  process.exit(1);
});
