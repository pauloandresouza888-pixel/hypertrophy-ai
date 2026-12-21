# AUDITORIA — HYPERTROPHY AI
**Pergunta do responsável:** *"Ao criar a conta e logar nela, ele já entra, e não de erro?"*
**Resposta curta:** **Sim — verificado de ponta a ponta em três camadas** (testes unitários do motor, suíte HTTP de 57 verificações contra o servidor de produção, e automação de navegador real em Chromium). Três defeitos reais encontrados e corrigidos no total (dois em build inicial + um pós-lançamento: cookie `SameSite=Lax` não sobrevivia à prévia em iframe — ver §2.1). Detalhes honestos abaixo.

Data da auditoria: 2026-12-19 · Build de produção (Next.js 16.5.3) · Ambiente local (libSQL/SQLite em arquivo + JWT). Em 2026-12-19 a camada de dados migrou de `better-sqlite3` para `@libsql/client` para viabilizar Turso em produção — mesma sintaxe SQL, mesmas FK/índices, mesmas verificações reexecutadas (57/57) e 26/26 testes após a migração.
Rápido pós-lançamento (mesma data): usuário relatou *"ao apertar em entrar, ele me redireciona para a mesma tela"*. Causa raiz identificada e corrigida — ver **§2.1**.

---

## 1 · Veredito por camada

| Camada | O que foi verificado | Resultado |
|---|---|---|
| **API/HTTP** | cadastro, login, logout, sessão, rotas protegidas, validações, rate limit, headers, cookie HTTPS cross-site, persistência pós re-login | **57/57 ✓** |
| **Navegador real (Chromium headless)** | criar conta pela UI → cai em `/dashboard`; logout; login; erro de UI para senha errada; zero erros de JS no console | **✓ tudo** |
| **Motor determinístico (vitest)** | 1RM (Epley/Brzycki), aquecimento, volume semanal, progressão dupla, nutrição (Mifflin), geração de programa, classificação de evidência | **26/26 ✓** |
| **Integração ao vivo** | `/api/science/search` consultou PubMed + Europe PMC: 16 resultados deduplicados por DOI/PMID, com tiers de confiança | **✓ funciona** |
| **Log do servidor** | após correções, **zero** exceptions em renders autenticados e não autenticados | **✓ limpo** |

Screenshots em `../screenshots/` (dashboard, treino, anatomia com destaque por exercício, evolução, ciência).

---

## 2 · Achados e correções

### 2.1 · Achado pós-lançamento — "Entrar" voltava para a própria tela

**Relato:** ao clicar em *Entrar*, o usuário era levado de volta à tela de login, sem erro visível.

**Causa raiz (alta confiança):** a prévia ao vivo é servida em iframe cross-site (`*.e2b.app` embutida no domínio do visualizador). O cookie de sessão era emitido com **`SameSite=Lax`**, que o navegador **não envia em contexto de iframe cross-site** — nem para o `/dashboard`. Sem cookie, `(app)/layout.tsx` redireciona server-side para `/login`: navegação client-side voltava para a mesma tela, silenciosamente. Meus testes locais (127.0.0.1, mesma origem, top-level) e a auditoria de navegador não reproduziam isso porque rodaram **same-site**.

**Correções aplicadas:**
1. **`SameSite=None; Secure`** quando a requisição chega por HTTPS (`x-forwarded-proto`/proxy) — o par obrigatório para cookies em iframes cross-site. Em HTTP local (dev/testes), mantém-se `Lax` sem `Secure`.
2. **Handshake pós-login no cliente:** após 200 do `/api/auth/signup`/`/api/auth/login`, a UI confirma `/api/auth/me`. Se o navegador recusou o cookie (ex.: Safari/ITP ou terceiros totalmente bloqueados), o usuário vê uma **mensagem acionável** ("abra em nova guia ou permita cookies") em vez de um quique silencioso de volta para `/login`.
3. **Nova verificação na suíte:** `10.5 · Cookie em contexto HTTPS embutido` — garante `SameSite=None` + `Secure` no Set-Cookie de HTTPS. Total agora **57/57**.

