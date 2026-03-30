"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { saveSession } from "@/lib/auth-client";
import { registerRequest } from "@/lib/api-client";

type RoleOption = "instructor" | "alumno";

const roleOptions: Array<{
  value: RoleOption;
  label: string;
  description: string;
}> = [
  {
    value: "instructor",
    label: "Instructor",
    description: "Crear y publicar cursos con capítulos, videos y recursos.",
  },
  {
    value: "alumno",
    label: "Alumno",
    description: "Inscribirte en cursos y seguir tu progreso de aprendizaje.",
  },
];

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleOption>("instructor");
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const roleMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!roleMenuRef.current) {
        return;
      }
      if (!roleMenuRef.current.contains(event.target as Node)) {
        setIsRoleMenuOpen(false);
      }
    };

    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const selectedRole = roleOptions.find((option) => option.value === role) ?? roleOptions[0];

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
    <form onSubmit={onSubmit} className="lm-card-elevated w-full p-7 md:p-8">
      <div className="mb-6">
        <p className="lm-kicker">Registro</p>
        <h1 className="mt-3 font-[var(--font-sora)] text-3xl">Crea tu cuenta en LM Capacitaciones</h1>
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
            Correo electrónico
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
          <label className="lm-label">
            Tipo de cuenta
          </label>
          <div ref={roleMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsRoleMenuOpen((value) => !value)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-left transition hover:border-[var(--brand)]"
              aria-haspopup="listbox"
              aria-expanded={isRoleMenuOpen}
            >
              <span>
                <p className="text-sm font-semibold">{selectedRole.label}</p>
                <p className="mt-0.5 text-xs text-[var(--ink-soft)]">{selectedRole.description}</p>
              </span>
              <svg
                viewBox="0 0 24 24"
                className={`h-4 w-4 text-[var(--ink-soft)] transition ${isRoleMenuOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {isRoleMenuOpen ? (
              <div
                role="listbox"
                className="absolute z-40 mt-2 w-full overflow-hidden rounded-xl border border-[var(--line)] bg-[linear-gradient(170deg,#ffffff,#f4f9ff)] shadow-[0_22px_40px_-28px_rgba(9,22,38,0.8)]"
              >
                {roleOptions.map((option) => {
                  const isSelected = role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setRole(option.value);
                        setIsRoleMenuOpen(false);
                      }}
                      className={`block w-full border-b border-[var(--line)]/70 px-3 py-2 text-left last:border-b-0 transition ${
                        isSelected
                          ? "bg-[var(--brand-soft)]"
                          : "bg-transparent hover:bg-[var(--surface-soft)]"
                      }`}
                    >
                      <p className="text-sm font-semibold">{option.label}</p>
                      <p className="mt-0.5 text-xs text-[var(--ink-soft)]">{option.description}</p>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="password" className="lm-label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            className="lm-input"
            placeholder="Mínimo 8 caracteres, incluye letras y números"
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
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-[var(--brand)] hover:underline">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
