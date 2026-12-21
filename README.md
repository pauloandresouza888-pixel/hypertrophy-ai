# HYPERTROPHY AI
**Treinamento orientado pela ciência. Adaptado ao indivíduo. Evolução baseada em dados.**

Plataforma web científica de hipertrofia e força: motor de prescrição determinístico (não um gerador de fichas), pesquisa ao vivo no PubMed/Europe PMC, registro real de séries e evolução mensurável.

## Stack
Next.js 16 · React 19 · TypeScript · Tailwind v4 · **libSQL/Turso** (SQLite local em dev; Turso em produção) · bcrypt + JWT (cookie httpOnly) · Vitest · Playwright (auditoria)

## Rodar
```bash
npm install
node scripts/seed.mjs        # banco local + 34 exercícios + evidências
npm run dev                  # desenvolvimento
npm run build && npm start   # produção (porta 3000)
```
Conta demo (dados de 4 semanas): `demo@hypertrophy.ai` / `Demo#2026hyper`

Variáveis de ambiente: ver [`.env.example`](./.env.example). Sem nada configurado, o app usa SQLite em arquivo (`data/hypertrophy.db`) — ótimo para dev.

## Deploy grátis (Vercel + Turso) — app realmente hospedado
1. **Turso** (https://turso.tech): crie conta grátis → *Create Database* `hypertrophy-ai` → copie a **Database URL** (`libsql://…`) e gere um **auth token**.
   Popule o banco remoto a partir da sua máquina:
   ```bash
   LIBSQL_URL=libsql://seu-banco.turso.io LIBSQL_AUTH_TOKEN=seu_token node scripts/seed.mjs
   ```
2. **Vercel** (https://vercel.com, login com GitHub): *Add New → Project* → importe `pauloandresouza888-pixel/hypertrophy-ai` → Framework Preset: **Next.js** (detectado) → em *Environment Variables* adicione:
   - `AUTH_SECRET` → gere com `openssl rand -hex 32`
   - `LIBSQL_URL` → a URL do Turso
   - `LIBSQL_AUTH_TOKEN` → o token do Turso
   → **Deploy**. Cada `git push` na `main` passa a publicar automaticamente.
3. Teste a URL `https://<seu-projeto>.vercel.app` no iPhone (Safari → Compartilhar → *Adicionar à Tela de Início*).

Notas honestas: o plano grátis do Turso tem cotas generosas (dezenas de GB lógicos, 500M leituras/mês) para uso pessoal; o Vercel hobby não cobra para sites pessoais. Segredos ficam nas *Environment Variables*, nunca no repo (`.env.local` está no `.gitignore`; `.env.example` documenta o resto).

## Verificar
```bash
npm test          # 26 testes do motor
npm run audit     # 57 verificações HTTP do fluxo de conta → login
npm run audit:browser
```
Relatório completo da auditoria: **[AUDITORIA.md](./AUDITORIA.md)**

## Estrutura
```
src/lib/engine/   # motor determinístico: prescrição, cargas (1RM/aquecimento),
                  # progressão dupla, volume, nutrição (Mifflin), evidência
src/app/(app)/    # dashboard · avaliação · treino · biblioteca · anatomia ·
                  # nutrição · evolução · ciência · configurações
src/app/api/      # auth (signup/login/logout/me) · assessment · set-logs ·
                  # measurements · science/search (PubMed+Europe PMC) · account
scripts/          # seed.mjs · audit.mjs (HTTP) · audit-browser.mjs (Chromium)
data/             # SQLite local (gitignored)
```

## Deploy
Seção acima (Vercel + Turso). O app **não** roda no GitHub Pages (é servidor, não site estático) — o GitHub hospeda o código; a Vercel executa.

## Roadmap honesto (não implementado, por design)
Módulo G (acompanhamento adaptativo) · relatórios semanais de IA · chat · 3D real (Three.js/R3F + modelo licenciado) · PWA/offline · Supabase/Postgres + RLS · verificação de e-mail · backup automático. Ver `AUDITORIA.md §4`.

**Aviso:** conteúdo educacional geral; não substitui avaliação médica/nutricional; não prescreve fármacos nem hormônios.