**Honestidade:** o sucesso em iframes depende do navegador aceitar cookies de terceiros (Chrome/Firefox: normalmente sim com `SameSite=None` + `Secure`; **Safari bloqueia por padrão**). Se persistir em Safari, a solução definitiva é abrir o app em guia própria (topo, same-site) — onde Lax já funcionava — ou mover o app para domínio de primeira parte. Diagnóstico direto pelo proxy público exige o token de acesso da prévia, indisponível fora da UI do Arena.



### 🔴 Defeito 1 — Exceção no render de páginas para visitante deslogado
**Sintoma:** o log do servidor registrava `TypeError: Cannot read properties of null (reading 'id')` ao acessar `/dashboard` sem sessão — apesar de o `layout.tsx` já redirecionar para `/login` (307).
**Causa raiz:** o App Router renderiza **layout e page em paralelo**; o page executava com `user = null` (`getSessionUser())!`) e quebrava antes do redirect do layout vencer a resposta.
**Correção:** novo helper `requireUser()` em `src/lib/session.ts` que redireciona a página para `/login` por conta própria; aplicado em todas as páginas `(app)/*`. Páginas agora nunca desreferenciam `null`.
**Verificação pós-fix:** reiniciei o servidor e repeti os acessos sem cookie (`/dashboard`, `/training`, `/settings`, `/nutrition`, `/evolution`) → todos 307 para `/login` e **nenhum erro no log**.

### 🟠 Defeito 2 — Cookie `Secure` incondicional em produção
**Sintoma potencial:** com `NODE_ENV=production`, o cookie de sessão seria marcado `Secure` sempre — em acesso `http://localhost` sem proxy TLS o navegador do usuário perderia a sessão.
**Correção:** `cookieShouldBeSecure(req)` — `Secure` apenas quando `x-forwarded-proto: https` (ou `COOKIE_SECURE=true`). Em HTTPS (prévia Arena/e2b) → `Secure`; em `http://localhost` → funciona normalmente. Verificado pela suíte HTTP e pelo teste de navegador real.

### 🟡 Defeito 3 — Anatomia com contraste insuficiente
**Sintoma:** formas musculares visualmente indistinguíveis do fundo.
**Correção:** silhueta sutil + músculos com preenchimento `--muscle` e stroke visível, hover com brilho, legenda principal/secundário/estabilizador. Verificado por screenshot com `?exercise=supino_reto_barra`.

### 🟡 Defeito 4 — Logo quebrado em duas linhas na sidebar
**Correção:** `white-space: nowrap` + tracking reduzido.

### Nota sobre o "erro" visto no console do navegador
`Failed to load resource: 401` ao errar a senha é o navegador reportando a **resposta 401 esperada** — não é defeito. O tratamento na UI (mensagem genérica) foi validado.

---

### 2.2 · Virada de arquitetura — modo local sem conta (2026-12-19/21)

**Pedido:** *"Não gostei disso de ter que fazer uma conta. Quero poder mexer nele; a conta fica salva no navegador, sem precisar de login e senha."*

**Decisão:** o app deixou de exigir backend. A versão servidor (Next.js + SQLite/libSQL + JWT) está preservada na branch **`archive/server-version`**; a `main` virou **static export 100% client-side** publicado no **GitHub Pages**:

- Toda persistência do usuário em `localStorage` (`hai.data.v1`): avaliação, séries (`set_logs`), medições. Versionada, com export/import JSON em Configurações.
- Sem cadastro, sem cookie de sessão, sem senha — não há servidor para vazar.
- Catálogo de exercícios (34, com ficha biomecânica) e banco de evidências (6, DOIs) embutidos no bundle (`src/data/*.json`).
- Pesquisa científica ainda **real e ao vivo**: PubMed (NCBI E-utilities) e Europe PMC consultados **direto do navegador** (CORS `*` verificado nas duas APIs em 2026-12-21); deduplicação DOI/PMID/título e classificação de confiança pelo tipo de publicação — mesma lógica do backend, sem mudança de honestidade.
- IA/motor continuam determinísticos e client-side; nenhuma tela fictícia foi criada para preencher o vácuo.

**Trocas conscientes (declaradas):** dados não sincronizam entre aparelhos (export/import manual é o caminho); limpar os dados do navegador apaga o histórico; sem rate limiting server-side (as APIs públicas têm cotas próprias por IP).

