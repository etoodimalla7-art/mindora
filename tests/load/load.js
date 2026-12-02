import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const RAMP_UP = __ENV.RAMP_UP || "30s";
const HOLD = __ENV.HOLD || "4m";
const RAMP_DOWN = __ENV.RAMP_DOWN || "30s";

const nonAiErrors = new Rate("non_ai_errors");
const aiBlockedRate = new Rate("ai_blocked_no_key");
const apiLatency = new Trend("api_latency_ms", true);
const scenarioCounter = new Counter("scenario_executions");

export const options = {
  stages: [
    { duration: RAMP_UP, target: 100 },
    { duration: HOLD, target: 100 },
    { duration: RAMP_DOWN, target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<2000", "p(99)<4000"],
    non_ai_errors: ["rate<0.01"],
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: __ENV.DEMO_EMAIL || "demo@mindora.dev",
      password: __ENV.DEMO_PASSWORD || "DemoPass123!",
    }),
    { headers: { "Content-Type": "application/json" } }
  );
  const body = loginRes.json();
  return {
    token: body && body.token ? body.token : "",
  };
}

export default function (data) {
  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.token}`,
  };

  const roll = Math.random();

  if (roll < 0.30) {
    // 30% — Login + Dashboard (progress + workspace)
    scenarioCounter.add(1, { scenario: "login_dashboard" });
    const r1 = http.post(
      `${BASE_URL}/api/auth/login`,
      JSON.stringify({
        email: __ENV.DEMO_EMAIL || "demo@mindora.dev",
        password: __ENV.DEMO_PASSWORD || "DemoPass123!",
      }),
      { headers: { "Content-Type": "application/json" } }
    );
    apiLatency.add(r1.timings.duration);
    const ok1 = check(r1, { "login 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok1);

    const r2 = http.get(`${BASE_URL}/api/progress/me`, { headers: authHeaders });
    apiLatency.add(r2.timings.duration);
    const ok2 = check(r2, { "progress 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok2);
  } else if (roll < 0.55) {
    // 25% — AI Chat (or honest missing-key reporting)
    scenarioCounter.add(1, { scenario: "ai_chat" });
    const rAi = http.post(
      `${BASE_URL}/api/ai/chat`,
      JSON.stringify({
        message: "Explain integration by parts concisely.",
        subject: "Mathematics",
        language: "EN",
      }),
      { headers: authHeaders }
    );
    apiLatency.add(rAi.timings.duration);
    if (rAi.status === 500 && String(rAi.body || "").includes("GEMINI_API_KEY")) {
      aiBlockedRate.add(1);
    } else {
      aiBlockedRate.add(0);
      nonAiErrors.add(rAi.status !== 200);
    }
  } else if (roll < 0.75) {
    // 20% — Past Papers catalog & offline bookmark toggle
    scenarioCounter.add(1, { scenario: "past_papers" });
    const r1 = http.get(`${BASE_URL}/api/settings/public`, { headers: authHeaders });
    apiLatency.add(r1.timings.duration);
    const ok1 = check(r1, { "settings/public 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok1);

    const r2 = http.post(`${BASE_URL}/api/past-papers/pp-math-2024/toggle-download`, null, {
      headers: authHeaders,
    });
    apiLatency.add(r2.timings.duration);
    const ok2 = check(r2, { "past-paper toggle 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok2);
  } else if (roll < 0.90) {
    // 15% — Mock Exam creation (deterministic curriculum mode)
    scenarioCounter.add(1, { scenario: "mock_exam" });
    const rExam = http.post(
      `${BASE_URL}/api/mock-exams`,
      JSON.stringify({
        title: "Load Test Mock",
        subject: "Mathematics",
        difficulty: "Standard",
        durationMinutes: 15,
        count: 3,
        useAi: false,
      }),
      { headers: authHeaders }
    );
    apiLatency.add(rExam.timings.duration);
    const ok = check(rExam, { "mock-exam 201": (r) => r.status === 201 });
    nonAiErrors.add(!ok);
  } else {
    // 10% — Social (Study Groups + Notifications)
    scenarioCounter.add(1, { scenario: "social" });
    const r1 = http.get(`${BASE_URL}/api/study-groups`, { headers: authHeaders });
    apiLatency.add(r1.timings.duration);
    const ok1 = check(r1, { "study-groups 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok1);

    const r2 = http.get(`${BASE_URL}/api/notifications`, { headers: authHeaders });
    apiLatency.add(r2.timings.duration);
    const ok2 = check(r2, { "notifications 200": (r) => r.status === 200 });
    nonAiErrors.add(!ok2);
  }

  sleep(0.3);
}
