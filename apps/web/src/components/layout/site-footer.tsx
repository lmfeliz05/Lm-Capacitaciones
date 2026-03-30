"use client";

import Link from "next/link";
import { getStoredUser } from "@/lib/auth-client";

export function SiteFooter() {
  const user = getStoredUser();

  return (
    <footer className="mt-10 border-t border-[var(--line)] bg-white/80 backdrop-blur">
      <div className="lm-container flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <p className="font-[var(--font-sora)] text-lg">LM Capacitaciones</p>
          <p className="max-w-md text-sm text-[var(--ink-soft)]">
            Plataforma para crear, publicar y escalar programas de formación online.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-[var(--ink-soft)]">
          <Link href="/catalogo" className="hover:text-[var(--brand-strong)]">
            Catálogo
          </Link>

          {user ? (
            <>
              <Link href="/dashboard" className="hover:text-[var(--brand-strong)]">
                Mi panel
              </Link>
              <Link href="/dashboard?rol=alumno" className="hover:text-[var(--brand-strong)]">
                Aprendizaje
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-[var(--brand-strong)]">
                Iniciar sesión
              </Link>
              <Link href="/registro" className="hover:text-[var(--brand-strong)]">
                Registro
              </Link>
            </>
          )}
        </div>
      </div>
    </footer>
  );
}
