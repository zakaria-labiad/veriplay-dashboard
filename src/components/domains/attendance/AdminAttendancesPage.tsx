"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarIcon, Check, ClipboardX, Eye, LoaderCircle, X } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { attendanceApi } from "@/api/attendance/attendance.api";
import { env } from "@/config/env";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { TablePageHeader } from "@/components/shared/TablePageHeader";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { administrativeRoles } from "@/constants/roles";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { routes } from "@/constants/routes";
import { getAccessToken } from "@/lib/auth/token-storage";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord, AttendanceStatus, ReviewStatus } from "@/types/attendance.types";
import { formatDate, formatDateTime, parseDisplayDate } from "@/utils/date";
import { formatPhoneNumber } from "@/utils/phone";

type AttendanceFilter = "All" | ReviewStatus;

type AttendanceFilterState = {
  status: AttendanceFilter;
  playerId: string;
  matchId: string;
  checkpoint: string;
  dateFrom: string;
  dateTo: string;
};

const defaultAttendanceFilters: AttendanceFilterState = {
  status: "Pending",
  playerId: "all",
  matchId: "all",
  checkpoint: "all",
  dateFrom: "",
  dateTo: ""
};

type SelectOption = {
  value: string;
  label: string;
};

export function AdminAttendancesPage() {
  const current = useCurrentUser(administrativeRoles);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");
  const attendance = useAsyncData(useCallback(() => attendanceApi.list(), []));
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<AttendanceFilterState>(defaultAttendanceFilters);
  const [detailsRecord, setDetailsRecord] = useState<AttendanceRecord | null>(null);
  const [rejectRecord, setRejectRecord] = useState<AttendanceRecord | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const openedRecordId = useRef<number | null>(null);

  const clearRecordParam = useCallback(() => {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("record_id");
    const query = nextParams.toString();
    router.replace(query ? `${routes.attendances}?${query}` : routes.attendances, {
      scroll: false
    });
  }, [router, searchParams]);

  useEffect(() => {
    const requestedStatus = searchParams.get("status");
    if (
      requestedStatus === "All" ||
      requestedStatus === "Pending" ||
      requestedStatus === "Approved" ||
      requestedStatus === "Rejected"
    ) {
      setFilters((currentFilters) =>
        currentFilters.status === requestedStatus
          ? currentFilters
          : { ...currentFilters, status: requestedStatus }
      );
    }
  }, [searchParams]);

  useEffect(() => {
    const requestedRecordId = Number(searchParams.get("record_id"));
    if (
      !Number.isInteger(requestedRecordId) ||
      requestedRecordId <= 0 ||
      openedRecordId.current === requestedRecordId ||
      !attendance.data
    ) {
      return;
    }
    const requestedRecord = attendance.data.find((record) => record.id === requestedRecordId);
    if (requestedRecord) {
      openedRecordId.current = requestedRecordId;
      setDetailsRecord(requestedRecord);
    }
  }, [attendance.data, searchParams]);

  const filterOptions = useMemo(() => {
    const players = new Map<number, SelectOption>();
    const matches = new Map<number, SelectOption>();
    const checkpoints = new Map<string, SelectOption>();

    for (const record of attendance.data ?? []) {
      players.set(record.player.id, {
        value: String(record.player.id),
        label: record.player.full_name
      });
      matches.set(record.match_id, {
        value: String(record.match_id),
        label: record.match_opponent
      });
      checkpoints.set(record.checkpoint, {
        value: record.checkpoint,
        label: record.checkpoint
      });
    }

    return {
      players: Array.from(players.values()).sort((first, second) =>
        first.label.localeCompare(second.label)
      ),
      matches: Array.from(matches.values()).sort((first, second) =>
        first.label.localeCompare(second.label)
      ),
      checkpoints: Array.from(checkpoints.values()).sort((first, second) =>
        first.label.localeCompare(second.label)
      )
    };
  }, [attendance.data]);

  const filteredAttendance = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const dateFrom = filters.dateFrom ? parseDisplayDate(filters.dateFrom) : null;
    const dateTo = filters.dateTo ? parseDisplayDate(filters.dateTo) : null;

    if (dateFrom) {
      dateFrom.setHours(0, 0, 0, 0);
    }
    if (dateTo) {
      dateTo.setHours(23, 59, 59, 999);
    }

    return (attendance.data ?? []).filter((record) => {
      const submittedAt = new Date(record.timestamp);
      const playerText = `${record.player.full_name} ${record.player.email}`.toLowerCase();
      const matchOpponentText = record.match_opponent.toLowerCase();
      const checkpointText = record.checkpoint.toLowerCase();
      const matchesStatus = filters.status === "All" || record.review_status === filters.status;
      const matchesSearch =
        !normalizedSearch ||
        playerText.includes(normalizedSearch) ||
        matchOpponentText.includes(normalizedSearch) ||
        String(record.match_id).includes(normalizedSearch) ||
        checkpointText.includes(normalizedSearch);
      const matchesPlayer =
        filters.playerId === "all" || String(record.player.id) === filters.playerId;
      const matchesMatch = filters.matchId === "all" || String(record.match_id) === filters.matchId;
      const matchesCheckpoint =
        filters.checkpoint === "all" || record.checkpoint === filters.checkpoint;
      const matchesDateFrom =
        !dateFrom || (!Number.isNaN(submittedAt.getTime()) && submittedAt >= dateFrom);
      const matchesDateTo =
        !dateTo || (!Number.isNaN(submittedAt.getTime()) && submittedAt <= dateTo);

      return (
        matchesStatus &&
        matchesSearch &&
        matchesPlayer &&
        matchesMatch &&
        matchesCheckpoint &&
        matchesDateFrom &&
        matchesDateTo
      );
    });
  }, [attendance.data, filters, search]);

  const pagination = usePagination(
    filteredAttendance,
    `${search}:${filters.status}:${filters.playerId}:${filters.matchId}:${filters.checkpoint}:${filters.dateFrom}:${filters.dateTo}`
  );
  const hasFilters =
    search.trim().length > 0 ||
    filters.status !== defaultAttendanceFilters.status ||
    filters.playerId !== defaultAttendanceFilters.playerId ||
    filters.matchId !== defaultAttendanceFilters.matchId ||
    filters.checkpoint !== defaultAttendanceFilters.checkpoint ||
    filters.dateFrom.length > 0 ||
    filters.dateTo.length > 0;
  const skeletonColumns = [
    { label: tAttendance("player"), skeletonClassName: "max-w-44" },
    { label: tAttendance("match"), skeletonClassName: "max-w-20" },
    { label: tAttendance("checkpoint"), skeletonClassName: "max-w-24" },
    { label: tAttendance("submittedAt"), skeletonClassName: "max-w-32" },
    { label: tAttendance("distance"), skeletonClassName: "max-w-20" },
    { label: tAttendance("status"), skeletonClassName: "h-6 max-w-20 rounded-md" },
    { cellClassName: "w-12 px-2", skeletonClassName: "ml-auto h-8 w-8 rounded-md" }
  ];

  async function review(
    record: AttendanceRecord,
    reviewStatus: Exclude<ReviewStatus, "Pending">,
    note: string | null
  ) {
    setSubmittingId(record.id);
    setActionError(null);
    try {
      await attendanceApi.review(record.id, {
        review_status: reviewStatus,
        review_note: note
      });
      clearRecordParam();
      setDetailsRecord(null);
      setRejectRecord(null);
      setRejectNote("");
      attendance.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : tAttendance("unableToUpdate"));
    } finally {
      setSubmittingId(null);
    }
  }

  function openReject(record: AttendanceRecord) {
    setDetailsRecord(null);
    setRejectRecord(record);
    setRejectNote("");
    setActionError(null);
  }

  function confirmReject() {
    if (!rejectRecord) {
      return;
    }
    if (!rejectNote.trim()) {
      setActionError(tAttendance("rejectionRequired"));
      return;
    }
    void review(rejectRecord, "Rejected", rejectNote.trim());
  }

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      <div className="space-y-3">
        <TablePageHeader
          title={tAttendance("title")}
          searchValue={search}
          searchPlaceholder={tAttendance("search")}
          onSearchChange={setSearch}
          refreshDisabled={attendance.loading}
          onRefresh={attendance.reload}
          filterDisabled={false}
          filterContent={
            <AttendanceFilters
              value={filters}
              players={filterOptions.players}
              matches={filterOptions.matches}
              checkpoints={filterOptions.checkpoints}
              onChange={setFilters}
            />
          }
        />

        {actionError && !detailsRecord && !rejectRecord ? (
          <div className="text-sm text-danger-700">{actionError}</div>
        ) : null}

        {attendance.error ? (
          <ErrorState
            title={tAttendance("unableToLoad")}
            description={attendance.error}
            onRetry={attendance.reload}
          />
        ) : attendance.loading && !attendance.data ? (
          <TableSkeleton columns={skeletonColumns} rows={6} />
        ) : attendance.data ? (
          filteredAttendance.length > 0 ? (
            <div className="space-y-3">
              <Table>
                <thead>
                  <tr>
                    <Th>{tAttendance("player")}</Th>
                    <Th>{tAttendance("match")}</Th>
                    <Th>{tAttendance("checkpoint")}</Th>
                    <Th>{tAttendance("submittedAt")}</Th>
                    <Th>{tAttendance("distance")}</Th>
                    <Th>{tAttendance("status")}</Th>
                    <Th>
                      <span className="sr-only">{tCommon("actions")}</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.paginatedItems.map((record) => (
                    <AttendanceTableRow
                      key={record.id}
                      record={record}
                      submitting={submittingId === record.id}
                      onOpen={(selectedRecord) => {
                        setActionError(null);
                        setDetailsRecord(selectedRecord);
                      }}
                    />
                  ))}
                </tbody>
              </Table>
              <Pagination
                totalItems={filteredAttendance.length}
                page={pagination.page}
                pageSize={pagination.pageSize}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
              />
            </div>
          ) : (
            <EmptyState
              title={tAttendance("noneFound")}
              description={hasFilters ? tAttendance("tryDifferentSearchOrStatus") : undefined}
              icon={ClipboardX}
            />
          )
        ) : null}
      </div>

      <AttendanceDetailsDialog
        record={detailsRecord}
        submitting={detailsRecord?.id === submittingId}
        error={detailsRecord ? actionError : null}
        onOpenChange={(open) => {
          if (!open) {
            clearRecordParam();
            setDetailsRecord(null);
            setActionError(null);
          }
        }}
        onReject={openReject}
        onConfirm={(record) => void review(record, "Approved", null)}
      />

      <RejectAttendanceDialog
        record={rejectRecord}
        note={rejectNote}
        submitting={rejectRecord?.id === submittingId}
        error={rejectRecord ? actionError : null}
        onNoteChange={setRejectNote}
        onOpenChange={(open) => {
          if (!open) {
            setRejectRecord(null);
            setRejectNote("");
            setActionError(null);
          }
        }}
        onConfirm={confirmReject}
      />
    </AppShell>
  );
}

