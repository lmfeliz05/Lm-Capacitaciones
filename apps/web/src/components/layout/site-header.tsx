"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clearSession, getStoredUser } from "@/lib/auth-client";

type NavItem = {
  href: string;
  label: string;
};

type ExploreGroup = {
  title: string;
  links: Array<{ label: string; href: string }>;
};

const guestNav: NavItem[] = [{ href: "/catalogo", label: "Catálogo" }];

const memberNav: NavItem[] = [
  { href: "/dashboard", label: "Mi panel" },
  { href: "/catalogo", label: "Catálogo" },
];

const exploreGroups: ExploreGroup[] = [
  {
    title: "Rutas profesionales",
    links: [
      { label: "Data y BI", href: "/catalogo" },
      { label: "Cloud y DevOps", href: "/catalogo" },
      { label: "Analítica para negocios", href: "/catalogo" },
      { label: "Gestión de proyectos", href: "/catalogo" },
    ],
  },
  {
    title: "Categorías técnicas",
    links: [
      { label: "Power BI", href: "/catalogo" },
      { label: "SQL", href: "/catalogo" },
      { label: "Azure Data Factory", href: "/catalogo" },
      { label: "Modelado de datos", href: "/catalogo" },
    ],
  },
  {
    title: "Para empresas",
    links: [
      { label: "Planes corporativos", href: "/catalogo" },
      { label: "Capacitación por equipos", href: "/catalogo" },
      { label: "Seguimiento y reportes", href: "/dashboard?rol=admin" },
      { label: "Configuración institucional", href: "/configuracion" },
    ],
  },
];

const hoverPanelClassName =
  "pointer-events-none invisible absolute top-[calc(100%-1px)] z-50 translate-y-1 rounded-xl border border-[var(--header-line)] bg-[var(--header-surface)] opacity-0 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] transition duration-150 before:absolute before:-top-3 before:left-0 before:h-3 before:w-full before:content-[''] group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  if (parts.length === 0) {
    return "LM";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "LM";
}

