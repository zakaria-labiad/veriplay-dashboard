import type { ReactNode } from "react";

export function TabContentLayout({
  title,
  description,
  right,
  children
}: {
  title?: ReactNode;
  description?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}) {
  const hasHeader = title != null || description != null || right != null;

  return (
    <div className="space-y-3">
      {hasHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {title != null ? <h2 className="text-lg font-semibold">{title}</h2> : null}
            {description != null ? <p className="text-sm text-neutral-600">{description}</p> : null}
          </div>
          {right}
        </div>
      ) : null}
      {children}
    </div>
  );
}
