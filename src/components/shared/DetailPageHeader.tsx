import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

type DetailFact = {
  label?: string;
  value: ReactNode;
};

export function DetailPageHeader({
  title,
  facts,
  leading,
  actions,
  className
}: {
  title: string;
  facts: DetailFact[];
  leading?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  const titleFacts = facts.filter((fact) => !fact.label);
  const detailFacts = facts.filter((fact) => fact.label);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white-50 px-4 py-3",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        {leading ? <div className="shrink-0">{leading}</div> : null}
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="min-w-0 truncate text-2xl font-semibold leading-7 text-neutral-900">
              {title}
            </h1>
            {titleFacts.map((fact, index) => (
              <span key={index} className="inline-flex shrink-0 items-center">
                {fact.value}
              </span>
            ))}
          </div>
          {detailFacts.length > 0 ? (
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-neutral-600">
              {detailFacts.slice(0, 3).map((fact, index) => (
                <span key={index} className="inline-flex items-center gap-1.5">
                  <span>{fact.label}:</span>
                  <span className="font-medium text-neutral-800">{fact.value}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
