import type { Metadata } from "next";
import { SettingsPanel } from "@/components/settings/settings-panel";

export const metadata: Metadata = {
  title: "Configuración",
};

export default function ConfiguracionPage() {
  return (
    <section className="py-8 md:py-10">
      <div className="lm-container">
        <SettingsPanel />
      </div>
    </section>
  );
}
