/**
 * Auditoria ESTÁTICA (GitHub Pages build) — verifica o app 100% client-side:
 * landing → avaliação (localStorage) → treino gerado → registro de série
 * persistente após reload → evolução → biblioteca → anatomia → ciência (ao vivo).
 * Zero erros de console esperados. Requer: `npm run build` feito (pasta out/).
 *
 * Uso: npx serve ou qualquer estático servindo a raiz PAI de out/,
 *      com o site em /hypertrophy-ai/ (basePath do build).
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
import path from "node:path";
import os from "node:os";

const ROOT = join(os.homedir(), ".pages-preview"); // pai de out/ com basePath /hypertrophy-ai
const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}/hypertrophy-ai`;

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2", ".webp": "image/webp" };

const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let filePath = normalize(join(ROOT, urlPath));
    if (!filePath.startsWith(normalize(ROOT))) { res.writeHead(403); res.end(); return; }
    if (urlPath.endsWith("/")) filePath = join(filePath, "index.html");
    else if (!extname(filePath)) filePath = join(filePath, "index.html");
    const body = await readFile(filePath);
    res.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" }); res.end(await readFile(join(ROOT, "hypertrophy-ai/404.html")).catch(() => "404"));
  }
});

await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
console.log(`▸ Prévia estática servindo em ${BASE}`);

const results = [];
const ok = (name, cond, detail = "") => { results.push([name, !!cond]); console.log(`  ${cond ? "✓" : "✗ FALHOU"} ${name}${detail ? ` — ${detail}` : ""}`); };

let browser;
try {
  browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: "pt-BR" });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push(String(e)));

  console.log("▍ 1 · Landing pública (sem conta)");
  await page.goto(`${BASE}/`, { waitUntil: "networkidle", timeout: 30000 });
  ok("Landing carrega sem pedir conta", (await page.title()).includes("HYPERTROPHY AI"));
  ok("CTA 'Fazer minha avaliação' visível", await page.getByText("Fazer minha avaliação").first().isVisible());
  ok("Nenhum link de /login ou /signup na landing", (await page.locator('a[href*="/login"], a[href*="/signup"]').count()) === 0);

  console.log("▍ 2 · Avaliação salva no navegador (localStorage)");
  await page.goto(`${BASE}/assessment/`, { waitUntil: "networkidle" });
  await page.fill("#age", "28");
  await page.fill("#height", "178");
  await page.fill("#weight", "82.5");
  await page.selectOption("#exp", "intermediario");
  await page.selectOption("#goal", "hipertrofia");
  await page.click('button[type="submit"]');
  await page.waitForURL("**/training/**", { timeout: 15000 });
  ok("Salvar avaliação leva direto ao /training (sem login)", page.url().includes("/training"));
  const stored = await page.evaluate(() => localStorage.getItem("hai.data.v1"));
  ok("Avaliação persistida em hai.data.v1", !!stored && JSON.parse(stored).profile?.weightKg === 82.5);

  console.log("▍ 3 · Motor de prescrição gerou o programa no cliente");
  await page.waitForSelector("text=Por que este exercício?", { timeout: 15000 });
  ok("Programa com justificativas renderizado", true);
  const perf = await page.locator("details", { hasText: "Por que este exercício?" }).count();
  ok("Pelo menos 8 exercícios com justificativa no plano", perf >= 8, `${perf} encontrados`);

  console.log("▍ 4 · Registro de série → persistência após reload");
  const firstForm = page.locator('div:has(> form) input[id^="load-"]').first();
  const exId = await firstForm.getAttribute("id");
  await firstForm.fill("80");
  await page.locator('form:has(input[id="' + exId + '"]) button[type="submit"]').click();
  await page.waitForTimeout(600);
  const logsAfterSave = await page.evaluate(() => JSON.parse(localStorage.getItem("hai.data.v1") ?? "{}").setLogs?.length ?? 0);
  ok("Série gravada no navegador", logsAfterSave >= 1, `${logsAfterSave} série(s)`);
  await page.reload({ waitUntil: "networkidle" });
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("hai.data.v1") ?? "{}").setLogs?.length ?? 0);
  ok("Após reload, a série continua lá", persisted >= 1);

  console.log("▍ 5 · Evolução e Configurações leem o dado local");
  await page.goto(`${BASE}/evolution/`, { waitUntil: "networkidle" });
  ok("Evolução mostra 1+ treino nos últimos 28 dias", await page.locator("text=/\\b1\\b/").first().isVisible());
  await page.goto(`${BASE}/settings/`, { waitUntil: "networkidle" });
  ok("Configurações mostra contador de séries", await page.getByText("Séries registradas", { exact: true }).isVisible());
  ok("Botão Exportar presente", await page.getByRole("button", { name: /Exportar meus dados/i }).isVisible());

  console.log("▍ 6 · Biblioteca, anatomia e ciência");
  await page.goto(`${BASE}/library/`, { waitUntil: "networkidle" });
  ok("Biblioteca lista exercícios (estática)", (await page.locator('a[href*="/library/"]').count()) >= 30);
  await page.goto(`${BASE}/library/supino_reto_barra/`, { waitUntil: "networkidle" });
  ok("Ficha do supino renderiza com biomecânica", await page.getByText("Biomecânica estruturada").isVisible());
  await page.goto(`${BASE}/anatomy/?exercise=supino_reto_barra`, { waitUntil: "networkidle" });
  ok("Anatomia carrega SVG de mapa muscular", (await page.locator("svg").count()) >= 1);

  console.log("▍ 7 · Pesquisa científica ao vivo (PubMed + Europe PMC)");
  await page.goto(`${BASE}/science/`, { waitUntil: "networkidle" });
  await page.fill('input[type="search"]', "resistance training hypertrophy meta-analysis");
  await page.getByRole("button", { name: /Pesquisar/i }).click();
  try {
    await page.waitForSelector("ol li", { timeout: 25000 });
    const count = await page.locator("ol li").count();
    ok("Resultados reais retornados do PubMed/Europe PMC", count >= 3, `${count} resultados`);
  } catch {
    ok("Resultados reais retornados do PubMed/Europe PMC", false, "timeout/rede indisponível — verificar manualmente");
  }

  const unexpected = consoleErrors.filter((e) => !/favicon|net::ERR_INTERNET|net::ERR_FAILED/i.test(e));
  ok("Zero erros de JavaScript no console", unexpected.length === 0, unexpected.slice(0, 3).join(" | "));
} finally {
  if (browser) await browser.close();
  server.close();
}

const failed = results.filter(([, pass]) => !pass);
console.log("\n────────────────────────────────────────────");
console.log(`AUDITORIA ESTÁTICA: ${results.length - failed.length} passaram · ${failed.length} falharam`);
process.exit(failed.length ? 1 : 0);
