/**
 * AUDITORIA AUTOMATIZADA — HYPERTROPHY AI
 * Executa o fluxo completo: cadastro → sessão → login → rotas protegidas →
 * validações → segurança → logout → re-login. Sai com código 1 se algo falhar.
 *
 * Uso: node scripts/audit.mjs [baseUrl]   (padrão http://127.0.0.1:3000)
 */
const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
const RUN = Date.now().toString(36);
const TEST_EMAIL = `auditoria_${RUN}@exemplo.com`;
const TEST_PASSWORD = "Auditoria#2026forte";
const TEST_NAME = "Atleta Auditoria";

let passed = 0, failed = 0;
const failures = [];

function ok(name, condition, detail = "") {
  if (condition) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; failures.push(`${name}${detail ? ` — ${detail}` : ""}`); console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`); }
}
function section(title) { console.log(`\n▍ ${title}`); }

function parseSetCookie(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
  return raw.filter(Boolean).join(" | ");
}
function extractSessionCookie(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get("set-cookie")].filter(Boolean);
  for (const c of raw) {
    const m = c.match(/hai_session=([^;]*)/);
    if (m) return m[1];
  }
  return null;
}
const authed = (cookie) => ({ headers: { cookie: `hai_session=${cookie}` }, redirect: "manual" });

async function json(res) { try { return await res.json(); } catch { return null; } }

/* ---------------------------------------- */
section("1 · Landing e páginas públicas");
{
  const res = await fetch(`${BASE}/`);
  const html = await res.text();
  ok("GET / → 200", res.status === 200);
  ok("Landing contém a marca", /HYPERTROPHY|Hypertrophy/i.test(html) && /ciência/i.test(html));
  const login = await fetch(`${BASE}/login`);
  ok("GET /login → 200", login.status === 200);
  const signup = await fetch(`${BASE}/signup`);
  ok("GET /signup → 200", signup.status === 200);
}

section("2 · Cadastro (POST /api/auth/signup)");
{
  // 2.1 senha fraca rejeitada
  const weak = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: TEST_NAME, email: TEST_EMAIL, password: "123" }),
  });
  ok("Senha fraca → 400", weak.status === 400);

  // 2.2 e-mail inválido rejeitado
  const badEmail = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: TEST_NAME, email: "isso-nao-e-email", password: TEST_PASSWORD }),
  });
  ok("E-mail inválido → 400", badEmail.status === 400);

  // 2.3 payload vazio rejeitado
  const empty = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "{}",
  });
  ok("Payload incompleto → 400", empty.status === 400);

  // 2.4 injection no e-mail não derruba o servidor
  const injection = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Hacker", email: "' OR '1'='1' --", password: TEST_PASSWORD }),
  });
  ok("SQL injection no e-mail → 400 (não 500)", injection.status === 400, `status=${injection.status}`);

  // 2.5 cadastro válido
  const res = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: TEST_NAME, email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const data = await json(res);
  const cookie = extractSessionCookie(res);
  const setCookie = parseSetCookie(res);
  ok("Cadastro válido → 201", res.status === 201, `status=${res.status} body=${JSON.stringify(data)}`);
  ok("Resposta contém o usuário (sem senha!)", data?.user?.email === TEST_EMAIL && !("password" in (data?.user ?? {})) && !("password_hash" in (data?.user ?? {})));
  ok("Cookie hai_session definido", !!cookie);
  ok("Cookie HttpOnly", /HttpOnly/i.test(setCookie));
  ok("Cookie SameSite=Lax", /SameSite=Lax/i.test(setCookie));
  ok("Cookie Path=/", /Path=\//i.test(setCookie));
  ok("Cookie Max-Age = 604800 (7 dias)", /Max-Age=604800/.test(setCookie));

  // 2.6 duplicado → 409
  const dup = await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: TEST_NAME, email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  ok("E-mail duplicado → 409", dup.status === 409, `status=${dup.status}`);

  globalThis.__cookie = cookie;
}

section("3 · Sessão autenticada logo após o cadastro");
{
  const cookie = globalThis.__cookie;
  const me = await fetch(`${BASE}/api/auth/me`, authed(cookie));
  const meData = await json(me);
  ok("GET /api/auth/me → 200 com o e-mail cadastrado", me.status === 200 && meData?.user?.email === TEST_EMAIL);

  const dash = await fetch(`${BASE}/dashboard`, authed(cookie));
  const dashHtml = await dash.text();
  ok("GET /dashboard → 200", dash.status === 200, `status=${dash.status}`);
  ok("Dashboard renderiza conteúdo real (não erro)", /dashboard/i.test(dashHtml) && !/Application error|Unhandled Runtime/i.test(dashHtml));

  for (const path of ["/assessment", "/training", "/library", "/anatomy", "/nutrition", "/evolution", "/science", "/settings"]) {
    const r = await fetch(`${BASE}${path}`, authed(cookie));
    const body = await r.text();
    ok(`GET ${path} → 200`, r.status === 200 && !/Application error/i.test(body), `status=${r.status}`);
  }
}

section("4 · Logout");
{
  const cookie = globalThis.__cookie;
  const out = await fetch(`${BASE}/api/auth/logout`, { method: "POST", headers: { cookie: `hai_session=${cookie}` }, redirect: "manual" });
  const setCookie = parseSetCookie(out);
  ok("POST /api/auth/logout → 200", out.status === 200);
  ok("Cookie expirado (Max-Age=0)", /Max-Age=0/.test(setCookie));
}

section("5 · Login (credenciais erradas e corretas)");
{
  // 5.1 senha errada
  const wrong = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: TEST_EMAIL, password: "senhaerrada123" }),
  });
  const wrongBody = await json(wrong);
  ok("Senha errada → 401", wrong.status === 401);
  ok("Mensagem genérica (não revela se o e-mail existe)", wrongBody?.error === "E-mail ou senha incorretos.");

  // 5.2 e-mail inexistente — mesma mensagem
  const ghost = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: `naoexiste_${RUN}@exemplo.com`, password: "qualquer123" }),
  });
  const ghostBody = await json(ghost);
  ok("E-mail inexistente → 401 com a MESMA mensagem", ghost.status === 401 && ghostBody?.error === wrongBody?.error);

  // 5.3 token adulterado rejeitado
  const tampered = await fetch(`${BASE}/api/auth/me`, authed(globalThis.__cookie + "adulterado"));
  ok("Token JWT adulterado → 401", tampered.status === 401);

  // 5.4 login correto → nova sessão funciona
  const okLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const cookie2 = extractSessionCookie(okLogin);
  ok("Login correto → 200 + cookie", okLogin.status === 200 && !!cookie2, `status=${okLogin.status}`);
  const me2 = await fetch(`${BASE}/api/auth/me`, authed(cookie2));
  ok("Sessão pós-login válida", (await json(me2))?.user?.email === TEST_EMAIL);
  globalThis.__cookie2 = cookie2;
}

section("6 · Rotas protegidas sem cookie");
{
  const dash = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
  const loc = dash.headers.get("location") ?? "";
  ok("GET /dashboard sem cookie → redirect p/ /login", [307, 308, 302].includes(dash.status) && loc.includes("/login"), `status=${dash.status} loc=${loc}`);

  const api = await fetch(`${BASE}/api/auth/me`);
  ok("GET /api/auth/me sem cookie → 401", api.status === 401);
  const apiLogs = await fetch(`${BASE}/api/set-logs`);
  ok("GET /api/set-logs sem cookie → 401", apiLogs.status === 401);
  const apiAcc = await fetch(`${BASE}/api/account/export`);
  ok("GET /api/account/export sem cookie → 401", apiAcc.status === 401);
}

section("7 · Avaliação individual (persistência real)");
{
  const cookie = globalThis.__cookie2;
  const assessment = {
    age: 28, sex: "masculino", heightCm: 178, weightKg: 82.5, bodyfatPct: 15.5,
    experience: "intermediario", experienceMonths: 30, goal: "hipertrofia",
    daysPerWeek: 4, sessionMinutes: 60, equipment: ["academia_completa"],
    sleepHours: 7, stress: "moderado", activityLevel: "moderado", occupationActivity: "sentado",
    trainingHistory: "3 anos de musculação", limitations: "ombro direito sensível acima de 90°",
  };
  const save = await fetch(`${BASE}/api/assessment`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify(assessment),
  });
  ok("POST /api/assessment → 200", save.status === 200, `status=${save.status}`);

  const bad = await fetch(`${BASE}/api/assessment`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify({ ...assessment, weightKg: 9999 }),
  });
  ok("Peso 9999 kg → 400 (validação de faixa)", bad.status === 400);

  const read = await fetch(`${BASE}/api/assessment`, { headers: { cookie: `hai_session=${cookie}` } });
  const readData = await json(read);
  ok("GET /api/assessment retorna o que foi salvo", readData?.profile?.weightKg === 82.5 && readData?.profile?.daysPerWeek === 4);

  const training = await fetch(`${BASE}/training`, authed(cookie));
  const trainingHtml = await training.text();
  ok("GET /training → 200 e renderiza programa gerado", training.status === 200 && /Full|Upper|Lower|Volume|séries/i.test(trainingHtml));
}

section("8 · Registro de séries + medições (dados reais no SQLite)");
{
  const cookie = globalThis.__cookie2;
  const libRes = await fetch(`${BASE}/library/agachamento_livre`, authed(cookie));
  ok("GET /library/agachamento_livre → 200", libRes.status === 200);

  const log = await fetch(`${BASE}/api/set-logs`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify({
      exerciseId: "agachamento_livre",
      sessionId: `audit-${RUN}-session01`,
      sets: [
        { setNumber: 1, reps: 8, loadKg: 100, rir: 2 },
        { setNumber: 2, reps: 8, loadKg: 100, rir: 1.5 },
      ],
    }),
  });
  ok("POST /api/set-logs (2 séries) → 201", log.status === 201, `status=${log.status}`);

  const invalidLog = await fetch(`${BASE}/api/set-logs`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify({ exerciseId: "agachamento_livre", sessionId: `audit-${RUN}-session01`, sets: [{ setNumber: 1, reps: 500, loadKg: 100, rir: 2 }] }),
  });
  ok("500 repetições → 400 (validação)", invalidLog.status === 400);

  const unknownExercise = await fetch(`${BASE}/api/set-logs`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify({ exerciseId: "exercicio_que_nao_existe", sessionId: `audit-${RUN}-session01`, sets: [{ setNumber: 1, reps: 8, loadKg: 100, rir: 2 }] }),
  });
  ok("Exercício inexistente → 404", unknownExercise.status === 404);

  const logs = await fetch(`${BASE}/api/set-logs?exerciseId=agachamento_livre&limit=5`, { headers: { cookie: `hai_session=${cookie}` } });
  const logsData = await json(logs);
  ok("GET /api/set-logs retorna as séries gravadas", Array.isArray(logsData?.logs) && logsData.logs.length >= 2);

  const measurement = await fetch(`${BASE}/api/measurements`, {
    method: "POST", headers: { "content-type": "application/json", cookie: `hai_session=${cookie}` },
    body: JSON.stringify({ weightKg: 82.4, waistCm: 84 }),
  });
  ok("POST /api/measurements → 201", measurement.status === 201);

  const exportRes = await fetch(`${BASE}/api/account/export`, { headers: { cookie: `hai_session=${cookie}` } });
  const exportData = await json(exportRes);
  ok("GET /api/account/export → JSON completo", exportRes.status === 200 && exportData?.user?.email === TEST_EMAIL && Array.isArray(exportData?.setLogs) && exportData.setLogs.length >= 2);
}

section("9 · Rate limiting no login");
{
  const email = `ratelimit_${RUN}@exemplo.com`;
  // cria o usuário primeiro
  await fetch(`${BASE}/api/auth/signup`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Rate Limit Teste", email, password: TEST_PASSWORD }),
  });
  let lastStatus = 0;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(`${BASE}/api/auth/login`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "errada123" }),
    });
    lastStatus = r.status;
  }
  ok("6ª tentativa seguida → 429 (rate limit)", lastStatus === 429, `status=${lastStatus}`);
}

section("10 · Persistência: logout → login de novo → dados continuam lá");
{
  const cookie = globalThis.__cookie2;
  await fetch(`${BASE}/api/auth/logout`, { method: "POST", headers: { cookie: `hai_session=${cookie}` } });
  const relogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const cookie3 = extractSessionCookie(relogin);
  const logs = await fetch(`${BASE}/api/set-logs?exerciseId=agachamento_livre&limit=5`, { headers: { cookie: `hai_session=${cookie3}` } });
  const data = await json(logs);
  ok("Após re-login, séries do usuário continuam acessíveis", relogin.status === 200 && (data?.logs?.length ?? 0) >= 2);
}

section("10.5 · Cookie em contexto HTTPS embutido (iframe cross-site)");
{
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-proto": "https" },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });
  const setCookie = parseSetCookie(res);
  ok("Em HTTPS: SameSite=None (sobrevive a iframe cross-site)", /SameSite=None/i.test(setCookie), setCookie);
  ok("Em HTTPS: Secure presente", /; secure/i.test(setCookie));
}

section("11 · Headers de segurança");
{
  const res = await fetch(`${BASE}/`);
  ok("X-Content-Type-Options: nosniff", res.headers.get("x-content-type-options") === "nosniff");
  ok("Referrer-Policy presente", !!res.headers.get("referrer-policy"));
  ok("Permissions-Policy presente", !!res.headers.get("permissions-policy"));
}

console.log(`\n${"─".repeat(56)}`);
console.log(`RESULTADO DA AUDITORIA: ${passed} passaram · ${failed} falharam`);
if (failed > 0) {
  console.log("\nFalhas:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
} else {
  console.log("✓ Nenhum erro encontrado no fluxo de criação de conta → login → uso autenticado.");
  process.exit(0);
}
