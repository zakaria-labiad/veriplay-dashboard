"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { Check } from "lucide-react";
import { useTranslations } from "@/providers/i18n-provider";

export function AttendanceSuccessAnimation({ label }: { label: string }) {
  const t = useTranslations("attendance.confirm");
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!rootRef.current) {
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        ".attendance-success-mark",
        { scale: 0.4, rotate: -16, opacity: 0 },
        { scale: 1, rotate: 0, opacity: 1, duration: 0.45, ease: "back.out(1.8)" }
      );
      gsap.fromTo(
        ".attendance-success-copy",
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, delay: 0.12, ease: "power2.out" }
      );
    }, rootRef);

    return () => context.revert();
  }, [label]);

  return (
    <div
      ref={rootRef}
      className="rounded-md border border-success-100 bg-success-50 px-4 py-5 text-center"
      role="status"
    >
      <div className="attendance-success-mark mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-600 text-white-50 shadow-sm">
        <Check className="h-6 w-6" />
      </div>
      <div className="attendance-success-copy mt-3">
        <p className="text-sm font-semibold text-success-800">
          {t("confirmed", { stepLabel: label })}
        </p>
        <p className="mt-1 text-xs text-success-700">{t("waitNextCheckpoint")}</p>
      </div>
    </div>
  );
}
