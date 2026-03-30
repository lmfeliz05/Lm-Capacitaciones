import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Registro",
};

export default function RegistroPage() {
  return (
    <section className="py-10 md:py-14">
      <div className="lm-container">
        <AuthShell
          title="Crea tu espacio de capacitación"
          subtitle="Activa tu cuenta para crear academias internas, vender cursos o iniciar tu ruta de aprendizaje."
          featureList={[
            "Publica cursos con videos, recursos y evaluación continua.",
            "Administra usuarios, categorías y moderación editorial.",
            "Mide ventas y avance académico con reportes admin.",
          ]}
        >
          <RegisterForm />
        </AuthShell>
      </div>
    </section>
  );
}
