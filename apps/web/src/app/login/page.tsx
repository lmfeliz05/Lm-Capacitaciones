import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Iniciar Sesión",
};

export default function LoginPage() {
  return (
    <section className="py-10 md:py-14">
      <div className="lm-container">
        <AuthShell
          title="Accede y continúa tu progreso"
          subtitle="Gestiona cursos, revisa avances y publica contenido con una experiencia centrada en productividad."
          featureList={[
            "Sesión segura para roles admin, instructor y alumno.",
            "Panel de compras, progreso y certificados.",
            "Flujo listo para operar clases online por capítulos.",
          ]}
        >
          <LoginForm />
        </AuthShell>
      </div>
    </section>
  );
}
