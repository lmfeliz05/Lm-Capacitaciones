import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Login",
};

export default function LoginPage() {
  return (
    <section className="py-10 md:py-14">
      <div className="lm-container">
        <LoginForm />
      </div>
    </section>
  );
}
