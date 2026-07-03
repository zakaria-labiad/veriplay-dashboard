import type { ReactNode } from "react";

import { TablePageHeader } from "@/components/shared/TablePageHeader";
import { downloadCsv, type CsvRow } from "@/utils/csvExport";

type CsvTablePageHeaderProps = {
  title: string;
  searchValue: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  exportFilename?: string;
  exportRows?: CsvRow[];
  primaryAction?: ReactNode;
  filterContent?: ReactNode;
  filterDisabled?: boolean;
  importDisabled?: boolean;
  importLoading?: boolean;
  refreshDisabled?: boolean;
  importAccept?: string;
  onFilter?: () => void;
  onImport?: () => void;
  onImportFile?: (file: File) => void;
  onRefresh?: () => void;
  hideControlsOnMobile?: boolean;
  className?: string;
  titleClassName?: string;
};

export function CsvTablePageHeader({
  exportFilename,
  exportRows,
  ...props
}: CsvTablePageHeaderProps) {
  return (
    <TablePageHeader
      {...props}
      exportDisabled={!exportRows}
      onExport={exportFilename ? () => downloadCsv(exportFilename, exportRows ?? []) : undefined}
    />
  );
}
