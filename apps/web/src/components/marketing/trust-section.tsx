const logos = [
  "Nexa Group",
  "Blue Metric",
  "Giga Stack",
  "Activa Data",
  "Prompta Labs",
  "Aster BI",
  "Nova Team",
  "Atlas Academy",
];

export function TrustSection() {
  const loopedLogos = [...logos, ...logos];

  return (
    <section className="lm-card-elevated p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--ink-soft)]">
          Organizaciones que apuestan por capacitación digital
        </p>
        <span className="text-xs font-semibold text-[var(--ink-soft)]">+35 equipos activos</span>
      </div>

      <div className="lm-marquee">
        <div className="lm-marquee-track">
          {loopedLogos.map((logo, index) => (
            <div
              key={`${logo}-${index}`}
              className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-2 text-sm font-semibold text-[var(--ink-soft)]"
            >
              {logo}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
