import type { NextConfig } from "next";

// Versão 100% estática (GitHub Pages): sem servidor, sem API, sem banco.
// Todos os dados do usuário ficam no navegador (localStorage) — ver src/lib/local-store.ts.
// basePath = nome do repositório (endereço: https://<usuario>.github.io/<repo>/)
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/hypertrophy-ai",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
