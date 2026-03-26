"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearSession, getStoredUser, type SessionUser } from "@/lib/auth-client";
import { meRequest } from "@/lib/api-client";

export function DashboardOverview() {
  const [user, setUser] = useState<SessionUser | null>(() => getStoredUser());
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "guest">(() =>
    getStoredUser() ? "loading" : "guest",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "loading" || !user) {
      return;
    }

    void meRequest()
      .then((me) => {
        setUser({
          sub: me.sub,
          email: me.email,
          fullName: me.fullName,
          roles: me.roles,
        });
        setStatus("ready");
      })
      .catch((requestError) => {
        setError(requestError instanceof Error ? requestError.message : "Sesion invalida.");
        setStatus("error");
      });
  }, [status, user]);

  if (status === "loading") {
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando panel...</p>;
  }

  if (status === "guest") {
    return (
      <div className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-2xl">Tu panel esta listo</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Inicia sesion para ver avances, cursos activos y progreso.
        </p>
        <div className="mt-4 flex gap-3">
          <Link href="/login" className="lm-btn lm-btn-primary px-4 py-2 text-sm">
            Iniciar sesion
          </Link>
          <Link href="/registro" className="lm-btn lm-btn-secondary px-4 py-2 text-sm">
            Crear cuenta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
              Dashboard principal
            </p>
            <h1 className="mt-2 font-[var(--font-sora)] text-3xl">{user?.fullName}</h1>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearSession();
              window.location.href = "/login";
            }}
            className="lm-btn lm-btn-secondary px-4 py-2 text-sm"
          >
            Cerrar sesion
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {user?.roles.map((role) => (
            <span key={role} className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
              Rol: {role}
            </span>
          ))}
        </div>

        {status === "error" ? (
          <p className="mt-4 rounded-lg border border-[color:var(--danger)]/30 bg-[color:var(--danger)]/6 px-3 py-2 text-sm font-semibold text-[color:var(--danger)]">
            {error}
          </p>
        ) : null}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="lm-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Cursos activos
          </p>
          <p className="mt-2 font-[var(--font-sora)] text-3xl">3</p>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Ruta de aprendizaje en progreso.</p>
        </article>
        <article className="lm-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Avance promedio
          </p>
          <p className="mt-2 font-[var(--font-sora)] text-3xl">48%</p>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Incremento de +12% vs semana anterior.</p>
        </article>
        <article className="lm-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Certificados
          </p>
          <p className="mt-2 font-[var(--font-sora)] text-3xl">1</p>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Listo para descarga.</p>
        </article>
      </section>
    </div>
  );
}
