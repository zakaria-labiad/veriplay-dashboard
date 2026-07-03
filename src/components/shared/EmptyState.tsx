import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type EmptyStateAction =
  | { label: string; href: string; onClick?: never }
  | { label: string; onClick: () => void; href?: never };

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
  className
}: {
  title: string;
  description?: string;
  action?: EmptyStateAction;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[calc(100vh-14rem)] w-full flex-col items-center justify-center p-8 text-center",
        className
      )}
    >
      <div className="relative mb-4 flex h-20 w-20 items-center justify-center">
        <span className="absolute left-2 top-5 h-2 w-2 rounded-full bg-info-200" />
        <span className="absolute right-3 top-2 h-1.5 w-1.5 rounded-full bg-primary-200" />
        <span className="absolute bottom-3 right-0 h-3 w-3 rounded-full bg-info-100" />
        <span className="absolute bottom-4 left-0 h-2.5 w-2.5 rounded-full border border-primary-300" />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <Icon className="h-8 w-8" strokeWidth={1.8} />
        </div>
      </div>
      <div className="text-base font-semibold text-neutral-900">{title}</div>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-neutral-600">{description}</p>
      ) : null}
      {action ? (
        action.href ? (
          <Button asChild className="mt-4" variant="secondary">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        ) : (
          <Button className="mt-4" variant="secondary" onClick={action.onClick}>
            {action.label}
          </Button>
        )
      ) : null}
    </div>
  );
}
