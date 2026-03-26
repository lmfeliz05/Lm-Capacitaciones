import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Registro",
};

export default function RegistroPage() {
  return (
    <section className="py-10 md:py-14">
      <div className="lm-container">
        <RegisterForm />
      </div>
    </section>
  );
}