**Verificação do build estático:** `npm test` 26/26 · `npm run audit:static` **17/17** (Playwright contra o `out/` servido — landing sem conta, avaliação salva e persistente após reload, programa gerado com ≥8 justificativas, ficha/anatomia/biblioteca, busca científica devolvendo 14 resultados reais, zero erros de console).

**Deploy no ar (2026-12-21):** publicado no GitHub Pages — build estático de `out/` na branch `gh-pages` (raiz, `.nojekyll`), **sem** workflow de Actions (o PAT usado na sessão não tem escopo `workflow`; o `actions/deploy-pages.yml` ficou para quando houver token com esse escopo). Verificado ao vivo: `GET /` → 200 (título "HYPERTROPHY AI — Treinamento orientado pela ciência") · rotas `library/`, `library/supino_reto_barra/`, `anatomy/`, `training/`, `science/`, `assessment/`, `nutrition/`, `settings/`, `dashboard/`, `evolution/` → todas 200 · rota inexistente → 404 correto. URL: https://pauloandresouza888-pixel.github.io/hypertrophy-ai/ · No iPhone: Safari → Compartilhar → Adicionar à Tela de Início (abre standalone, dados no `localStorage` do navegador).

**Trocas do deploy:** branch `gh-pages` precisa ser republicada manualmente a cada mudança (build local → push na branch); ~1 min de propagação após o push; HTTPS obrigatório no Pages já é padrão. Limites seguem os declarados acima (sem sync entre aparelhos; limpar dados do navegador apaga o histórico).

---

## 3 · O que a auditoria confirmou funcionar

**Cadastro (Fase 1):** 201 + cookie `hai_session` (HttpOnly, SameSite=Lax, Path=/, Max-Age 604800) · e-mail duplicado → 409 · senha fraca → 400 · e-mail inválido → 400 · payload incompleto → 400 · SQL injection no e-mail → 400 (nunca 500) · resposta **não** devolve `password_hash`.

**Sessão:** `/api/auth/me` → 200 com o usuário · token adulterado → 401 · `/dashboard` sem cookie → 307 → `/login` · toda API sem cookie → 401 · logout expira o cookie (Max-Age=0).

**Login:** senha errada → 401 com mensagem genérica idêntica para e-mail inexistente (sem enumeração de contas) · bcrypt com hash dummy para equalizar timing · **rate limit: 5 tentativas / 5 min por IP+e-mail; a 6ª retorna 429** · login correto → 200 + sessão válida · após logout → login novamente → dados intactos (persistência real no libSQL (SQLite em arquivo)).

**Dados:** salvar avaliação → ler de volta idêntico (82,5 kg, 4 dias/semana) · peso 9999 kg → 400 · registrar 2 séries → 201 · 500 repetições → 400 · exercício inexistente → 404 · exportação `/api/account/export` → JSON completo · headers `nosniff`, `Referrer-Policy`, `Permissions-Policy`.

---

## 4 · Riscos residuais e limites deste build (sem maquiagem)

