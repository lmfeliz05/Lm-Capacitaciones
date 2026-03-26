"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { saveSession } from "@/lib/auth-client";
import { registerRequest } from "@/lib/api-client";

type RoleOption = "admin" | "instructor" | "alumno";

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleOption>("instructor");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await registerRequest({
        fullName,
        email,
        password,
        role,
      });
      saveSession(response);
      router.push("/dashboard");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo registrar la cuenta.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="lm-card mx-auto w-full max-w-xl p-7 md:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Registro</p>
        <h1 className="mt-2 font-[var(--font-sora)] text-3xl">Crea tu cuenta en LM Capacitaciones</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Activa tu perfil para publicar cursos o comenzar tu ruta de aprendizaje.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="fullName" className="lm-label">
            Nombre completo
          </label>
          <input
            id="fullName"
            className="lm-input"
            placeholder="Ej. Luis Martinez"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="email" className="lm-label">
            Correo electronico
          </label>
          <input
            id="email"
            type="email"
            className="lm-input"
            placeholder="nombre@empresa.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="role" className="lm-label">
            Tipo de cuenta
          </label>
          <select
            id="role"
            className="lm-input"
            value={role}
            onChange={(event) => setRole(event.target.value as RoleOption)}
          >
            <option value="instructor">Instructor</option>
            <option value="alumno">Alumno</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="password" className="lm-label">
            Contrasena
          </label>
          <input
            id="password"
            type="password"
            className="lm-input"
            placeholder="Minimo 8 caracteres, incluye letras y numeros"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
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
        {isSubmitting ? "Creando cuenta..." : "Crear mi cuenta"}
      </button>

      <p className="mt-4 text-sm text-[var(--ink-soft)]">
        Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-[var(--brand)] hover:underline">
          Iniciar sesion
        </Link>
      </p>
    </form>
  );
}
