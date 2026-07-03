"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Table, Td, Th } from "@/components/ui/table";
import { useTranslations } from "@/providers/i18n-provider";
import { cn } from "@/utils/cn";

type TableSkeletonColumn = {
  label?: string;
  className?: string;
  cellClassName?: string;
  skeletonClassName?: string;
};

export function TableSkeleton({
  columns,
  rows = 6,
  className,
  tableClassName = "table-fixed"
}: {
  columns: TableSkeletonColumn[];
  rows?: number;
  className?: string;
  tableClassName?: string;
}) {
  const t = useTranslations("common");

  return (
    <div className={className} role="status" aria-label={t("loadingTable")}>
      <Table className={tableClassName}>
        <colgroup>
          {columns.map((column, index) => (
            <col key={index} className={column.className} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <Th key={index}>
                {column.label ? column.label : <span className="sr-only">{t("actions")}</span>}
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <tr key={rowIndex}>
              {columns.map((column, columnIndex) => (
                <Td key={columnIndex} className={cn("h-[53px]", column.cellClassName)}>
                  <Skeleton className={cn("h-4 w-full", column.skeletonClassName)} />
                </Td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
      <span className="sr-only">{t("loadingTableData")}</span>
    </div>
  );
}
