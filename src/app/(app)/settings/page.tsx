"use client";

import Link from "next/link";
import { useLocalData } from "@/lib/use-local-data";
import SettingsActions from "@/components/SettingsActions";

export default function SettingsPage() {
  const { ready, data } = useLocalData();
  if (!ready || !data) return <p className="sub">Carregando seus dados locais…</p>;

  const profile = data.profile;
  const createdAt = new Date(data.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <p className="eyebrow">Dados &amp; privacidade</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Configurações</h1>
      </header>

      <section className="card p-5">
        <p className="eyebrow">Seu armazenamento local</p>
        <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="hint">Modo</dt><dd className="font-semibold">Local — sem conta, sem senha</dd></div>
          <div><dt className="hint">Dados desde</dt><dd className="font-semibold">{createdAt}</dd></div>
          <div><dt className="hint">Séries registradas</dt><dd className="font-semibold">{data.setLogs.length}</dd></div>
          <div><dt className="hint">Pesagens/medidas</dt><dd className="font-semibold">{data.measurements.length}</dd></div>
          <div><dt className="hint">Avaliação</dt><dd className="font-semibold">{profile ? "Completa ✓" : "Pendente — "}{!profile && <Link href="/assessment" className="underline" style={{ color: "var(--accent)" }}>fazer agora</Link>}</dd></div>
        </dl>
      </section>

      <section className="card p-5">
        <p className="eyebrow">Seus dados &amp; privacidade</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px]" style={{ color: "var(--text-dim)" }}>
          <li><strong>Nada sai do seu aparelho.</strong> Toda a sua evolução (avaliação, séries, pesagens) fica no armazenamento do seu navegador.</li>
          <li>Não existe servidor, cookie de sessão ou senha — não há o que vazar nem o que hackear do seu lado.</li>
          <li>Consequência honesta: limpar os dados do navegador ou trocar de aparelho apaga tudo. Por isso o <strong>Exportar (.json)</strong> abaixo é o seu "backup".</li>
          <li>Para restaurar num aparelho novo: importe o JSON em <strong>"Restaurar de backup"</strong> abaixo.</li>
        </ul>
      </section>

      <SettingsActions />
    </div>
  );
}
