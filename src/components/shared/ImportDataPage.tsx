"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, FileQuestion, LoaderCircle, Trash2 } from "lucide-react";

import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { administrativeRoles } from "@/constants/roles";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { AppShell } from "@/components/layout/AppShell";
import { useTranslations } from "@/providers/i18n-provider";
import { usePagination } from "@/hooks/usePagination";
import {
  clearImportDraft,
  loadImportDraft,
  normalizeImportKey,
  type ImportDraft,
  type ImportRow
} from "@/utils/importFile";

export type ImportField = {
  key: string;
  label: string;
  required?: boolean;
  aliases?: string[];
};

type ImportDataPageProps = {
  title: string;
  storageKey: string;
  backPath: string;
  fields: ImportField[];
  onCreate: (row: ImportRow, mapping: Record<string, string>) => Promise<void>;
};

export function ImportDataPage({
  title,
  storageKey,
  backPath,
  fields,
  onCreate
}: ImportDataPageProps) {
  const current = useCurrentUser(administrativeRoles);
  const t = useTranslations("importPage");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; column: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadedDraft = loadImportDraft(storageKey);
    setDraft(loadedDraft);
    if (!loadedDraft) {
      return;
    }

    const nextMapping = fields.reduce<Record<string, string>>((mapped, field) => {
      const acceptedKeys = [field.key, field.label, ...(field.aliases ?? [])].map(
        normalizeImportKey
      );
      const match = loadedDraft.columns.find((column) =>
        acceptedKeys.includes(normalizeImportKey(column))
      );
      mapped[field.key] = match ?? "";
      return mapped;
    }, {});
    setMapping(nextMapping);
  }, [fields, storageKey]);

  const requiredFields = useMemo(() => fields.filter((field) => field.required), [fields]);
  const missingRequiredMapping = requiredFields.some((field) => !mapping[field.key]);
  const missingRequiredValues =
    draft?.rows.some((row) =>
      requiredFields.some((field) => {
        const column = mapping[field.key];
        return !column || !row[column]?.trim();
      })
    ) ?? true;
  const canImport =
    Boolean(draft?.rows.length) && !missingRequiredMapping && !missingRequiredValues && !saving;
  const selectedCount = selectedRows.size;
  const allRowsSelected = Boolean(draft?.rows.length) && selectedCount === draft?.rows.length;
  const indexedRows = useMemo(
    () => draft?.rows.map((row, index) => ({ row, index })) ?? [],
    [draft]
  );
  const rowPagination = usePagination(indexedRows, storageKey);

  async function submitImport() {
    if (!draft || !canImport) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      for (const row of draft.rows) {
        await onCreate(row, mapping);
      }
      clearImportDraft(storageKey);
      router.push(backPath);
      router.refresh();
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : t("unableToImport"));
      setSaving(false);
    }
  }

  function mapColumn(column: string, fieldKey: string) {
    setMapping((currentMapping) => {
      const nextMapping = Object.fromEntries(
        Object.entries(currentMapping).filter(([, mappedColumn]) => mappedColumn !== column)
      );
      if (fieldKey) {
        nextMapping[fieldKey] = column;
      }
      return nextMapping;
    });
  }

  function selectAllRows(checked: boolean) {
    setSelectedRows(checked && draft ? new Set(draft.rows.map((_, index) => index)) : new Set());
  }

  function selectRow(rowIndex: number, checked: boolean) {
    setSelectedRows((currentSelected) => {
      const nextSelected = new Set(currentSelected);
      if (checked) {
        nextSelected.add(rowIndex);
      } else {
        nextSelected.delete(rowIndex);
      }
      return nextSelected;
    });
  }

  function deleteSelectedRows() {
    if (!draft || selectedRows.size === 0) {
      return;
    }
    setDraft({
      ...draft,
      rows: draft.rows.filter((_, index) => !selectedRows.has(index))
    });
    setSelectedRows(new Set());
    setEditingCell(null);
  }

  function updateCell(rowIndex: number, column: string, value: string) {
    if (!draft) {
      return;
    }
    setDraft({
      ...draft,
      rows: draft.rows.map((row, index) =>
        index === rowIndex
          ? {
              ...row,
              [column]: value
            }
          : row
      )
    });
  }

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-neutral-900">{title}</h1>
            <p className="text-sm text-neutral-600">
              {draft
                ? t("rowsFrom", { count: draft.rows.length, fileName: draft.fileName })
                : t("noImportFileLoaded")}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild type="button" variant="secondary">
              <Link href={backPath}>{tCommon("cancel")}</Link>
            </Button>
            <Button type="button" disabled={!canImport} onClick={submitImport}>
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {tCommon("addToDatabase")}
            </Button>
          </div>
        </div>

        {!draft ? (
          <EmptyState
            title={t("noFileSelected")}
            description={t("chooseCsvOrExcel")}
            action={{ label: tCommon("chooseFile"), href: backPath }}
            icon={FileQuestion}
          />
        ) : (
          <>
            {missingRequiredValues ? (
              <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">
                {t("requiredRows")}
              </div>
            ) : null}
            {error ? (
              <div className="rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">
                {error}
              </div>
            ) : null}

            <div className="space-y-3">
              <Table>
                <thead>
                  {selectedCount > 0 ? (
                    <tr>
                      <Th
                        colSpan={draft.columns.length + 2}
                        className="bg-neutral-100 normal-case text-neutral-800"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={deleteSelectedRows}
                            className="!h-fit text-danger-700 hover:bg-danger-50 hover:text-danger-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <span>{t("selected", { count: selectedCount })}</span>
                        </div>
                      </Th>
                    </tr>
                  ) : null}
                  <tr>
                    <Th className="w-12">
                      <Checkbox
                        checked={allRowsSelected}
                        onCheckedChange={(checked) => selectAllRows(checked === true)}
                        aria-label={t("selectAllRows")}
                      />
                    </Th>
                    <Th className="w-16">#</Th>
                    {draft.columns.map((column) => (
                      <Th key={column} className="min-w-48 normal-case">
                        <Select
                          value={fields.find((field) => mapping[field.key] === column)?.key ?? ""}
                          onValueChange={(fieldKey) =>
                            mapColumn(column, fieldKey === "unmapped" ? "" : fieldKey)
                          }
                        >
                          <SelectTrigger className="h-9 px-2 font-medium normal-case">
                            <SelectValue placeholder={tCommon("selectField")} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unmapped">{tCommon("selectField")}</SelectItem>
                            {fields.map((field) => (
                              <SelectItem key={field.key} value={field.key}>
                                {field.label}
                                {field.required ? " *" : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Th>
                    ))}
                  </tr>
                  <tr>
                    <Th></Th>
                    <Th></Th>
                    {draft.columns.map((column) => (
                      <Th key={column}>{column}</Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rowPagination.paginatedItems.map(({ row, index }) => (
                    <tr key={`${index}-${draft.fileName}`}>
                      <Td className="w-12">
                        <Checkbox
                          checked={selectedRows.has(index)}
                          onCheckedChange={(checked) => selectRow(index, checked === true)}
                          aria-label={t("selectRow", { row: index + 1 })}
                        />
                      </Td>
                      <Td className="font-medium">{index + 1}</Td>
                      {draft.columns.map((column) => (
                        <Td
                          key={column}
                          onDoubleClick={() => setEditingCell({ rowIndex: index, column })}
                        >
                          {editingCell?.rowIndex === index && editingCell.column === column ? (
                            <Input
                              className="h-9 px-2"
                              value={row[column]}
                              autoFocus
                              onChange={(event) => updateCell(index, column, event.target.value)}
                              onBlur={() => setEditingCell(null)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === "Escape") {
                                  setEditingCell(null);
                                }
                              }}
                            />
                          ) : (
                            row[column]
                          )}
                        </Td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination
                totalItems={draft.rows.length}
                page={rowPagination.page}
                pageSize={rowPagination.pageSize}
                onPageChange={rowPagination.setPage}
                onPageSizeChange={rowPagination.setPageSize}
              />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
