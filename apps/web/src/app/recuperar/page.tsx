import type { Metadata } from "next";
import { RecoverForm } from "@/components/auth/recover-form";

export const metadata: Metadata = {
  title: "Recuperar cuenta",
};

export default function RecuperarPage() {
  return (
    <section className="py-10 md:py-14">
      <div className="lm-container">
        <RecoverForm />
      </div>
    </section>
  );
}
