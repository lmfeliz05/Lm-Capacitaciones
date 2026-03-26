import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-20">
      <div className="lm-container">
        <article className="lm-card mx-auto max-w-xl p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
            Recurso no encontrado
          </p>
          <h1 className="mt-2 font-[var(--font-sora)] text-3xl">La pagina no existe</h1>
          <p className="mt-3 text-sm text-[var(--ink-soft)]">
            Puede que el enlace este desactualizado o el contenido aun no haya sido publicado.
          </p>
          <Link href="/" className="lm-btn lm-btn-primary mt-6 inline-flex px-4 py-2 text-sm">
            Volver al inicio
          </Link>
        </article>
      </div>
    </section>
  );
}