| # | Item | Status / recomendação |
|---|---|---|
| 1 | **libSQL local ≠ PostgreSQL/Supabase do spec** | Migrado de `better-sqlite3` para `@libsql/client` (mesma modelagem FK + cascade + índices) para viabilizar Turso grátis em produção. Postgres do spec segue como Fase 10 — agora é troca pontual em `src/lib/db.ts` + seed, sem tocar no domínio. |
| 2 | **Roteador de IA & chat** | Fora deste escopo — não fingimos um chatbot. O motor de decisão é determinístico e testável (correto por especificação: "não delegar cálculos críticos a LLM"). |
| 3 | **Rate limiter em memória** | Válido para instância única. Produção multi-instância → Redis/Upstash. |
| 4 | **CSP / frame-ancestors** | Não configurados porque a prévia é iframe cross-domain (Arena/e2b) — endurecer quando houver domínio próprio. |
| 5 | **Sem verificação de e-mail / reset de senha** | Fase 1.1 — precisa SMTP (ex.: Resend) e telas próprias. Hoje, cadastro → entra direto (decisão de produto, documentada). |
| 6 | **Sessão stateless (JWT)** | Logout limpa o cookie do navegador; não há revogação server-side. Expiração em 7 dias mitiga. Fase 10: denylist ou sessões persistidas. |
| 7 | **Banco de evidências curado à mão** (6 itens, DOIs de alta confiança) | Busca ao vivo (PubMed/Europe PMC) cobre o resto. Pipeline periódico de descoberta = Fase 4. |
| 8 | **Módulo G (acompanhamento adaptativo)** e **relatórios semanais IA** | Fase 7 — **não implementados e declarados como roadmap na UI** (não há telas fictícias). |
| 9 | **Anatomia 3D real (Three.js/R3F + modelo licenciado)** | Fase 3 — aqui há mapa SVG esquemático interativo (frente/costas, 16 grupamentos, clique-para-info, destaque por exercício). Honesto e funcional; 3D exige licença de modelo. |
| 10 | **Offline/PWA e sync posterior** | Spec §11 — não implementado nesta fase. |
| 11 | **Backup automático** | Não é papel do app: responsabilidade de infra (Turso oferece backups/point-in-time no plano pago; no grátis, export LGPD + cópia via `turso db dump`). Exportação manual LGPD disponível em Configurações. |
| 12 | **Acessibilidade** | `prefers-reduced-motion` respeitado; foco visível; formulários com labels. Falta auditoria formal (axe) e leitor de tela — Fase 10. |
| 13 | **AUTH_SECRET de produção** | Neste sandbox é um secret aleatório gerado em `.env.local` (fora do git). Em produção: variável de ambiente forte e rotacionada. |
| 14 | **Rate limit por IP atrás de proxy** | Usa `x-forwarded-for` — depende de o proxy do ambiente definir o header (Arena/e2b define). |
| 15 | **Testes E2E do fluxo de log de séries pela UI** | Cobertos por API (201/400/404) + spot-check de navegador na criação de conta/login. Registrar série pela UI em automação = Fase 10. |
| 16 | **Conta demo semeada** | `demo@hypertrophy.ai` / `Demo#2026hyper` — 4 semanas de séries (16 sessões, 284 séries) + 6 pesagens para demonstrar dashboard/evolução com dados reais. **Remover em produção** (no deploy, rode o seed remoto — ele popula apenas exercícios e evidências, **sem** a conta demo). |

---

## 5 · Como reproduzir esta auditoria

**Modo servidor (histórico, branch `archive/server-version`):**
```bash
npm install && node scripts/seed.mjs
npm run build && npm run start   # porta 3000
npm test                         # 26 testes do motor
npm run audit                    # 57 verificações HTTP (scripts/audit.mjs)
npm run audit:browser            # fluxo completo em Chromium (Playwright)
```

**Modo local estático (build atual, `main`):**
```bash
npm install
npm run build                    # exporta para out/ (basePath /hypertrophy-ai)
npm test                         # 26 testes do motor (vitest)
npm run audit:static             # 17 verificações E2E do build estático (Playwright)
```

---

## 6 · Critérios de conclusão do spec — situação real

| Critério | Status |
|---|---|
| Cadastro e autenticação funcionais | ✅ auditado e corrigido |
| Avaliação individual funcional | ✅ |
| Banco de exercícios real | ✅ 34 exercícios com ficha biomecânica |
| Anatomia interativa (SVG esquemático; 3D = roadmap Fase 3) | ✅ com ressalva declarada |
| Pesquisa científica integrada (PubMed + Europe PMC, ao vivo) | ✅ |
| Referências verificáveis (DOIs/PMIDs linkados) | ✅ |
| Motor de prescrição + cargas + aquecimento + progressão dupla | ✅ com justificativas e testes |
| Registro de séries e dashboard com dados reais | ✅ |
| Nutrição com margens de incerteza explícitas | ✅ |
| Histórico, exportação LGPD, exclusão de conta | ✅ |
| Segurança (bcrypt, JWT, rate limit, validação zod, headers) | ✅ auditada |
| Responsividade | ✅ (shell mobile com sidebar deslizante) |
| Testes automatizados | ✅ 26 unitários + 2 suítes de auditoria |
| **Acompanhamento adaptativo (G) / relatórios IA / chat** | ⬜ Fase 7+ (declarado, não simulado) |
| PostgreSQL/Supabase + RLS + backups automatizados | ⬜ Fase 10 |

**Falha zero bloqueante para o fluxo solicitado.** As pendências são de fases futuras do roadmap ou de infraestrutura de produção — nenhuma delas finge estar pronta.
