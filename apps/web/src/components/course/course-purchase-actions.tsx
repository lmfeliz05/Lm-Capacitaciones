"use client";

import Link from "next/link";
import { useState } from "react";
import { createCheckoutRequest, enrollInCourseRequest } from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-client";

type CoursePurchaseActionsProps = {
  courseId: string;
  priceCents: number;
  currency: string;
};

export function CoursePurchaseActions({ courseId, priceCents, currency }: CoursePurchaseActionsProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const isFreeCourse = priceCents <= 0;

  const onPurchase = async () => {
    const token = getAccessToken();
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setIsProcessing(true);
    setMessage(null);
    try {
      if (isFreeCourse) {
        await enrollInCourseRequest(courseId);
        setMessage("Inscripción completada. Ya puedes iniciar el curso.");
      } else {
        const checkout = await createCheckoutRequest({
          courseId,
          provider: "demo",
          autoConfirm: true,
        });

        if (checkout.alreadyPurchased) {
          setMessage("Ya tenías acceso a este curso.");
        } else {
          setMessage("Pago demo completado y acceso habilitado.");
        }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo completar la acción.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void onPurchase()}
          disabled={isProcessing}
          className="lm-btn lm-btn-primary px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isProcessing
            ? "Procesando..."
            : isFreeCourse
              ? "Inscribirme gratis"
              : `Comprar por ${(priceCents / 100).toFixed(0)} ${currency}`}
        </button>
        <Link href="/login" className="lm-btn lm-btn-secondary px-5 py-3 text-sm">
          Probar con cuenta demo
        </Link>
      </div>

      {message ? (
        <p className="mt-3 text-xs font-semibold text-[var(--brand)]">
          {message}{" "}
          <Link href="/dashboard" className="underline">
            Ir a mi panel
          </Link>
        </p>
      ) : null}
    </div>
  );
}