export function SiteHeader() {
  const pathname = usePathname();
  const user = getStoredUser();
  const roles = user?.roles ?? [];
  const isAdmin = roles.includes("admin");
  const isInstructor = roles.includes("instructor");
  const isAlumno = roles.includes("alumno");
  const firstName = user?.fullName?.split(" ")[0] ?? "";
  const initials = user?.fullName ? initialsFromName(user.fullName) : "LM";
  const navItems = user ? memberNav : guestNav;

  const panelLinks: NavItem[] = [];
  if (isAlumno) {
    panelLinks.push({ href: "/dashboard?rol=alumno", label: "Panel alumno" });
  }
  if (isInstructor) {
    panelLinks.push({ href: "/dashboard?rol=instructor", label: "Panel instructor" });
  }
  if (isAdmin) {
    panelLinks.push({ href: "/dashboard?rol=admin", label: "Panel administrador" });
    panelLinks.push({ href: "/admin/usuarios", label: "Gestión admin" });
  }

  return (
    <header className="lm-header">
      <div className="lm-container">
        <div className="flex h-20 items-center gap-3">
          <Link href="/" className="flex items-center gap-3 pr-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand)] text-sm font-black tracking-wide text-white">
              LM
            </span>
            <div className="hidden sm:block">
              <p className="font-[var(--font-sora)] text-lg leading-none text-white">LM Capacitaciones</p>
              <p className="text-xs text-[var(--header-ink-soft)]">Formación profesional online</p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            <div className="group relative">
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--header-ink-soft)] transition hover:bg-[var(--header-pill-hover)] hover:text-white"
              >
                Explorar
              </button>
              <div className={`${hoverPanelClassName} left-0 w-[760px] p-5`}>
                <div className="grid gap-5 md:grid-cols-3">
                  {exploreGroups.map((group) => (
                    <div key={group.title}>
                      <p className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[var(--brand)]">
                        {group.title}
                      </p>
                      <div className="space-y-1">
                        {group.links.map((link) => (
                          <Link
                            key={link.label}
                            href={link.href}
                            className="block rounded-lg px-2 py-2 text-sm text-[var(--header-ink-soft)] transition hover:bg-[var(--header-pill-hover)] hover:text-white"
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-[var(--header-line)] bg-[var(--header-surface-soft)] p-4">
                  <p className="text-sm font-semibold text-white">Programas corporativos LM</p>
                  <p className="mt-1 text-xs text-[var(--header-ink-soft)]">
                    Capacitación por áreas, seguimiento de avance y soporte de implementación.
                  </p>
                  <Link
                    href="/catalogo"
                    className="mt-3 inline-flex rounded-lg bg-[var(--brand)] px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                  >
                    Ver propuestas
                  </Link>
                </div>
              </div>
            </div>

            {navItems.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname.startsWith("/dashboard") || pathname.startsWith("/admin")
                  : isActive(pathname, item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--header-pill-active)] text-white"
                      : "text-[var(--header-ink-soft)] hover:bg-[var(--header-pill-hover)] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden min-w-[260px] flex-1 items-center xl:flex">
            <label
              htmlFor="header-search"
              className="group flex w-full items-center gap-2 rounded-full border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-4 py-2"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 text-[var(--header-ink-soft)] transition group-focus-within:text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="header-search"
                className="w-full border-none bg-transparent text-sm text-white placeholder:text-[var(--header-ink-soft)] focus:outline-none"
                placeholder="Buscar cursos, rutas o instructores"
              />
            </label>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <div className="group relative">
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--header-line)] bg-[var(--header-surface-soft)] text-sm font-bold text-white transition hover:border-[var(--brand)]"
                    aria-label="Perfil"
                  >
                    {initials}
                  </button>
                  <div className={`${hoverPanelClassName} right-0 w-72 p-3`}>
                    <div className="mb-3 rounded-lg border border-[var(--header-line)] bg-[var(--header-surface-soft)] p-3">
                      <p className="text-sm font-semibold text-white">{user.fullName}</p>
                      <p className="text-xs text-[var(--header-ink-soft)]">{user.email}</p>
                    </div>

                    <div className="space-y-1">
                      {panelLinks.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="block rounded-lg px-3 py-2 text-sm text-[var(--header-ink-soft)] transition hover:bg-[var(--header-pill-hover)] hover:text-white"
                        >
                          {item.label}
                        </Link>
                      ))}
                      <Link
                        href="/configuracion"
                        className="block rounded-lg px-3 py-2 text-sm text-[var(--header-ink-soft)] transition hover:bg-[var(--header-pill-hover)] hover:text-white"
                      >
                        Configuración de cuenta
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          clearSession();
                          window.location.href = "/login";
                        }}
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--header-ink-soft)] transition hover:bg-[var(--header-pill-hover)] hover:text-white"
                      >
                        Cerrar sesión
                      </button>
                    </div>
                  </div>
                </div>

                <span className="hidden pl-1 text-sm font-semibold text-[var(--header-ink-soft)] sm:inline">
                  Hola, {firstName}
                </span>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg border border-[var(--header-line)] px-3 py-2 text-sm font-semibold text-white transition hover:border-[var(--brand)]"
                >
                  Iniciar sesión
                </Link>
                <Link
                  href="/registro"
                  className="rounded-lg bg-[var(--brand)] px-3 py-2 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  Regístrate
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="pb-3 xl:hidden">
          <label
            htmlFor="header-search-mobile"
            className="flex w-full items-center gap-2 rounded-xl border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-3 py-2"
          >
            <span className="text-xs text-[var(--header-ink-soft)]">Buscar:</span>
            <input
              id="header-search-mobile"
              className="w-full border-none bg-transparent text-sm text-white placeholder:text-[var(--header-ink-soft)] focus:outline-none"
              placeholder="Cursos, instructores, temas"
            />
          </label>

          <div className="mt-2 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="rounded-lg border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-3 py-2 text-xs font-semibold text-[var(--header-ink-soft)]"
                >
                  Mi panel
                </Link>
                <Link
                  href="/catalogo"
                  className="rounded-lg border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-3 py-2 text-xs font-semibold text-[var(--header-ink-soft)]"
                >
                  Catálogo
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/catalogo"
                  className="rounded-lg border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-3 py-2 text-xs font-semibold text-[var(--header-ink-soft)]"
                >
                  Catálogo
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg border border-[var(--header-line)] bg-[var(--header-surface-soft)] px-3 py-2 text-xs font-semibold text-[var(--header-ink-soft)]"
                >
                  Iniciar sesión
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
