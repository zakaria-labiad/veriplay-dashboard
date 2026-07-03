"use client";

import { FormEvent, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ClipboardList, Eye, Plus, Trash2, Users } from "lucide-react";

import { AttendanceStatusBadge } from "@/components/domains/matches/AttendanceStatusBadge";
import { UserFilters } from "@/components/domains/users/UserFilters";
import { matchesApi } from "@/api/matches/matches.api";
import { attendanceApi } from "@/api/attendance/attendance.api";
import { usersApi } from "@/api/users/users.api";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { DetailsTab } from "@/components/shared/DetailsTab";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { TabContentLayout } from "@/components/shared/TabContentLayout";
import { TablePageHeader } from "@/components/shared/TablePageHeader";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { routes } from "@/constants/routes";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord, AttendanceSummary, ReviewStatus } from "@/types/attendance.types";
import type { Match } from "@/types/matches.types";
import type { User } from "@/types/users.types";
import { formatDate, formatDateTime, formatMatchTimeRange } from "@/utils/date";

type AttendanceFilter = "all" | "attended" | "needs-review" | "not-attended";
type ConfirmationDataKey = "QR" | "GPS" | "Photo";

export function MatchDetailsTabs({
  match,
  canAssignPlayers = false,
  canReviewAttendance = false,
  showAttendanceTab = true,
  onAssigned,
  onRefresh
}: {
  match: Match;
  canAssignPlayers?: boolean;
  canReviewAttendance?: boolean;
  showAttendanceTab?: boolean;
  onAssigned?: () => void;
  onRefresh?: () => void;
}) {
  const tCommon = useTranslations("common");
  const tNavigation = useTranslations("navigation");
  const tAttendance = useTranslations("attendance");
  const tMatches = useTranslations("matches");
  const loadAttendance = useCallback(
    () => (showAttendanceTab ? attendanceApi.listForMatch(match.id) : Promise.resolve([])),
    [match.id, showAttendanceTab]
  );
  const attendance = useAsyncData(loadAttendance);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") ?? "overview";
  const availableTabs = showAttendanceTab
    ? ["overview", "players", "attendance"]
    : ["overview", "players"];
  const activeTab = availableTabs.includes(requestedTab) ? requestedTab : "overview";
  const [attendanceSearch, setAttendanceSearch] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceFilter>("all");
  const attendanceRecords = useMemo(
    () =>
      (attendance.data ?? []).flatMap((row) =>
        [row.start, row.middle, row.end].filter(
          (record): record is AttendanceRecord => record !== null
        )
      ),
    [attendance.data]
  );
  const filteredAttendance = useMemo(() => {
    const normalizedSearch = attendanceSearch.trim().toLowerCase();

    return attendanceRecords.filter((record) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        record.player.full_name.toLowerCase().includes(normalizedSearch) ||
        record.player.email.toLowerCase().includes(normalizedSearch) ||
        record.checkpoint.toLowerCase().includes(normalizedSearch);
      const attendanceState = getAttendanceFilterState(record);
      const matchesAttendance = attendanceFilter === "all" || attendanceState === attendanceFilter;

      return matchesSearch && matchesAttendance;
    });
  }, [attendanceFilter, attendanceRecords, attendanceSearch]);
  const attendancePagination = usePagination(
    filteredAttendance,
    `${attendanceSearch}:${attendanceFilter}`
  );
  const hasAttendanceFilters = attendanceSearch.trim().length > 0 || attendanceFilter !== "all";
  const attendanceTitle =
    attendance.loading && !attendance.data
      ? tMatches("details.attendanceLoadingTitle")
      : tMatches("details.attendanceTitle", { count: attendanceRecords.length });

  function setActiveTab(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>
        <TabsTrigger value="overview">{tNavigation("overview")}</TabsTrigger>
        <TabsTrigger value="players">{tNavigation("players")}</TabsTrigger>
        {showAttendanceTab ? (
          <TabsTrigger value="attendance">{tNavigation("attendance")}</TabsTrigger>
        ) : null}
      </TabsList>
      <TabsContent value="overview">
        <MatchOverview match={match} />
      </TabsContent>
      <TabsContent value="players">
        <PlayersTab
          match={match}
          canAssignPlayers={canAssignPlayers}
          onAssigned={onAssigned}
          onRefresh={onRefresh}
        />
      </TabsContent>
      {showAttendanceTab ? (
        <TabsContent value="attendance">
          <TabContentLayout>
            <TablePageHeader
              title={attendanceTitle}
              titleClassName="text-md"
              searchValue={attendanceSearch}
              searchPlaceholder={tMatches("details.searchAttendance")}
              onSearchChange={setAttendanceSearch}
              refreshDisabled={attendance.loading}
              onRefresh={attendance.reload}
              filterDisabled={false}
              filterContent={
                <AttendanceFilters value={attendanceFilter} onChange={setAttendanceFilter} />
              }
            />
            {attendance.error ? (
              <ErrorState
                title={tMatches("details.unableToLoadAttendance")}
                description={attendance.error}
                onRetry={attendance.reload}
              />
            ) : attendance.loading ? (
              <TableSkeleton
                columns={[
                  { label: tAttendance("player"), className: "w-[28%]", skeletonClassName: "max-w-44" },
                  { label: tMatches("details.type"), className: "w-[13%]", skeletonClassName: "max-w-20" },
                  { label: tMatches("details.data"), className: "w-[20%]", skeletonClassName: "max-w-32" },
                  { label: tAttendance("status"), className: "w-[13%]", skeletonClassName: "max-w-20" },
                  { label: tAttendance("distance"), className: "w-[12%]", skeletonClassName: "max-w-16" },
                  { label: tMatches("details.timestamp"), className: "w-[19%]", skeletonClassName: "max-w-24" },
                  { label: "", className: "w-14", skeletonClassName: "max-w-8" }
                ]}
                rows={5}
              />
            ) : attendance.data ? (
              filteredAttendance.length ? (
                <div className="space-y-3">
                  <Table>
                    <thead>
                      <tr>
                        <Th>{tAttendance("player")}</Th>
                        <Th>{tMatches("details.type")}</Th>
                        <Th>{tMatches("details.data")}</Th>
                        <Th>{tAttendance("status")}</Th>
                        <Th>{tAttendance("distance")}</Th>
                        <Th>{tMatches("details.timestamp")}</Th>
                        <Th className="w-14 text-right">
                          <span className="sr-only">{tMatches("details.confirmationActions")}</span>
                        </Th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendancePagination.paginatedItems.map((record) => (
                        <tr key={record.id}>
                          <Td>{record.player.full_name}</Td>
                          <Td>{record.checkpoint}</Td>
                          <Td>
                            <ConfirmationDataStatus record={record} />
                          </Td>
                          <Td>
                            <AttendanceStatusBadge status={record.validation_status} />
                          </Td>
                          <Td>{`${record.calculated_distance}m`}</Td>
                          <Td>{formatDateTime(record.timestamp)}</Td>
                          <Td className="text-right">
                            <AttendanceDetailsDialog
                              record={record}
                              canReview={canReviewAttendance}
                              onReviewed={attendance.reload}
                            />
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  <Pagination
                    totalItems={filteredAttendance.length}
                    page={attendancePagination.page}
                    pageSize={attendancePagination.pageSize}
                    onPageChange={attendancePagination.setPage}
                    onPageSizeChange={attendancePagination.setPageSize}
                  />
                </div>
              ) : (
                <EmptyState
                  title={
                    hasAttendanceFilters
                      ? tMatches("details.noAttendanceFound")
                      : tMatches("details.noAttendance")
                  }
                  description={
                    hasAttendanceFilters ? tMatches("tryDifferentSearch") : undefined
                  }
                  icon={ClipboardList}
                />
              )
            ) : null}
          </TabContentLayout>
        </TabsContent>
      ) : null}
    </Tabs>
  );
}

function AttendanceFilters({
  value,
  onChange
}: {
  value: AttendanceFilter;
  onChange: (value: AttendanceFilter) => void;
}) {
  const tAttendance = useTranslations("attendance");

  return (
    <div className="space-y-1.5">
      <Label>{tAttendance("title")}</Label>
      <Select value={value} onValueChange={(nextValue) => onChange(nextValue as AttendanceFilter)}>
        <SelectTrigger>
          <SelectValue placeholder={tAttendance("allStatuses")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{tAttendance("allStatuses")}</SelectItem>
          <SelectItem value="attended">{tAttendance("statuses.valid")}</SelectItem>
          <SelectItem value="needs-review">{tAttendance("statuses.suspicious")}</SelectItem>
          <SelectItem value="not-attended">{tAttendance("statuses.rejected")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function getAttendanceFilterState(record: AttendanceRecord): Exclude<AttendanceFilter, "all"> {
  if (record.validation_status === "Valid") {
    return "attended";
  }
  if (record.validation_status === "Suspicious") {
    return "needs-review";
  }
  return "not-attended";
}

function ConfirmationDataStatus({ record }: { record: AttendanceRecord }) {
  const statuses = getConfirmationDataStatuses(record);

  return (
    <div className="flex flex-wrap gap-1.5">
      {statuses.map((status) => (
        <span
          key={status.label}
          className={
            status.sent
              ? "rounded-full bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700"
              : "rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-500"
          }
        >
          {status.label}
        </span>
      ))}
    </div>
  );
}

function AttendanceDetailsDialog({
  record,
  canReview,
  onReviewed
}: {
  record: AttendanceRecord;
  canReview: boolean;
  onReviewed: () => void;
}) {
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");
  const tMatches = useTranslations("matches");
  const dataStatuses = getConfirmationDataStatuses(record);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>(
    record.review_status === "Pending" ? "Approved" : record.review_status
  );
  const [reviewNote, setReviewNote] = useState(record.review_note ?? "");
  const [voidReason, setVoidReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reviewStatus === "Rejected" && !reviewNote.trim()) {
      setReviewError(tAttendance("rejectionRequired"));
      return;
    }
    setSubmitting(true);
    setReviewError(null);
    try {
      await attendanceApi.review(record.id, {
        review_status: reviewStatus,
        review_note: reviewNote.trim() || null
      });
      onReviewed();
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : tAttendance("unableToUpdate"));
    } finally {
      setSubmitting(false);
    }
  }

  async function voidRecord() {
    if (!voidReason.trim()) {
      setReviewError(tMatches("details.correctionReason"));
      return;
    }
    setSubmitting(true);
    setReviewError(null);
    try {
      await attendanceApi.void(record.id, voidReason.trim());
      onReviewed();
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : tAttendance("unableToUpdate"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`${tAttendance("details")}: ${record.player.full_name} ${record.checkpoint}`}
        >
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tAttendance("confirmation")}</DialogTitle>
        </DialogHeader>
        <div className="mt-5 space-y-5">
          <DetailsTab
            details={[
              { label: tAttendance("player"), value: record.player.full_name },
              { label: tCommon("email"), value: record.player.email },
              { label: tMatches("details.attendanceType"), value: record.checkpoint },
              {
                label: tMatches("details.validationStatus"),
                value: <AttendanceStatusBadge status={record.validation_status} />
              },
              { label: tAttendance("distance"), value: `${record.calculated_distance}m` },
              { label: tMatches("details.timestamp"), value: formatDateTime(record.timestamp) },
              { label: "Latitude", value: record.latitude },
              { label: "Longitude", value: record.longitude },
              {
                label: tAttendance("photo"),
                value: record.media?.original_file_name ?? tMatches("details.notAvailable")
              },
              { label: tMatches("details.automaticReason"), value: record.rejection_reason ?? "-" },
              { label: tMatches("details.adminReview"), value: record.review_status },
              { label: tMatches("details.adminNote"), value: record.review_note ?? "-" },
              { label: tMatches("details.voided"), value: record.voided_at ? tCommon("yes") : tCommon("no") },
              { label: tMatches("details.voidReason"), value: record.void_reason ?? "-" }
            ]}
          />
          <div>
            <h3 className="mb-2 text-sm font-semibold text-neutral-900">{tMatches("details.submittedData")}</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {dataStatuses.map((status) => (
                <div
                  key={status.label}
                  className="rounded-lg border border-neutral-200 bg-white-50 px-3 py-2"
                >
                  <div className="text-xs text-neutral-500">{status.label}</div>
                  <div className="mt-1 text-sm font-medium text-neutral-900">
                    {status.sent ? tMatches("details.sent") : tMatches("details.notSent")}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {canReview && !record.voided_at ? (
            <form className="space-y-3 border-t border-neutral-200 pt-4" onSubmit={submitReview}>
              <h3 className="text-sm font-semibold text-neutral-900">{tMatches("details.administrativeReview")}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{tMatches("details.decision")}</Label>
                  <Select
                    value={reviewStatus}
                    onValueChange={(value) => setReviewStatus(value as ReviewStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Approved">{tMatches("details.approve")}</SelectItem>
                      <SelectItem value="Rejected">{tAttendance("reject")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`review-note-${record.id}`}>
                    {reviewStatus === "Rejected" ? tMatches("details.reason") : tMatches("details.note")}
                  </Label>
                  <Input
                    id={`review-note-${record.id}`}
                    value={reviewNote}
                    onChange={(event) => setReviewNote(event.target.value)}
                    required={reviewStatus === "Rejected"}
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button disabled={submitting}>{tMatches("details.saveReview")}</Button>
              </div>
            </form>
          ) : null}
          {canReview && !record.voided_at ? (
            <div className="space-y-3 border-t border-neutral-200 pt-4">
              <h3 className="text-sm font-semibold text-neutral-900">{tMatches("details.voidEvidence")}</h3>
              <div className="flex gap-2">
                <Input
                  placeholder={tMatches("details.correctionReason")}
                  value={voidReason}
                  onChange={(event) => setVoidReason(event.target.value)}
                />
                <Button type="button" variant="danger" disabled={submitting} onClick={voidRecord}>
                  {tMatches("details.void")}
                </Button>
              </div>
            </div>
          ) : null}
          {reviewError ? <div className="text-sm text-danger-700">{reviewError}</div> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function getConfirmationDataStatuses(record: AttendanceRecord): Array<{
  label: ConfirmationDataKey;
  sent: boolean;
}> {
  return [
    { label: "QR", sent: true },
    {
      label: "GPS",
      sent: Number.isFinite(record.latitude) && Number.isFinite(record.longitude)
    },
    { label: "Photo", sent: record.media !== null }
  ];
}

function MatchOverview({ match }: { match: Match }) {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const playerLabel =
    match.players.length === 1
      ? tMatches("details.onePlayer")
      : tMatches("details.manyPlayers");

  return (
    <TabContentLayout>
      <DetailsTab
        details={[
          { label: tMatches("opponent"), value: match.opponent },
          {
            label: tMatches("manager"),
            value: match.manager ? (
              <Link
                href={routes.managerDetails(match.manager.id)}
                className="font-semibold underline underline-offset-2 hover:text-primary-700"
              >
                {match.manager.full_name}
              </Link>
            ) : (
              tCommon("unassigned")
            )
          },
          { label: tCommon("date"), value: formatDate(match.date) },
          { label: tMatches("time"), value: formatMatchTimeRange(match.start_time, match.end_time) },
          {
            label: tMatches("players"),
            value: tMatches("details.playerCount", {
              count: match.players.length,
              label: playerLabel
            })
          }
        ]}
      />
    </TabContentLayout>
  );
}

function PlayersTab({
  match,
  canAssignPlayers,
  onAssigned,
  onRefresh
}: {
  match: Match;
  canAssignPlayers: boolean;
  onAssigned?: () => void;
  onRefresh?: () => void;
}) {
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const players = useAsyncData(
    useCallback(
      () => (canAssignPlayers ? usersApi.listPlayers() : Promise.resolve<User[]>([])),
      [canAssignPlayers]
    )
  );
  const assignedPlayerIds = useMemo(
    () => new Set(match.players.map((player) => player.id)),
    [match.players]
  );
  const availablePlayers = useMemo(
    () => players.data?.filter((player) => !assignedPlayerIds.has(player.id)) ?? [],
    [assignedPlayerIds, players.data]
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [addedPlayerIds, setAddedPlayerIds] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState(false);
  const [removingPlayerId, setRemovingPlayerId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectablePlayers = useMemo(
    () => availablePlayers.filter((player) => !addedPlayerIds.has(player.id)),
    [addedPlayerIds, availablePlayers]
  );
  const filteredPlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return match.players.filter((player) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        player.full_name.toLowerCase().includes(normalizedSearch) ||
        player.email.toLowerCase().includes(normalizedSearch);
      const matchesStatus = isActive === null || player.is_active === isActive;

      return matchesSearch && matchesStatus;
    });
  }, [isActive, match.players, search]);
  const playerPagination = usePagination(filteredPlayers, `${search}:${isActive ?? "all"}`);
  const hasFilters = search.trim().length > 0 || isActive !== null;
  const refreshPlayers = onRefresh ?? onAssigned;

  async function addPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const playerId = Number(selectedPlayerId);
    if (!playerId) {
      return;
    }
    setAdding(true);
    setError(null);
    try {
      await matchesApi.assignPlayers(match.id, [
        ...match.players.map((player) => player.id),
        playerId
      ]);
      setAddedPlayerIds((current) => new Set(current).add(playerId));
      setSelectedPlayerId("");
      onAssigned?.();
      players.reload();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : tMatches("details.unableToAddPlayer"));
    } finally {
      setAdding(false);
    }
  }

  async function removePlayer(playerId: number) {
    setRemovingPlayerId(playerId);
    setError(null);
    try {
      await matchesApi.assignPlayers(
        match.id,
        match.players.filter((player) => player.id !== playerId).map((player) => player.id)
      );
      onAssigned?.();
      players.reload();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : tMatches("details.unableToRemovePlayer"));
    } finally {
      setRemovingPlayerId(null);
    }
  }

  return (
    <TabContentLayout>
      <TablePageHeader
        title={tMatches("details.playersTitle", { count: match.players.length })}
        titleClassName="text-md"
        searchValue={search}
        searchPlaceholder={tMatches("details.searchPlayers")}
        onSearchChange={setSearch}
        refreshDisabled={!refreshPlayers}
        onRefresh={refreshPlayers}
        filterDisabled={false}
        filterContent={<UserFilters value={isActive} onChange={setIsActive} />}
        primaryAction={
          canAssignPlayers ? (
            <form className="flex items-center gap-2" onSubmit={addPlayer}>
              <Combobox
                value={selectedPlayerId}
                options={selectablePlayers.map((player) => ({
                  value: String(player.id),
                  label: player.full_name,
                  keywords: [player.email]
                }))}
                placeholder={
                  players.loading
                    ? tMatches("details.loadingPlayers")
                    : selectablePlayers.length
                      ? tMatches("details.selectPlayer")
                      : tMatches("details.noPlayersAvailable")
                }
                searchPlaceholder={`${tMatches("details.searchPlayers")}...`}
                emptyText={tMatches("details.noPlayerFound")}
                ariaLabel={tMatches("details.selectPlayer")}
                className="h-9 w-52"
                disabled={players.loading || adding || selectablePlayers.length === 0}
                onValueChange={setSelectedPlayerId}
              />
              <Button size="sm" disabled={!selectedPlayerId || adding}>
                <Plus className="h-4 w-4" />
                {tMatches("details.add")}
              </Button>
            </form>
          ) : undefined
        }
      />
      {error ? <div className="text-sm text-danger-700">{error}</div> : null}
      {filteredPlayers.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tCommon("name")}</Th>
                <Th>{tCommon("email")}</Th>
                {canAssignPlayers ? (
                  <Th className="w-14 text-right">
                    <span className="sr-only">{tMatches("details.playerActions")}</span>
                  </Th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {playerPagination.paginatedItems.map((player) => (
                <tr key={player.id}>
                  <Td>{player.full_name}</Td>
                  <Td>{player.email}</Td>
                  {canAssignPlayers ? (
                    <Td className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={tMatches("details.removePlayer", { player: player.full_name })}
                        className="text-danger-700 hover:bg-transparent hover:text-danger-700"
                        disabled={removingPlayerId === player.id}
                        onClick={() => removePlayer(player.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </Td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            totalItems={filteredPlayers.length}
            page={playerPagination.page}
            pageSize={playerPagination.pageSize}
            onPageChange={playerPagination.setPage}
            onPageSizeChange={playerPagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState
          title={hasFilters ? tMatches("details.noPlayersFound") : tMatches("details.noPlayersAssigned")}
          description={hasFilters ? tMatches("tryDifferentSearch") : undefined}
          icon={Users}
        />
      )}
    </TabContentLayout>
  );
}
