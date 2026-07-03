"use client";

import { Download, Filter, LoaderCircle, RefreshCw, Search, Upload } from "lucide-react";
import type { ChangeEvent, ReactNode } from "react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";
import Title from "@/components/shared/Title";
import { useTranslations } from "@/providers/i18n-provider";

type TablePageHeaderProps = {
  title: string;
  searchValue: string;
  searchPlaceholder?: string;
  onSearchChange: (value: string) => void;
  primaryAction?: ReactNode;
  filterContent?: ReactNode;
  filterDisabled?: boolean;
  importDisabled?: boolean;
  importLoading?: boolean;
  exportDisabled?: boolean;
  refreshDisabled?: boolean;
  importAccept?: string;
  onFilter?: () => void;
  onImport?: () => void;
  onImportFile?: (file: File) => void;
  onExport?: () => void;
  onRefresh?: () => void;
  hideControlsOnMobile?: boolean;
  className?: string;
  titleClassName?: string;
};

export function TablePageHeader({
  title,
  searchValue,
  searchPlaceholder,
  onSearchChange,
  primaryAction,
  filterContent,
  filterDisabled = true,
  importDisabled = true,
  importLoading = false,
  exportDisabled = true,
  refreshDisabled = false,
  importAccept = ".csv,.xlsx",
  onFilter,
  onImport,
  onImportFile,
  onExport,
  onRefresh,
  hideControlsOnMobile = false,
  className,
  titleClassName
}: TablePageHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = useTranslations("table");
  const tCommon = useTranslations("common");

  function handleImportClick() {
    if (onImportFile) {
      fileInputRef.current?.click();
      return;
    }
    onImport?.();
  }

  function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      onImportFile?.(file);
    }
  }

  return (
    <div className={cn("space-y-3", className)}>
      <Title title={title} titleClassName={titleClassName} />
      <div
        className={cn(
          "flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between",
          hideControlsOnMobile && "hidden md:flex"
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <Input
              aria-label={t("searchAria", { title })}
              className="pl-9"
              placeholder={searchPlaceholder ?? tCommon("search")}
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </div>
          {filterContent ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={filterDisabled}
                  aria-label={t("filterAria", { title })}
                >
                  <Filter className="h-4 w-4" />
                  {tCommon("filters")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80 p-3">
                {filterContent}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={onFilter}
              disabled={filterDisabled}
              aria-label={t("filterAria", { title })}
            >
              <Filter className="h-4 w-4" />
              {tCommon("filters")}
            </Button>
          )}
          {onRefresh ? (
            <Button
              type="button"
              variant="secondary"
              size="input"
              onClick={onRefresh}
              disabled={refreshDisabled}
              aria-label={t("refreshAria", { title })}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          {onImportFile ? (
            <Input
              ref={fileInputRef}
              type="file"
              accept={importAccept}
              className="hidden"
              onChange={handleImportFile}
            />
          ) : null}
          {onImport || onImportFile ? (
            <Button
              type="button"
              variant="secondary"
              onClick={handleImportClick}
              disabled={importDisabled || importLoading}
              aria-label={t("importAria", { title })}
            >
              {importLoading ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {importLoading ? tCommon("preparing") : tCommon("import")}
            </Button>
          ) : null}
          {onExport ? (
            <Button
              type="button"
              variant="secondary"
              onClick={onExport}
              disabled={exportDisabled}
              aria-label={t("exportAria", { title })}
            >
              <Upload className="h-4 w-4" />
              {tCommon("export")}
            </Button>
          ) : null}
          {primaryAction}
        </div>
      </div>
    </div>
  );
}
