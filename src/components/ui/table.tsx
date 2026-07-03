import * as React from "react";

import { cn } from "@/utils/cn";

export function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-neutral-300 bg-white-50">
      <table
        className={cn(
          "w-full border-collapse text-start text-sm [&_tbody_tr]:bg-white-50 [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-primary-50 [&_tbody_tr:last-child_td]:border-b-0",
          className
        )}
        {...props}
      />
    </div>
  );
}

export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "border-b border-neutral-300 bg-neutral-100 px-4 py-3 text-start text-xs font-semibold uppercase text-neutral-600",
        className
      )}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        "border-b border-neutral-200 px-4 py-3 align-middle text-neutral-800",
        className
      )}
      {...props}
    />
  );
}
