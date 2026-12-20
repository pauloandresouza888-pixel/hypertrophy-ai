# HYPERTROPHY AI
**Treinamento orientado pela ciência. Adaptado ao indivíduo. Evolução baseada em dados.**

Plataforma web científica de hipertrofia e força: motor de prescrição determinístico (não um gerador de fichas), pesquisa ao vivo no PubMed/Europe PMC, registro real de séries e evolução mensurável.

## Stack
Next.js 16 · React 19 · TypeScript · Tailwind v4 · SQLite local (`better-sqlite3`) · bcrypt + JWT (cookie httpOnly) · Vitest · Playwright (auditoria)

## Rodar
```bash
npm install
node scripts/seed.mjs        # banco + 34 exercícios + evidências
npm run dev                  # desenvolvimento
npm run build && npm start   # produção (porta 3000)
```
Conta demo (dados de 4 semanas): `demo@hypertrophy.ai` / `Demo#2026hyper`

## Verificar
```bash
npm test          # 26 testes do motor
npm run audit     # 55 verificações HTTP do fluxo de conta → login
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
data/             # SQLite (gitignored)
```

## Roadmap honesto (não implementado, por design)
Módulo G (acompanhamento adaptativo) · relatórios semanais de IA · chat · 3D real (Three.js/R3F + modelo licenciado) · PWA/offline · Supabase/Postgres + RLS · verificação de e-mail · backup automático. Ver `AUDITORIA.md §4`.

**Aviso:** conteúdo educacional geral; não substitui avaliação médica/nutricional; não prescreve fármacos nem hormônios.