function AttendanceTableRow({
  record,
  submitting,
  onOpen
}: {
  record: AttendanceRecord;
  submitting: boolean;
  onOpen: (record: AttendanceRecord) => void;
}) {
  const tAttendance = useTranslations("attendance");
  const isPending = record.review_status === "Pending";
  const action = isPending ? tAttendance("validate") : tAttendance("view");

  return (
    <tr>
      <Td>
        <Link
          href={routes.playerDetails(record.player.id)}
          className="font-semibold underline underline-offset-2 hover:text-primary-700"
        >
          {record.player.full_name}
        </Link>
      </Td>
      <Td>
        <Link
          href={routes.matchDetails(record.match_id)}
          className="font-semibold underline underline-offset-2 hover:text-primary-700"
        >
          {record.match_opponent}
        </Link>
      </Td>
      <Td>{record.checkpoint}</Td>
      <Td>{formatDateTime(record.timestamp)}</Td>
      <Td>{record.calculated_distance.toFixed(1)}m</Td>
      <Td>
        <ReviewStatusBadge status={record.review_status} />
      </Td>
      <Td className="w-12 px-2 text-right">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-8 w-8 text-primary-700"
          disabled={submitting}
          aria-label={tAttendance("validateAttendance", {
            action,
            player: record.player.full_name
          })}
          onClick={() => onOpen(record)}
        >
          {submitting ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : isPending ? (
            <Check className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </Button>
      </Td>
    </tr>
  );
}

function AttendanceFilters({
  value,
  players,
  matches,
  checkpoints,
  onChange
}: {
  value: AttendanceFilterState;
  players: SelectOption[];
  matches: SelectOption[];
  checkpoints: SelectOption[];
  onChange: (value: AttendanceFilterState) => void;
}) {
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");

  return (
    <div className="grid gap-3">
      <FilterField label={tAttendance("status")}>
        <Select
          value={value.status}
          onValueChange={(status) =>
            onChange({
              ...value,
              status: status as AttendanceFilter
            })
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">{tAttendance("allStatuses")}</SelectItem>
            <SelectItem value="Pending">{tAttendance("pending")}</SelectItem>
            <SelectItem value="Approved">{tAttendance("approved")}</SelectItem>
            <SelectItem value="Rejected">{tAttendance("rejected")}</SelectItem>
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label={tAttendance("player")}>
        <Select
          value={value.playerId}
          onValueChange={(playerId) => onChange({ ...value, playerId })}
        >
          <SelectTrigger>
            <SelectValue placeholder={tAttendance("allPlayers")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tAttendance("allPlayers")}</SelectItem>
            {players.map((player) => (
              <SelectItem key={player.value} value={player.value}>
                {player.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label={tAttendance("matchOpponent")}>
        <Select value={value.matchId} onValueChange={(matchId) => onChange({ ...value, matchId })}>
          <SelectTrigger>
            <SelectValue placeholder={tAttendance("allMatches")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tAttendance("allMatches")}</SelectItem>
            {matches.map((match) => (
              <SelectItem key={match.value} value={match.value}>
                {match.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label={tAttendance("checkpoint")}>
        <Select
          value={value.checkpoint}
          onValueChange={(checkpoint) => onChange({ ...value, checkpoint })}
        >
          <SelectTrigger>
            <SelectValue placeholder={tAttendance("allCheckpoints")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{tAttendance("allCheckpoints")}</SelectItem>
            {checkpoints.map((checkpoint) => (
              <SelectItem key={checkpoint.value} value={checkpoint.value}>
                {checkpoint.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterField>
      <FilterField label={tAttendance("submittedDateRange")}>
        <AttendanceDateRangePicker
          dateFrom={value.dateFrom}
          dateTo={value.dateTo}
          onChange={({ dateFrom, dateTo }) => onChange({ ...value, dateFrom, dateTo })}
        />
      </FilterField>
      <Button
        type="button"
        variant="secondary"
        className="justify-center"
        onClick={() => onChange(defaultAttendanceFilters)}
      >
        {tCommon("reset")}
      </Button>
    </div>
  );
}

function AttendanceDateRangePicker({
  dateFrom,
  dateTo,
  onChange
}: {
  dateFrom: string;
  dateTo: string;
  onChange: (value: { dateFrom: string; dateTo: string }) => void;
}) {
  const tAttendance = useTranslations("attendance");
  const [open, setOpen] = useState(false);
  const from = dateFrom ? parseDisplayDate(dateFrom) ?? undefined : undefined;
  const to = dateTo ? parseDisplayDate(dateTo) ?? undefined : undefined;
  const selectedRange: DateRange | undefined = from || to ? { from, to } : undefined;
  const label =
    from && to
      ? `${formatDate(from)} - ${formatDate(to)}`
      : from
        ? tAttendance("fromDateLabel", { date: formatDate(from) })
        : to
          ? tAttendance("untilDateLabel", { date: formatDate(to) })
          : tAttendance("selectDateRange");

  return (
    <div className="flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            aria-label={tAttendance("submittedDateRange")}
            className="w-full justify-start px-3 text-left font-normal"
          >
            <CalendarIcon className="h-4 w-4" />
            <span className="truncate">{label}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto overflow-hidden p-0 shadow-xl">
          <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-3">
            <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              {tAttendance("submittedDateRange")}
            </div>
            <div className="mt-1 text-sm font-semibold text-neutral-900">{label}</div>
          </div>
          <Calendar
            mode="range"
            selected={selectedRange}
            defaultMonth={from ?? to}
            numberOfMonths={2}
            className="p-4"
            onSelect={(range) => {
              onChange({
                dateFrom: range?.from ? formatDate(range.from) : "",
                dateTo: range?.to ? formatDate(range.to) : ""
              });
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      {dateFrom || dateTo ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tAttendance("clearDateRange")}
          onClick={() => onChange({ dateFrom: "", dateTo: "" })}
        >
          <X className="h-4 w-4" />
        </Button>
      ) : null}
    </div>
  );
}

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const tAttendance = useTranslations("attendance");
  const tone = status === "Approved" ? "success" : status === "Rejected" ? "danger" : "warning";
  const label =
    status === "Approved"
      ? tAttendance("approved")
      : status === "Pending"
        ? tAttendance("pending")
        : tAttendance("rejected");

  return <Badge tone={tone}>{label}</Badge>;
}

function AttendanceDetailsDialog({
  record,
  submitting,
  error,
  onOpenChange,
  onReject,
  onConfirm
}: {
  record: AttendanceRecord | null;
  submitting: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onReject: (record: AttendanceRecord) => void;
  onConfirm: (record: AttendanceRecord) => void;
}) {
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");
  const canReview = record?.review_status === "Pending";

  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tAttendance("details")}</DialogTitle>
        </DialogHeader>
        {record ? (
          <div className="mt-3 space-y-3">
            <DetailsSection
              title={tAttendance("player")}
              items={[
                [
                  tAttendance("fullName"),
                  <Link
                    key={record.player.id}
                    href={routes.playerDetails(record.player.id)}
                    className="font-semibold underline underline-offset-2 hover:text-primary-700"
                  >
                    {record.player.full_name}
                  </Link>
                ],
                [tCommon("email"), record.player.email],
                [tCommon("phoneNumber"), formatPhoneNumber(record.player.phone_number) || "-"],
                [tCommon("address"), record.player.address || "-"]
              ]}
            />
            <AttendanceConfirmationSection record={record} />
            {error ? <div className="text-sm text-danger-700">{error}</div> : null}
            {canReview ? (
              <DialogFooter>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => onOpenChange(false)}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={submitting}
                  onClick={() => onReject(record)}
                >
                  {tAttendance("reject")}
                </Button>
                <Button type="button" disabled={submitting} onClick={() => onConfirm(record)}>
                  {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                  {tCommon("confirm")}
                </Button>
              </DialogFooter>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function AttendanceConfirmationSection({ record }: { record: AttendanceRecord }) {
  const tAttendance = useTranslations("attendance");
  const locationUrl = `https://www.google.com/maps/search/?api=1&query=${record.latitude},${record.longitude}`;

  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold text-neutral-900">{tAttendance("confirmation")}</h3>
      <div className="space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
        <div className="flex items-center gap-5">
          <div className="shrink-0">
            <AttendancePhoto record={record} />
          </div>
          <dl className="grid min-w-0 flex-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-neutral-500">{tAttendance("match")}</dt>
              <dd className="mt-0.5">
                <Link
                  href={routes.matchDetails(record.match_id)}
                  className="font-semibold text-neutral-900 underline underline-offset-2 hover:text-primary-700"
                >
                  {record.match_opponent}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">{tAttendance("checkpoint")}</dt>
              <dd className="mt-0.5 font-medium text-neutral-900">{record.checkpoint}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">{tAttendance("submittedAt")}</dt>
              <dd className="mt-0.5 font-medium text-neutral-900">
                {formatDateTime(record.timestamp)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">{tAttendance("automaticStatus")}</dt>
              <dd className="mt-0.5 font-medium text-neutral-900">
                {translateAttendanceStatus(record.validation_status, tAttendance)}
              </dd>
            </div>
          </dl>
        </div>
        <dl className="grid gap-3 border-t border-neutral-200 pt-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-neutral-500">{tAttendance("gpsLocation")}</dt>
            <dd className="mt-0.5">
              <a
                href={locationUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-neutral-900 underline underline-offset-2 hover:text-primary-700"
              >
                {tAttendance("openMap")}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">{tAttendance("distance")}</dt>
            <dd className="mt-0.5 font-medium text-neutral-900">
              {record.calculated_distance.toFixed(1)}m
            </dd>
          </div>

          <div>
            <dt className="text-xs text-neutral-500">{tAttendance("reviewStatus")}</dt>
            <dd className="mt-0.5">
              <ReviewStatusBadge status={record.review_status} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">{tAttendance("reviewNote")}</dt>
            <dd className="mt-0.5 font-medium text-neutral-900">{record.review_note ?? "-"}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function AttendancePhoto({ record }: { record: AttendanceRecord }) {
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const mediaUrl = record.media?.url;

  useEffect(() => {
    setPreviewOpen(false);
    if (!mediaUrl) {
      setPhotoUrl(null);
      setPhotoError(false);
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | null = null;

    setPhotoUrl(null);
    setPhotoError(false);

    void (async () => {
      try {
        const token = getAccessToken();
        const response = await fetch(`${env.apiBaseUrl}${mediaUrl}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(tAttendance("unableToLoadPhoto"));
        }

        objectUrl = URL.createObjectURL(await response.blob());
        if (!controller.signal.aborted) {
          setPhotoUrl(objectUrl);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setPhotoError(true);
        }
      }
    })();

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [mediaUrl, tAttendance]);

  return (
    <>
      {photoUrl ? (
        <button
          type="button"
          className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-white-50 shadow-sm ring-1 ring-neutral-300 transition hover:ring-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          aria-label={`${tAttendance("photo")}: ${record.player.full_name}`}
          onClick={() => setPreviewOpen(true)}
        >
          <Image
            fill
            unoptimized
            sizes="100px"
            src={photoUrl}
            alt={`${record.player.full_name} ${tAttendance("confirmation")}`}
            className="object-cover"
          />
        </button>
      ) : record.media && !photoError ? (
        <div className="grid h-24 w-24 place-items-center rounded-full border border-neutral-200 bg-white-50 text-neutral-500">
          <LoaderCircle className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid h-24 w-24 place-items-center rounded-full border border-neutral-200 bg-white-50 px-2 text-center text-[11px] text-neutral-500">
          {tCommon("none")}
        </div>
      )}

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{tAttendance("photo")}</DialogTitle>
          </DialogHeader>
          {photoUrl ? (
            <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-lg bg-black-900">
              <Image
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 768px"
                src={photoUrl}
                alt={`${record.player.full_name} ${tAttendance("photo")}`}
                className="object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RejectAttendanceDialog({
  record,
  note,
  submitting,
  error,
  onNoteChange,
  onOpenChange,
  onConfirm
}: {
  record: AttendanceRecord | null;
  note: string;
  submitting: boolean;
  error: string | null;
  onNoteChange: (note: string) => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const tCommon = useTranslations("common");
  const tAttendance = useTranslations("attendance");

  return (
    <Dialog open={record !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tAttendance("rejectTitle")}</DialogTitle>
        </DialogHeader>
        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="attendance-rejection-note">{tAttendance("rejectionNote")}</Label>
            <Textarea
              id="attendance-rejection-note"
              required
              maxLength={2000}
              placeholder={tAttendance("rejectionPlaceholder")}
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
            />
          </div>
          {error ? <div className="text-sm text-danger-700">{error}</div> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={submitting || !note.trim()}
              onClick={onConfirm}
            >
              {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
              {tCommon("confirm")}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DetailsSection({
  title,
  items
}: {
  title: string;
  items: Array<[string, React.ReactNode]>;
}) {
  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold text-neutral-900">{title}</h3>
      <dl className="grid gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm sm:grid-cols-2">
        {items.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-neutral-500">{label}</dt>
            <dd className="mt-0.5 break-words font-medium text-neutral-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function translateAttendanceStatus(status: AttendanceStatus, t: (key: string) => string) {
  const labels: Record<AttendanceStatus, string> = {
    Valid: t("statuses.valid"),
    Suspicious: t("statuses.suspicious"),
    Rejected: t("statuses.rejected")
  };

  return labels[status];
}
