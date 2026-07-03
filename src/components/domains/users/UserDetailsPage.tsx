"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarX, Eye, LoaderCircle, MoreVertical, Pencil, Trash2, UserX } from "lucide-react";

import { RoleUserForm, type ManagedRole } from "@/components/domains/users/RoleUsersPage";
import { PlayerPhotoEditor } from "@/components/domains/users/PlayerPhotoEditor";
import { AttendanceStatusBadge } from "@/components/domains/matches/AttendanceStatusBadge";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { matchesApi } from "@/api/matches/matches.api";
import { usersApi } from "@/api/users/users.api";
import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { DetailsTab } from "@/components/shared/DetailsTab";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingView } from "@/components/shared/LoadingView";
import { Pagination } from "@/components/shared/Pagination";
import { TabContentLayout } from "@/components/shared/TabContentLayout";
import { TablePageHeader } from "@/components/shared/TablePageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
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
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { AppShell } from "@/components/layout/AppShell";
import { routes } from "@/constants/routes";
import { administrativeRoles } from "@/constants/roles";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord } from "@/types/attendance.types";
import type { Match, PlayerMatch } from "@/types/matches.types";
import type { User } from "@/types/users.types";
import { formatDate, formatDateTime, formatMatchTimeRange } from "@/utils/date";
import { formatPhoneNumber } from "@/utils/phone";

const rolePath: Record<ManagedRole, string> = {
  Manager: routes.managers,
  Player: routes.players
};

