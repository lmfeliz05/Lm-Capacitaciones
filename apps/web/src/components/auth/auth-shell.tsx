type AuthShellProps = {
  title: string;
  subtitle: string;
  featureList: string[];
  children: React.ReactNode;
};

export function AuthShell({ title, subtitle, featureList, children }: AuthShellProps) {
  return (
    <div className="lm-auth-shell">
      <aside className="lm-auth-aside">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-white/70">
          LM Capacitaciones
        </p>
        <h1 className="mt-3 font-[var(--font-sora)] text-3xl leading-tight">{title}</h1>
        <p className="mt-3 text-sm leading-7 text-white/80">{subtitle}</p>
        <div className="mt-5 space-y-2">
          {featureList.map((item, index) => (
            <p
              key={item}
              className={`lm-auth-feature text-sm text-white/85 lm-reveal ${
                index === 1 ? "lm-reveal-delay-1" : index === 2 ? "lm-reveal-delay-2" : ""
              }`}
            >
              {item}
            </p>
          ))}
        </div>
      </aside>

      <div className="flex items-center">{children}</div>
    </div>
  );
}
