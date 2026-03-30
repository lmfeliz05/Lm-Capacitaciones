"use client";

import { FormEvent, useState } from "react";

export function SettingsPanel() {
  const [saved, setSaved] = useState(false);

  const onSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(true);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr,0.8fr]">
      <form onSubmit={onSave} className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Configuración de cuenta</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Ajusta datos del perfil y preferencias base de notificaciones.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="setting-name" className="lm-label">
              Nombre visible
            </label>
            <input id="setting-name" className="lm-input" defaultValue="Luis Martinez" />
          </div>
          <div>
            <label htmlFor="setting-email" className="lm-label">
              Correo principal
            </label>
            <input
              id="setting-email"
              type="email"
              className="lm-input"
              defaultValue="contacto@lmcapacitaciones.com"
            />
          </div>
          <div>
            <label htmlFor="setting-brand" className="lm-label">
              Nombre de marca
            </label>
            <input id="setting-brand" className="lm-input" defaultValue="LM Capacitaciones" />
          </div>
          <div>
            <label htmlFor="setting-lang" className="lm-label">
              Idioma principal
            </label>
            <select id="setting-lang" className="lm-input" defaultValue="es">
              <option value="es">Español</option>
              <option value="en">Inglés</option>
            </select>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <label className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink-soft)]">
            <input type="checkbox" defaultChecked />
            Recibir resumen semanal de rendimiento
          </label>
          <label className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm font-semibold text-[var(--ink-soft)]">
            <input type="checkbox" defaultChecked />
            Notificaciones de nuevas inscripciones
          </label>
        </div>

        <button type="submit" className="lm-btn lm-btn-primary mt-6 px-5 py-3 text-sm">
          Guardar cambios
        </button>

        {saved ? (
          <p className="mt-4 rounded-lg border border-[color:var(--success)]/30 bg-[color:var(--success)]/8 px-3 py-2 text-sm font-semibold text-[color:var(--success)]">
            Configuración actualizada en esta maqueta inicial.
          </p>
        ) : null}
      </form>

      <aside className="space-y-4">
        <article className="lm-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Estado del plan
          </p>
          <p className="mt-2 font-[var(--font-sora)] text-2xl">Starter</p>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">Hasta 5 cursos publicados.</p>
        </article>
        <article className="lm-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            Seguridad
          </p>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            Se activará 2FA y gestión de sesiones como parte del hardening del MVP.
          </p>
        </article>
      </aside>
    </div>
  );
}
