import Link from "next/link";
import { getDb } from "@/lib/db";
import { MUSCLES, MUSCLE_KEYS } from "@/lib/muscles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Biblioteca de exercícios" };

interface ExRow {
  id: string; name_pt: string; name_en: string; muscle_primary: string;
  muscle_secondary: string; equipment: string; level: string; compound: number;
  movement_pattern: string; rep_range: string; rest_sec: number;
}

const EQUIPMENTS = ["barra", "halteres", "maquina", "polia", "smith", "banco", "peso_corporal"];

export default async function LibraryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const muscle = typeof sp.muscle === "string" ? sp.muscle : "";
  const equipment = typeof sp.equipment === "string" ? sp.equipment : "";
  const level = typeof sp.level === "string" ? sp.level : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";

  const db = await getDb();
  let rows = await db.all<ExRow>("SELECT * FROM exercises ORDER BY muscle_primary, name_pt");
  if (muscle) rows = rows.filter((r) => r.muscle_primary === muscle || JSON.parse(r.muscle_secondary || "[]").includes(muscle));
  if (equipment) rows = rows.filter((r) => r.equipment === equipment);
  if (level) rows = rows.filter((r) => r.level === level);
  if (q) rows = rows.filter((r) => `${r.name_pt} ${r.name_en}`.toLowerCase().includes(q));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="eyebrow">Módulo H · Biblioteca</p>
        <h1 className="h1 mt-1" style={{ fontSize: "1.8rem" }}>Biblioteca de exercícios</h1>
        <p className="sub mt-1 text-sm">{rows.length} exercícios com ficha biomecânica completa · {MUSCLE_KEYS.length} grupamentos · dados reais, sem placeholders.</p>
      </header>

      {/* Filtros */}
      <form method="GET" action="/library" className="card-flat flex flex-wrap items-end gap-3 p-4">
        <div className="field min-w-40 flex-1">
          <label className="label" htmlFor="q">Buscar</label>
          <input id="q" name="q" className="input" placeholder="Supino, remada, agachamento…" defaultValue={q} />
        </div>
        <div className="field">
          <label className="label" htmlFor="muscle">Músculo</label>
          <select id="muscle" name="muscle" className="select" defaultValue={muscle}>
            <option value="">Todos</option>
            {MUSCLE_KEYS.map((k) => <option key={k} value={k}>{MUSCLES[k].name.split(" (")[0]}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="equipment">Equipamento</label>
          <select id="equipment" name="equipment" className="select" defaultValue={equipment}>
            <option value="">Todos</option>
            {EQUIPMENTS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="level">Nível</label>
          <select id="level" name="level" className="select" defaultValue={level}>
            <option value="">Todos</option>
            <option value="iniciante">Iniciante</option>
            <option value="intermediario">Intermediário</option>
            <option value="avancado">Avançado</option>
          </select>
        </div>
        <button type="submit" className="btn btn-ghost btn-sm">Filtrar</button>
        {(muscle || equipment || level || q) && <Link href="/library" className="btn btn-sm" style={{ color: "var(--text-faint)" }}>Limpar</Link>}
      </form>

      {/* Grade */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => (
          <Link key={r.id} href={`/library/${r.id}`} className="card-flat group flex flex-col gap-2 p-5 no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]">
            <div className="flex items-center justify-between gap-2">
              <span className="tag" style={{ fontSize: "0.58rem" }}>{r.compound ? "Composto" : "Isolador"}</span>
              <span className="tag" style={{ fontSize: "0.58rem" }}>{r.level}</span>
            </div>
            <h2 className="font-bold leading-snug group-hover:text-[var(--accent)]">{r.name_pt}</h2>
            <p className="hint">{r.name_en}</p>
            <div className="mt-auto flex flex-wrap gap-1.5 pt-2 text-[10px]" style={{ color: "var(--text-dim)" }}>
              <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}>{MUSCLES[r.muscle_primary as keyof typeof MUSCLES]?.name.split(" (")[0] ?? r.muscle_primary}</span>
              <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}>{r.equipment}</span>
              <span className="rounded-md px-2 py-1" style={{ background: "var(--panel-3)" }}>{r.rep_range} reps</span>
            </div>
          </Link>
        ))}
        {rows.length === 0 && <p className="sub col-span-full py-10 text-center text-sm">Nenhum exercício corresponde ao filtro. Ajuste os critérios.</p>}
      </div>
    </div>
  );
}
