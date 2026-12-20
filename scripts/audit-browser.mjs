/**
 * Auditoria de navegador real (Chromium headless via Playwright):
 * cria a conta pela UI, entra, vê o dashboard, sai, entra de novo.
 * Uso: node scripts/audit-browser.mjs
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const RUN = Date.now().toString(36);
const EMAIL = `browser_${RUN}@exemplo.com`;
const PASSWORD = "Navegador#2026forte";

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

let failures = 0;
const ok = (name, cond) => { console.log(`  ${cond ? "✓" : "✗"} ${name}`); if (!cond) failures++; };

try {
  console.log("\n▍ Cadastro pela interface");
  await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
  await page.fill("#name", "Atleta Navegador");
  await page.fill("#email", EMAIL);
  await page.fill("#password", PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 12000 });
  ok("Após 'Criar conta', a URL é /dashboard", true);
  const dashText = await page.textContent("body");
  ok("Dashboard renderiza sem erro de runtime", !/Application error|Unhandled Runtime|server-side exception/i.test(dashText));
  ok("Dashboard mostra o nome do usuário", dashText.includes("Atleta"));

  console.log("\n▍ Navegação autenticada");
  await page.goto(`${BASE}/training`, { waitUntil: "networkidle" });
  const trainingText = await page.textContent("body");
  ok("/training renderiza (pede avaliação)", /avaliação/i.test(trainingText));
  await page.goto(`${BASE}/library`, { waitUntil: "networkidle" });
  ok("/library lista exercícios", (await page.textContent("body")).includes("Supino reto"));

  console.log("\n▍ Logout pela interface");
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
  await page.click('text=Sair da conta');
  await page.waitForURL(`${BASE}/`, { timeout: 8000 });
  ok("Após 'Sair da conta', volta para a landing", true);
  await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded" });
  ok("Sem sessão, /dashboard redireciona para /login", page.url().includes("/login"));

  console.log("\n▍ Login pela interface");
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.fill("#email", EMAIL);
  await page.fill("#password", "senha-errada-123");
  const loginResp = page.waitForResponse((r) => r.url().includes("/api/auth/login"), { timeout: 10000 });
  await page.click('button[type="submit"]');
  const resp = await loginResp;
  await page.waitForSelector('[role="alert"]', { timeout: 8000 });
  const alertText = (await page.textContent('[role="alert"]')) ?? "";
  console.log(`    (debug) status=${resp.status()} alert=${JSON.stringify(alertText)}`);
  ok("Senha errada mostra erro genérico na UI", resp.status() === 401 && /incorretos/i.test(alertText));

  await page.fill("#password", PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/dashboard", { timeout: 12000 });
  ok("Login correto entra direto no dashboard", true);
  const dash2 = await page.textContent("body");
  ok("Dashboard pós-login sem erro", !/Application error|Unhandled Runtime/i.test(dash2));
} catch (e) {
  console.error("\nERRO FATAL NA AUDITORIA DE NAVEGADOR:", e.message);
  failures++;
} finally {
  const jsErrors = errors.filter((e) => !e.includes("favicon") && !/status of 401/.test(e) && !/Failed to load resource.*401/.test(e));
  if (jsErrors.length) {
    console.log("\n⚠ Erros JS capturados no console da página:");
    for (const e of jsErrors) console.log("  -", e);
    failures += jsErrors.length;
  } else {
    console.log("\n✓ Zero erros de JavaScript no console durante todo o fluxo.");
  }
  await browser.close();
}

console.log(failures === 0 ? "\n✓ AUDITORIA DE NAVEGADOR: tudo OK." : `\n✗ ${failures} problema(s) encontrado(s).`);
process.exit(failures === 0 ? 0 : 1);
