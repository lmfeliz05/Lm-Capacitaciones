"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type AdminNavItem = {
  href: string;
  label: string;
  description: string;
};

const adminNav: AdminNavItem[] = [
  {
    href: "/admin/usuarios",
    label: "Usuarios",
    description: "Roles, estado y acceso",
  },
  {
    href: "/admin/categorias",
    label: "Categorías",
    description: "Estructura del catálogo",
  },
  {
    href: "/admin/moderacion-cursos",
    label: "Moderación",
    description: "Aprobación de cursos",
  },
  {
    href: "/admin/reportes-ventas",
    label: "Reporte de ventas",
    description: "Ingresos y órdenes",
  },
  {
    href: "/admin/reportes-avance",
    label: "Reporte de avance",
    description: "Progreso de alumnos",
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <section className="py-8 md:py-10">
      <div className="lm-container">
        <div className="lm-panel-shell">
          <aside className="lm-panel-sidebar">
            <div className="lm-panel-sidebar-head">
              <p className="lm-panel-kicker">Panel administrativo</p>
              <h1 className="font-[var(--font-sora)] text-2xl">Control LM</h1>
              <p className="text-sm text-[var(--ink-soft)]">
                Módulos internos para gestión operativa y calidad académica.
              </p>
            </div>

            <nav className="space-y-2">
              {adminNav.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`lm-panel-link ${active ? "is-active" : ""}`}
                  >
                    <span className="text-sm font-semibold">{item.label}</span>
                    <span className="text-xs text-[var(--ink-soft)]">{item.description}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 space-y-5">{children}</div>
        </div>
      </div>
    </section>
  );
}
