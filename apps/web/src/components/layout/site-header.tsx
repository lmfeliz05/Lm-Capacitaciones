"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getStoredUser } from "@/lib/auth-client";

type NavLink = {
  href: string;
  label: string;
};

const navLinks: NavLink[] = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catalogo" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/configuracion", label: "Configuracion" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const userName = getStoredUser()?.fullName ?? null;
  const shortName = userName
    ? userName.split(" ")[0].length > 14
      ? `${userName.split(" ")[0].slice(0, 14)}...`
      : userName.split(" ")[0]
    : null;

  return (
    <header className="lm-header">
      <div className="lm-container flex h-18 items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-xs font-extrabold tracking-wide text-white">
            LM
          </span>
          <div>
            <p className="font-[var(--font-sora)] text-lg leading-none">LM Capacitaciones</p>
            <p className="text-xs text-[var(--ink-soft)]">Plataforma de cursos online</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          {navLinks.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "text-[var(--ink-soft)] hover:bg-white hover:text-[var(--foreground)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {shortName ? (
            <span className="hidden rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--foreground)] sm:inline-flex">
              {shortName}
            </span>
          ) : null}
          <Link
            href={shortName ? "/dashboard" : "/login"}
            className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            {shortName ? "Mi panel" : "Iniciar sesion"}
          </Link>
        </div>
      </div>
    </header>
  );
}
