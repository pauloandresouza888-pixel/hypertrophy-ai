# HYPERTROPHY AI
**Treinamento orientado pela ciência. Adaptado ao indivíduo. Evolução baseada em dados.**

App 100% estático (GitHub Pages) — **sem conta, sem senha, sem servidor, sem cadastro**.
Todos os seus dados (avaliação, séries, pesagens) ficam **só neste navegador/aparelho** (localStorage). Exporte a qualquer momento em Configurações.

## Stack
Next.js 16 (static export) · React 19 · TypeScript · Tailwind v4 · dados em `localStorage` · PubMed + Europe PMC consultados **direto do navegador** (CORS público) · Vitest · Playwright (auditoria estática)

## Abrir
**https://pauloandresouza888-pixel.github.io/hypertrophy-ai/** — abre no celular e no computador, sem criar nada.
No iPhone: Safari → **Compartilhar → Adicionar à Tela de Início**.

Hospedado no **GitHub Pages** (branch `gh-pages`, build estático de `out/`). O fluxo de publicação (sem depender de escopo `workflow` do token):

```bash
npm run build                      # gera out/
# publicar a partir de um clone limpo:
git switch --orphan gh-pages && git rm -rf --cached . && cp -r out/. . && printf '' > .nojekyll
git add -A && git commit -m "deploy" && git push -f origin gh-pages
```
GitHub Pages (legacy, `/` na branch `gh-pages`) republica sozinho em ~1 minuto.
Quando o token tiver escopo `workflow`, dá para trocar por GitHub Actions (`actions/deploy-pages`) — o arquivo ficou pronto em `AUDITORIA.md §2.2` do histórico.

## Rodar/buildar
```bash
npm install
npm run build          # gera out/ (estático puro)
npm start              # serve out/ na porta 3000
```

## Verificar
```bash
npm test               # 26 testes do motor (vitest)
npm run audit:static   # auditoria E2E do build estático (Playwright): landing → avaliação →
                       # programa gerado → log de série persistente → /evolution → /settings →
                       # biblioteca → anatomia → ciência ao vivo (PubMed/Europe PMC)
```

## Estrutura
```
src/data/            # catálogo estático: 34 exercícios (ficha biomecânica) + 6 evidências curadas
src/lib/engine/      # motor determinístico: prescrição, cargas (1RM/aquecimento),
                     # progressão dupla, volume, nutrição (Mifflin), evidência
src/lib/local-store.ts  # hai.data.v1 — toda a persistência do usuário (localStorage)
src/lib/science-client.ts # pesquisa ao vivo PubMed + Europe PMC direto do navegador
src/app/(app)/       # dashboard · avaliação · treino · biblioteca · anatomia ·
                     # nutrição · evolução · ciência · configurações (todas client-side)
scripts/audit-static.mjs
out/                 # build de produção (publicado pelo GitHub Actions)
```

## Honestidade sobre o que mudou
A versão anterior (servidor + SQLite + login) está preservada na branch **`archive/server-version`**.
O modo local foi uma exigência de produto ("não quero criar conta"): ele elimina qualquer backend,
com duas trocas conscientes e declaradas:

1. **Dados vivem neste navegador.** Limpar dados do site, usar modo anônimo ou trocar de aparelho
   apaga tudo — por isso Configurações tem **Exportar (.json)** e **Restaurar de backup**.
2. **Sem conta = sem sincronização entre aparelhos.** Hoje não existe sync; um export/import manual é o caminho.

O restante permanece real e funcional: motor determinístico, prescrição por exercício com
justificativa, log de séries real, evolução com dados reais, pesquisa científica ao vivo, e nenhuma
tela fictícia. O relatório da auditoria do modo servidor permanece em [AUDITORIA.md](./AUDITORIA.md)
como registro histórico (§2.2 documenta esta virada).

**Aviso:** conteúdo educacional geral; não substitui avaliação médica/nutricional; não prescreve fármacos nem hormônios.

## Roadmap honesto (não implementado, por design)
Módulo G (acompanhamento adaptativo com confirmação) · relatórios semanais de IA · chat · 3D real (Three.js/R3F + licença) · PWA/offline · sync opcional por conta (se o usuário quiser um dia) · Postgres + RLS · verificação de e-mail.
