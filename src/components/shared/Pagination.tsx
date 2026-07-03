"use client";

import { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useTranslations } from "@/providers/i18n-provider";

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

type PaginationProps = {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading?: boolean;
};

export function Pagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading = false
}: PaginationProps) {
  const selectId = useId();
  const t = useTranslations("table");

  if (totalItems <= PAGE_SIZE_OPTIONS[0]) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-neutral-200 bg-white-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-neutral-600">
        {t("showing", {
          from: from.toLocaleString(),
          to: to.toLocaleString(),
          total: totalItems.toLocaleString()
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={selectId} className="text-sm">
            {t("rowsPerPage")}
          </Label>
          <Select
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
          >
            <SelectTrigger id={selectId} className="h-9 w-20">
              <SelectValue placeholder={t("rowsPerPage")} />
            </SelectTrigger>
            <SelectContent className="w-fit min-w-20">
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("previousPage")}
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1 || isLoading}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="whitespace-nowrap text-sm font-medium text-neutral-900">
            {t("pageOf", { page: currentPage, totalPages })}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t("nextPage")}
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages || isLoading}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
