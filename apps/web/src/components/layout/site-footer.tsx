import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--surface)]/95">
      <div className="lm-container flex flex-col gap-5 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-[var(--font-sora)] text-lg">LM Capacitaciones</p>
          <p className="text-sm text-[var(--ink-soft)]">
            Proyecto inicial de plataforma educativa profesional.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm font-semibold text-[var(--ink-soft)]">
          <Link href="/catalogo" className="hover:text-[var(--brand)]">
            Catalogo
          </Link>
          <Link href="/login" className="hover:text-[var(--brand)]">
            Login
          </Link>
          <Link href="/configuracion" className="hover:text-[var(--brand)]">
            Configuracion
          </Link>
        </div>
      </div>
    </footer>
  );
}
