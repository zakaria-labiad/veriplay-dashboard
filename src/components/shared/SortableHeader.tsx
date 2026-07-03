import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Th } from "@/components/ui/table";

export type SortDirection = "asc" | "desc";

export type SortState<TField extends string> = {
  field: TField;
  direction: SortDirection;
} | null;

export function nextSort<TField extends string>(
  current: SortState<TField>,
  field: TField
): SortState<TField> {
  if (!current || current.field !== field) {
    return { field, direction: "asc" };
  }
  if (current.direction === "asc") {
    return { field, direction: "desc" };
  }
  return null;
}

export function SortableHeader<TField extends string>({
  label,
  field,
  sort,
  onSortChange
}: {
  label: string;
  field: TField;
  sort: SortState<TField>;
  onSortChange?: (sort: SortState<TField>) => void;
}) {
  const active = sort?.field === field ? sort.direction : null;
  const Icon = active === "asc" ? ArrowUp : active === "desc" ? ArrowDown : ChevronsUpDown;

  return (
    <Th>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ms-3 h-7 px-2 text-start text-xs uppercase text-neutral-600"
        onClick={() => onSortChange?.(nextSort(sort, field))}
      >
        {label}
        <Icon className="h-3.5 w-3.5" />
      </Button>
    </Th>
  );
}
