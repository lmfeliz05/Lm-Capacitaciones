"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export function RecoverForm() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitted(true);
  };

  return (
    <form onSubmit={onSubmit} className="lm-card mx-auto w-full max-w-md p-7 md:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
          Recuperación
        </p>
        <h1 className="mt-2 font-[var(--font-sora)] text-3xl">Recupera tu acceso</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Te enviaremos una guía para restablecer tu contraseña.
        </p>
      </div>

      <label htmlFor="recover-email" className="lm-label">
        Correo de tu cuenta
      </label>
      <input
        id="recover-email"
        type="email"
        className="lm-input"
        placeholder="tu-correo@empresa.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />

      <button type="submit" className="lm-btn lm-btn-primary mt-5 w-full px-4 py-3 text-sm">
        Enviar instrucciones
      </button>

      {isSubmitted ? (
        <p className="mt-4 rounded-lg border border-[color:var(--success)]/30 bg-[color:var(--success)]/8 px-3 py-2 text-sm font-semibold text-[color:var(--success)]">
          Solicitud registrada. Este módulo se integrará con email transaccional en el siguiente ciclo.
        </p>
      ) : null}

      <Link href="/login" className="mt-4 inline-flex text-sm font-semibold text-[var(--brand)] hover:underline">
        Volver al login
      </Link>
    </form>
  );
}
