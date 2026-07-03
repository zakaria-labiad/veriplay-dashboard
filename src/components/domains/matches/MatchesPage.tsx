"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { administrativeRoles } from "@/constants/roles";
import { MatchFilters, type MatchFilterState } from "@/components/domains/matches/MatchFilters";
import { MatchForm } from "@/components/domains/matches/MatchForm";
import { MatchTable } from "@/components/domains/matches/MatchTable";
import { matchesApi } from "@/api/matches/matches.api";
import type { MatchSortField } from "@/types/matches.types";
import { usersApi } from "@/api/users/users.api";
import { AppShell } from "@/components/layout/AppShell";
import { CsvTablePageHeader } from "@/components/shared/CsvTablePageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { SortState } from "@/components/shared/SortableHeader";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { routes } from "@/constants/routes";
import { notifyAlert } from "@/lib/alerts";
import { reportMonitoringError } from "@/lib/monitoring";
import { useTranslations } from "@/providers/i18n-provider";
import { toMatchExportRow } from "@/utils/exportRows";
import { parseImportFile, saveImportDraft } from "@/utils/importFile";
import { isValidDisplayDate, toApiDate } from "@/utils/date";

export function MatchesPage() {
  const current = useCurrentUser(administrativeRoles);
  const router = useRouter();
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<MatchFilterState>({});
  const [sort, setSort] = useState<SortState<MatchSortField>>(null);
  const matches = useAsyncData(
    useCallback(
      () =>
        matchesApi.list({
          search,
          ...filters,
          date_from:
            filters.date_from && isValidDisplayDate(filters.date_from)
              ? toApiDate(filters.date_from)
              : undefined,
          date_to:
            filters.date_to && isValidDisplayDate(filters.date_to)
              ? toApiDate(filters.date_to)
              : undefined,
          sort_by: sort?.field,
          sort_dir: sort?.direction
        }),
      [filters, search, sort]
    )
  );
  const users = useAsyncData(useCallback(() => usersApi.list({ role_name: "Manager" }), []));
  const managers = useMemo(
    () => users.data?.filter((user) => user.role.name === "Manager") ?? [],
    [users.data]
  );
  const [open, setOpen] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null);
  const [importing, setImporting] = useState(false);
  const skeletonColumns = [
    { label: tMatches("opponent"), className: "w-[22%]", skeletonClassName: "max-w-44" },
    { label: tMatches("dateAndTime"), className: "w-[25%]", skeletonClassName: "max-w-40" },
    { label: tMatches("manager"), className: "w-[23%]", skeletonClassName: "max-w-40" },
    { label: tMatches("players"), className: "w-[10%]", skeletonClassName: "max-w-12" },
    { label: tMatches("status"), className: "w-[14%]", skeletonClassName: "max-w-24" },
    { className: "w-12", cellClassName: "px-2", skeletonClassName: "ml-auto h-8 w-8 rounded-md" }
  ];
  const editingMatch = matches.data?.find((match) => match.id === editingMatchId);
  const filteredMatches = matches.data;
  const matchPagination = usePagination(
    filteredMatches ?? [],
    `${search}:${JSON.stringify(filters)}:${sort?.field ?? ""}:${sort?.direction ?? ""}`
  );

  async function importFile(file: File) {
    setImporting(true);
    try {
      const draft = await parseImportFile(file);
      saveImportDraft("match-import", draft);
      router.push(routes.matchImport);
    } catch (importError) {
      const message = importError instanceof Error ? importError.message : tCommon("importReadError");
      notifyAlert({ title: tCommon("importReadError"), description: message, variant: "error" });
      reportMonitoringError(importError, { source: "matches_import" });
      setImporting(false);
    }
  }

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      <div className="space-y-3">
        <div>
          <Dialog
            open={open}
            onOpenChange={(isOpen) => {
              setOpen(isOpen);
              if (!isOpen) {
                setEditingMatchId(null);
              }
            }}
          >
            <CsvTablePageHeader
              title={tMatches("title")}
              searchValue={search}
              searchPlaceholder={tMatches("search")}
              onSearchChange={setSearch}
              exportFilename="matches-export.csv"
              exportRows={filteredMatches?.map(toMatchExportRow)}
              importDisabled={importing}
              importLoading={importing}
              refreshDisabled={matches.loading}
              onImportFile={importFile}
              onRefresh={matches.reload}
              filterDisabled={false}
              filterContent={
                <MatchFilters
                  value={filters}
                  managers={managers}
                  includeDate
                  includeManager
                  onChange={setFilters}
                />
              }
              primaryAction={
                <DialogTrigger asChild>
                <Button onClick={() => setEditingMatchId(null)}>
                    <Plus className="h-4 w-4" /> {tMatches("add")}
                </Button>
                </DialogTrigger>
              }
            />
            <DialogContent className="max-w-3xl">
              <DialogTitle>
                {editingMatch ? tMatches("editTitle") : tMatches("createTitle")}
              </DialogTitle>
              <div className="mt-4">
                <MatchForm
                  managers={managers}
                  match={editingMatch}
                  onSaved={() => {
                    setOpen(false);
                    setEditingMatchId(null);
                    matches.reload();
                  }}
                />
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <div>
          {matches.error ? (
            <ErrorState
              title={tMatches("unableToLoad")}
              description={matches.error}
              onRetry={matches.reload}
            />
          ) : matches.loading ? (
            <TableSkeleton columns={skeletonColumns} rows={6} />
          ) : filteredMatches ? (
            filteredMatches.length ? (
              <div className="space-y-3">
                <MatchTable
                  matches={matchPagination.paginatedItems}
                  basePath={routes.matches}
                  sort={sort}
                  onSortChange={setSort}
                  onEdit={(match) => {
                    setEditingMatchId(match.id);
                    setOpen(true);
                  }}
                  onDeleted={matches.reload}
                />
                <Pagination
                  totalItems={filteredMatches.length}
                  page={matchPagination.page}
                  pageSize={matchPagination.pageSize}
                  onPageChange={matchPagination.setPage}
                  onPageSizeChange={matchPagination.setPageSize}
                />
              </div>
            ) : (
              <MatchTable
                matches={filteredMatches}
                basePath={routes.matches}
                emptyDescription={search ? tMatches("tryDifferentSearch") : undefined}
                emptyAction={
                  search ? undefined : { label: tMatches("createAction"), onClick: () => setOpen(true) }
                }
                sort={sort}
                onSortChange={setSort}
              />
            )
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
