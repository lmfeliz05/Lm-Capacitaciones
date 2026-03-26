"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { saveSession } from "@/lib/auth-client";
import { loginRequest } from "@/lib/api-client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await loginRequest({ email, password });
      saveSession(response);
      router.push("/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo iniciar sesion.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="lm-card mx-auto w-full max-w-md p-7 md:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Acceso</p>
        <h1 className="mt-2 font-[var(--font-sora)] text-3xl">Bienvenido de vuelta</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Inicia sesion para continuar construyendo o tomando tus capacitaciones.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="email" className="lm-label">
            Correo electronico
          </label>
          <input
            id="email"
            type="email"
            className="lm-input"
            placeholder="tu-correo@empresa.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="password" className="lm-label">
            Contrasena
          </label>
          <input
            id="password"
            type="password"
            className="lm-input"
            placeholder="Minimo 8 caracteres"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
      </div>

      {error ? (
        <p className="mt-4 rounded-lg border border-[color:var(--danger)]/30 bg-[color:var(--danger)]/6 px-3 py-2 text-sm font-semibold text-[color:var(--danger)]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="lm-btn lm-btn-primary mt-5 w-full px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Validando..." : "Ingresar"}
      </button>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href="/recuperar" className="font-semibold text-[var(--brand)] hover:underline">
          Olvide mi contrasena
        </Link>
        <Link href="/registro" className="font-semibold text-[var(--ink-soft)] hover:text-[var(--brand)]">
          Crear cuenta
        </Link>
      </div>
    </form>
  );
}
