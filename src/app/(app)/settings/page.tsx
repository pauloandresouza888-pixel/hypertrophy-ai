import Link from "next/link";
import { requireUser } from "@/lib/session";
import { getProfile } from "@/lib/stats";
import { getDb } from "@/lib/db";
import SettingsActions from "@/components/SettingsActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  const db = await getDb();
  const row = await db.get<{ created_at: number }>("SELECT created_at FROM users WHERE id = ?", [user.id]);
  const createdAt = row ? new Date(row.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }) : "—";

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <header>
        <p className="eyebrow">Conta & privacidade</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Configurações</h1>
      </header>

      <section className="card p-5">
        <p className="eyebrow">Sua conta</p>
        <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="hint">Nome</dt><dd className="font-semibold">{user.name}</dd></div>
          <div><dt className="hint">E-mail</dt><dd className="font-semibold">{user.email}</dd></div>
          <div><dt className="hint">Membro desde</dt><dd className="font-semibold">{createdAt}</dd></div>
          <div><dt className="hint">Avaliação</dt><dd className="font-semibold">{profile ? "Completa ✓" : "Pendente — "}{!profile && <Link href="/assessment" className="underline" style={{ color: "var(--accent)" }}>fazer agora</Link>}</dd></div>
        </dl>
      </section>

      <section className="card p-5">
        <p className="eyebrow">Seus dados & privacidade</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px]" style={{ color: "var(--text-dim)" }}>
          <li>Senha armazenada apenas como hash bcrypt (custo 12) — ninguém, nem nós, consegue lê-la.</li>
          <li>Sessão via cookie httpOnly (inacessível a JavaScript), SameSite=Lax, expira em 7 dias.</li>
          <li>Banco local SQLite no servidor desta instância — nenhum dado é vendido ou compartilhado.</li>
          <li>Exporte tudo em JSON a qualquer momento (portabilidade LGPD) ou exclua a conta com um clique.</li>
        </ul>
      </section>

      <SettingsActions />
    </div>
  );
}
