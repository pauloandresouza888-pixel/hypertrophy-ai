"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "grid" },
  { href: "/assessment", label: "Minha avaliação", icon: "clipboard" },
  { href: "/training", label: "Meu treinamento", icon: "barbell" },
  { href: "/library", label: "Biblioteca de exercícios", icon: "book" },
  { href: "/anatomy", label: "Anatomia interativa", icon: "body" },
  { href: "/nutrition", label: "Nutrição", icon: "apple" },
  { href: "/evolution", label: "Evolução", icon: "chart" },
  { href: "/science", label: "Inteligência científica", icon: "flask" },
  { href: "/settings", label: "Configurações", icon: "gear" },
] as const;

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "grid": return <svg {...common}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>;
    case "clipboard": return <svg {...common}><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 6 0"/><path d="M9 11h6M9 15h4"/></svg>;
    case "barbell": return <svg {...common}><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/></svg>;
    case "book": return <svg {...common}><path d="M4 6a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 18a2 2 0 0 1 2-2h13"/></svg>;
    case "body": return <svg {...common}><circle cx="12" cy="4.5" r="2"/><path d="M12 8v6M8 10l4-1.5L16 10M9 14l-1.5 6M15 14l1.5 6M12 14v6"/></svg>;
    case "apple": return <svg {...common}><path d="M12 7c-1.5-1.8-4.5-2-6.5.5C3.8 10 4.5 15 8 18.5c1.2 1.2 2.5 1.2 4 .2 1.5 1 2.8 1 4-.2 3.5-3.5 4.2-8.5 2.5-11C16.5 5 13.5 5.2 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/></svg>;
    case "chart": return <svg {...common}><path d="M4 20h16"/><path d="M7 16l4-6 4 4 5-9"/></svg>;
    case "flask": return <svg {...common}><path d="M10 3h4M10 3v6L5.5 17a2 2 0 0 0 1.9 2.6h9.2a2 2 0 0 0 1.9-2.6L14 9V3"/><path d="M7.5 14h9"/></svg>;
    case "gear": return <svg {...common}><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55h.01a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/></svg>;
    default: return null;
  }
}

export default function Sidebar({ userName }: { userName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = (typeof window !== "undefined" && window.localStorage.getItem("hai-theme")) as "dark" | "light" | null;
    const initial = saved ?? "dark";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("hai-theme", next);
  }

  return (
    <>
      {/* Barra superior mobile */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md md:hidden"
        style={{ borderColor: "var(--border)", background: "rgba(11,14,19,.8)" }}>
        <button className="icon-btn" aria-label="Abrir menu" onClick={() => setOpen((v) => !v)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <span className="text-xs font-extrabold uppercase tracking-[0.22em]" style={{ color: "var(--text)" }}>Hypertrophy<span style={{ color: "var(--accent)" }}> AI</span></span>
        <button className="icon-btn" onClick={toggleTheme} aria-label="Alternar tema">{theme === "dark" ? "☀️" : "🌙"}</button>
      </div>

      {open && <button aria-label="Fechar menu" onClick={() => setOpen(false)} className="fixed inset-0 z-30 md:hidden" style={{ background: "rgba(0,0,0,.5)" }} />}

      <aside className="sidebar" data-open={open}>
        <div className="mb-2 hidden items-center justify-between px-2 pt-2 md:flex">
          <Link href="/dashboard" className="no-underline">
            <span className="text-[11px] font-extrabold uppercase" style={{ whiteSpace: "nowrap", letterSpacing: "0.18em", color: "var(--text)" }}>
              Hypertrophy<span style={{ color: "var(--accent)" }}> AI</span>
            </span>
          </Link>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Alternar tema claro/escuro" title="Alternar tema">
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>

        <p className="eyebrow px-3 pt-1">Navegação</p>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link" data-active={pathname === item.href || pathname.startsWith(item.href + "/")}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto px-3 pt-6">
          <div className="card-flat p-3" style={{ background: "var(--panel-2)" }}>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-faint)" }}>Sessão ativa</p>
            <p className="mt-1 truncate text-sm font-semibold">{userName}</p>
            <p className="hint mt-1">Cookie httpOnly · senha com bcrypt</p>
          </div>
        </div>
      </aside>
    </>
  );
}