export function UserDetailsPage({ role, userId }: { role: ManagedRole; userId: number }) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") ?? "details";
  const activeTab = ["details", "matches"].includes(requestedTab) ? requestedTab : "details";
  const current = useCurrentUser(administrativeRoles);
  const users = useAsyncData(useCallback(() => usersApi.list(), []));
  const playerMatches = useAsyncData(
    useCallback(
      () => (role === "Player" ? matchesApi.forPlayer(userId) : Promise.resolve<PlayerMatch[]>([])),
      [role, userId]
    )
  );
  const managerMatches = useAsyncData(
    useCallback(
      () =>
        role === "Manager" ? matchesApi.list({ manager_id: userId }) : Promise.resolve<Match[]>([]),
      [role, userId]
    )
  );
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const user = useMemo(
    () => users.data?.find((item) => item.id === userId && item.role.name === role),
    [role, userId, users.data]
  );
  const attendedMatchCount = useMemo(
    () => playerMatches.data?.filter((match) => hasValidAttendance(match.attendance)).length ?? 0,
    [playerMatches.data]
  );

  async function deleteUser() {
    if (!user) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await usersApi.delete(user.id);
      router.push(rolePath[role]);
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : tUsers("unableToDelete"));
      setDeleting(false);
    }
  }

  function setActiveTab(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      {users.error ? (
        <ErrorState
          title={tUsers("unableToLoad", { title: tUsers(`${role}.singular`) })}
          description={users.error}
          onRetry={users.reload}
        />
      ) : users.loading ? (
        <LoadingView className="min-h-[calc(100vh-14rem)]" />
      ) : users.data && !user ? (
        <EmptyState title={tUsers("details.notFound", { role: tUsers(`${role}.singular`) })} icon={UserX} />
      ) : user ? (
        <div className="space-y-3">
          <DetailPageHeader
            title={user.full_name}
            leading={
              role === "Player" ? (
                <PlayerPhotoEditor user={user} onUpdated={users.reload} />
              ) : undefined
            }
            facts={[
              {
                value: (
                  <Badge tone={user.is_active ? "success" : "danger"}>
                    {user.is_active ? tCommon("active") : tCommon("inactive")}
                  </Badge>
                )
              },
              { label: tUsers("details.added"), value: formatDate(user.created_at) },
              ...(role === "Player"
                ? [
                    {
                      label: tUsers("details.attendedMatches"),
                      value:
                        playerMatches.loading && !playerMatches.data ? "..." : attendedMatchCount
                    }
                  ]
                : [])
            ]}
            actions={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-neutral-500 hover:text-primary-700"
                    aria-label={tUsers("openActions")}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-40">
                  <DropdownMenuItem onSelect={() => setEditing(true)}>
                    <Pencil className="h-4 w-4" />
                    {tCommon("edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                    disabled={deleting}
                    onSelect={deleteUser}
                  >
                    {deleting ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    {deleting ? tCommon("deleting") : tCommon("delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            }
          />
          {actionError ? <div className="text-sm text-danger-700">{actionError}</div> : null}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="details">{tCommon("details")}</TabsTrigger>
              <TabsTrigger value="matches">{tCommon("matches")}</TabsTrigger>
            </TabsList>
            <TabsContent value="details">
              <UserDetailsCard user={user} />
            </TabsContent>
            <TabsContent value="matches">
              {role === "Player" ? (
                <PlayerMatchesTab matches={playerMatches} />
              ) : (
                <ManagerMatchesTab matches={managerMatches} />
              )}
            </TabsContent>
          </Tabs>
          <Dialog open={editing} onOpenChange={setEditing}>
            <DialogContent className="flex justify-center !items-center">
              <DialogTitle>{tUsers("edit", { singular: tUsers(`${role}.singular`) })}</DialogTitle>
              <RoleUserForm
                role={role}
                user={user}
                onSaved={() => {
                  setEditing(false);
                  users.reload();
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      ) : null}
    </AppShell>
  );
}

function UserDetailsCard({ user }: { user: User }) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");

  return (
    <TabContentLayout>
      <DetailsTab
        details={[
          { label: tCommon("name"), value: user.full_name },
          { label: tCommon("email"), value: user.email },
          { label: tCommon("phone"), value: formatPhoneNumber(user.phone_number) },
          { label: tCommon("address"), value: user.address ?? "-" },
          { label: tCommon("role"), value: user.role.name },
          {
            label: tCommon("status"),
            value: (
              <>
                <Badge tone={user.is_active ? "success" : "danger"}>
                  {user.is_active ? tCommon("active") : tCommon("inactive")}
                </Badge>
              </>
            )
          },
          {
            label: tUsers("details.added"),
            value: formatDateTime(user.created_at)
          }
        ]}
      />
    </TabContentLayout>
  );
}

type PlayerAttendanceFilter = "all" | "attended" | "needs-review" | "not-attended";
type ManagerMatchFilter = "all" | "upcoming" | "past";

function PlayerMatchesTab({
  matches
}: {
  matches: {
    data: PlayerMatch[] | null;
    loading: boolean;
    error: string | null;
    reload: () => void;
  };
}) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const tMatches = useTranslations("matches");
  const [search, setSearch] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState<PlayerAttendanceFilter>("all");
  const filteredMatches = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return (matches.data ?? []).filter(({ match, attendance }) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        match.opponent.toLowerCase().includes(normalizedSearch) ||
        match.manager?.full_name.toLowerCase().includes(normalizedSearch);
      const attendanceState = getAttendanceFilterState(attendance);
      const matchesAttendance = attendanceFilter === "all" || attendanceState === attendanceFilter;

      return matchesSearch && matchesAttendance;
    });
  }, [attendanceFilter, matches.data, search]);
  const matchPagination = usePagination(filteredMatches, `${search}:${attendanceFilter}`);
  const hasFilters = search.trim().length > 0 || attendanceFilter !== "all";
  const matchesTitle =
    matches.loading && !matches.data
      ? tUsers("details.matchesLoadingTitle")
      : tUsers("details.matchesTitle", { count: matches.data?.length ?? 0 });

  return (
    <TabContentLayout>
      <TablePageHeader
        title={matchesTitle}
        titleClassName="text-lg"
        searchValue={search}
        searchPlaceholder={tUsers("search", { title: tCommon("matches").toLowerCase() })}
        onSearchChange={setSearch}
        refreshDisabled={matches.loading}
        onRefresh={matches.reload}
        filterDisabled={false}
        filterContent={
          <PlayerMatchesFilters value={attendanceFilter} onChange={setAttendanceFilter} />
        }
      />
      {matches.error ? (
        <ErrorState
          title={tUsers("details.unableToLoadPlayerMatches")}
          description={matches.error}
          onRetry={matches.reload}
        />
      ) : matches.loading ? (
        <LoadingView className="min-h-64" />
      ) : filteredMatches.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tMatches("opponent")}</Th>
                <Th>{tCommon("date")}</Th>
                <Th>{tMatches("time")}</Th>
                <Th>{tCommon("manager")}</Th>
                <Th>{tCommon("attendance")}</Th>
                <Th>{tCommon("start")}</Th>
                <Th>{tCommon("middle")}</Th>
                <Th>{tCommon("end")}</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {matchPagination.paginatedItems.map(({ match, attendance }) => (
                <tr key={match.id}>
                  <Td className="font-medium">{match.opponent}</Td>
                  <Td>{formatDate(match.date)}</Td>
                  <Td>{formatMatchTimeRange(match.start_time, match.end_time)}</Td>
                  <Td>
                    {match.manager ? (
                      <Link
                        href={routes.managerDetails(match.manager.id)}
                        className="font-semibold underline underline-offset-2 hover:text-primary-700"
                      >
                        {match.manager.full_name}
                      </Link>
                    ) : (
                      tCommon("unassigned")
                    )}
                  </Td>
                  <Td>
                    <OverallAttendanceBadge attendance={attendance} />
                  </Td>
                  <Td>
                    <AttendanceStatusBadge status={attendance.start?.validation_status} />
                  </Td>
                  <Td>
                    <AttendanceStatusBadge status={attendance.middle?.validation_status} />
                  </Td>
                  <Td>
                    <AttendanceStatusBadge status={attendance.end?.validation_status} />
                  </Td>
                  <Td className="text-right">
                    <Button asChild size="icon" variant="ghost" aria-label={tUsers("details.viewMatchDetails")}>
                      <Link href={routes.matchDetails(match.id)}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            totalItems={filteredMatches.length}
            page={matchPagination.page}
            pageSize={matchPagination.pageSize}
            onPageChange={matchPagination.setPage}
            onPageSizeChange={matchPagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState
          title={
            hasFilters
              ? tUsers("details.noMatchesFound")
              : tUsers("details.noMatchesAssigned")
          }
          description={hasFilters ? tUsers("details.tryDifferentSearchOrFilters") : undefined}
          icon={CalendarX}
        />
      )}
    </TabContentLayout>
  );
}

function ManagerMatchesTab({
  matches
}: {
  matches: {
    data: Match[] | null;
    loading: boolean;
    error: string | null;
    reload: () => void;
  };
}) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const tMatches = useTranslations("matches");
  const [search, setSearch] = useState("");
  const [matchFilter, setMatchFilter] = useState<ManagerMatchFilter>("all");
  const filteredMatches = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return (matches.data ?? []).filter((match) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        match.opponent.toLowerCase().includes(normalizedSearch) ||
        match.players.some(
          (player) =>
            player.full_name.toLowerCase().includes(normalizedSearch) ||
            player.email.toLowerCase().includes(normalizedSearch)
        );
      const matchesSchedule = matchFilter === "all" || getManagerMatchState(match) === matchFilter;

      return matchesSearch && matchesSchedule;
    });
  }, [matchFilter, matches.data, search]);
  const matchPagination = usePagination(filteredMatches, `${search}:${matchFilter}`);
  const hasFilters = search.trim().length > 0 || matchFilter !== "all";
  const matchesTitle =
    matches.loading && !matches.data
      ? tUsers("details.matchesLoadingTitle")
      : tUsers("details.matchesTitle", { count: matches.data?.length ?? 0 });

  return (
    <TabContentLayout>
      <TablePageHeader
        title={matchesTitle}
        titleClassName="text-lg"
        searchValue={search}
        searchPlaceholder={tUsers("search", { title: tCommon("matches").toLowerCase() })}
        onSearchChange={setSearch}
        refreshDisabled={matches.loading}
        onRefresh={matches.reload}
        filterDisabled={false}
        filterContent={<ManagerMatchesFilters value={matchFilter} onChange={setMatchFilter} />}
      />
      {matches.error ? (
        <ErrorState
          title={tUsers("details.unableToLoadManagerMatches")}
          description={matches.error}
          onRetry={matches.reload}
        />
      ) : matches.loading ? (
        <LoadingView className="min-h-64" />
      ) : filteredMatches.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tMatches("opponent")}</Th>
                <Th>{tCommon("date")}</Th>
                <Th>{tMatches("time")}</Th>
                <Th>{tCommon("players")}</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {matchPagination.paginatedItems.map((match) => (
                <tr key={match.id}>
                  <Td className="font-medium">{match.opponent}</Td>
                  <Td>{formatDate(match.date)}</Td>
                  <Td>{formatMatchTimeRange(match.start_time, match.end_time)}</Td>
                  <Td>{match.players.length}</Td>
                  <Td className="text-right">
                    <Button asChild size="icon" variant="ghost" aria-label={tUsers("details.viewMatchDetails")}>
                      <Link href={routes.matchDetails(match.id)}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            totalItems={filteredMatches.length}
            page={matchPagination.page}
            pageSize={matchPagination.pageSize}
            onPageChange={matchPagination.setPage}
            onPageSizeChange={matchPagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState
          title={
            hasFilters
              ? tUsers("details.noMatchesFound")
              : tUsers("details.noMatchesAssigned")
          }
          description={hasFilters ? tUsers("details.tryDifferentSearchOrFilters") : undefined}
          icon={CalendarX}
        />
      )}
    </TabContentLayout>
  );
}

function ManagerMatchesFilters({
  value,
  onChange
}: {
  value: ManagerMatchFilter;
  onChange: (value: ManagerMatchFilter) => void;
}) {
  const tUsers = useTranslations("users");

  return (
    <div className="space-y-1.5">
      <Label>{tUsers("details.schedule")}</Label>
      <Select
        value={value}
        onValueChange={(nextValue) => onChange(nextValue as ManagerMatchFilter)}
      >
        <SelectTrigger>
          <SelectValue placeholder={tUsers("details.allMatches")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{tUsers("details.allMatches")}</SelectItem>
          <SelectItem value="upcoming">{tUsers("details.upcoming")}</SelectItem>
          <SelectItem value="past">{tUsers("details.past")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function PlayerMatchesFilters({
  value,
  onChange
}: {
  value: PlayerAttendanceFilter;
  onChange: (value: PlayerAttendanceFilter) => void;
}) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");

  return (
    <div className="space-y-1.5">
      <Label>{tCommon("attendance")}</Label>
      <Select
        value={value}
        onValueChange={(nextValue) => onChange(nextValue as PlayerAttendanceFilter)}
      >
        <SelectTrigger>
          <SelectValue placeholder={tUsers("details.allAttendance")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{tUsers("details.allAttendance")}</SelectItem>
          <SelectItem value="attended">{tCommon("attended")}</SelectItem>
          <SelectItem value="needs-review">{tUsers("details.needsReview")}</SelectItem>
          <SelectItem value="not-attended">{tUsers("details.notAttended")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function OverallAttendanceBadge({ attendance }: { attendance: PlayerMatch["attendance"] }) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const state = getAttendanceFilterState(attendance);

  if (state === "attended") {
    return <Badge tone="success">{tCommon("attended")}</Badge>;
  }
  if (state === "needs-review") {
    return <Badge tone="warning">{tUsers("details.needsReview")}</Badge>;
  }
  return <Badge tone="danger">{tUsers("details.notAttended")}</Badge>;
}

function getAttendanceFilterState(
  attendance: PlayerMatch["attendance"]
): Exclude<PlayerAttendanceFilter, "all"> {
  const records = [attendance.start, attendance.middle, attendance.end].filter(
    (record): record is AttendanceRecord => record !== null
  );

  if (records.some((record) => record.validation_status === "Valid")) {
    return "attended";
  }
  if (records.some((record) => record.validation_status === "Suspicious")) {
    return "needs-review";
  }
  return "not-attended";
}

function hasValidAttendance(attendance: PlayerMatch["attendance"]) {
  return getAttendanceFilterState(attendance) === "attended";
}

function getManagerMatchState(match: Match): Exclude<ManagerMatchFilter, "all"> {
  const matchDate = new Date(`${match.date}T${match.end_time}`);
  if (Number.isNaN(matchDate.getTime())) {
    return "upcoming";
  }
  return matchDate.getTime() < Date.now() ? "past" : "upcoming";
}
