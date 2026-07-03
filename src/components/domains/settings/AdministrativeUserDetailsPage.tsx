"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarX,
  Eye,
  MoreVertical,
  Pencil,
  Trash2,
  UserX,
  Users
} from "lucide-react";

import { attendanceApi } from "@/api/attendance/attendance.api";
import { matchesApi } from "@/api/matches/matches.api";
import { usersApi } from "@/api/users/users.api";
import {
  RoleUserForm,
  type UserFormRole
} from "@/components/domains/users/RoleUsersPage";
import { AppShell } from "@/components/layout/AppShell";
import { DetailPageHeader } from "@/components/shared/DetailPageHeader";
import { DetailsTab } from "@/components/shared/DetailsTab";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingView } from "@/components/shared/LoadingView";
import { Pagination } from "@/components/shared/Pagination";
import { TabContentLayout } from "@/components/shared/TabContentLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Table, Td, Th } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { useTranslations } from "@/providers/i18n-provider";
import type { AttendanceRecord } from "@/types/attendance.types";
import type { Match } from "@/types/matches.types";
import type { User } from "@/types/users.types";
import { formatDate, formatDateTime, formatMatchTimeRange } from "@/utils/date";

const detailTabs = ["overview", "attendance", "players", "matches", "managers"] as const;
type DetailTab = (typeof detailTabs)[number];

type AsyncResult<T> = {
  data: T[] | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

export function AdministrativeUserDetailsPage({ userId }: { userId: number }) {
  const current = useCurrentUser("Admin");
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab") as DetailTab | null;
  const activeTab = requestedTab && detailTabs.includes(requestedTab) ? requestedTab : "overview";
  const userRequest = useAsyncData(useCallback(() => usersApi.get(userId), [userId]));
  const attendance = useAsyncData(
    useCallback(() => attendanceApi.list({ reviewed_by_user_id: userId }), [userId])
  );
  const players = useAsyncData(
    useCallback(
      () => usersApi.list({ role_name: "Player", created_by_user_id: userId }),
      [userId]
    )
  );
  const managers = useAsyncData(
    useCallback(
      () => usersApi.list({ role_name: "Manager", created_by_user_id: userId }),
      [userId]
    )
  );
  const matches = useAsyncData(
    useCallback(() => matchesApi.list({ created_by_user_id: userId }), [userId])
  );
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const user =
    userRequest.data && ["Admin", "SubAdmin"].includes(userRequest.data.role.name)
      ? userRequest.data
      : null;

  function setActiveTab(tab: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  async function deleteUser() {
    if (
      !user ||
      user.role.name === "Admin" ||
      !window.confirm(t("deleteConfirm", { name: user.full_name }))
    ) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await usersApi.delete(user.id);
      router.push(routes.settingsUsers);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("unableToDelete"));
      setDeleting(false);
    }
  }

  if (current.loading || !current.user) {
    return <LoadingView />;
  }

  return (
    <AppShell role="Admin" user={current.user}>
      {userRequest.error ? (
        <ErrorState
          title={t("unableToLoad")}
          description={userRequest.error}
          onRetry={userRequest.reload}
        />
      ) : userRequest.loading ? (
        <LoadingView className="min-h-[calc(100vh-14rem)]" />
      ) : !user ? (
        <EmptyState title={t("notFound")} icon={UserX} />
      ) : (
        <div className="space-y-3">
          <DetailPageHeader
            title={user.full_name}
            facts={[
              {
                value: (
                  <Badge tone={user.is_active ? "success" : "danger"}>
                    {user.is_active ? tCommon("active") : tCommon("inactive")}
                  </Badge>
                )
              },
              { label: tCommon("role"), value: t(`roles.${user.role.name}`) },
              { label: t("created"), value: formatDate(user.created_at) }
            ]}
            actions={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" size="icon" variant="ghost" aria-label={t("openActions")}>
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setEditing(true)}>
                    <Pencil className="h-4 w-4" />
                    {tCommon("edit")}
                  </DropdownMenuItem>
                  {user.role.name === "SubAdmin" ? (
                    <DropdownMenuItem
                      className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                      disabled={deleting}
                      onSelect={deleteUser}
                    >
                      <Trash2 className="h-4 w-4" />
                      {tCommon("delete")}
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            }
          />
          {actionError ? <div className="text-sm text-danger-700">{actionError}</div> : null}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              {detailTabs.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {t(`tabs.${tab}`)}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="overview">
              <OverviewTab user={user} />
            </TabsContent>
            <TabsContent value="attendance">
              <AttendanceTab records={attendance} />
            </TabsContent>
            <TabsContent value="players">
              <CreatedUsersTab users={players} emptyTitle={t("noPlayersCreated")} />
            </TabsContent>
            <TabsContent value="matches">
              <CreatedMatchesTab matches={matches} />
            </TabsContent>
            <TabsContent value="managers">
              <CreatedUsersTab users={managers} emptyTitle={t("noManagersCreated")} />
            </TabsContent>
          </Tabs>

          <Dialog open={editing} onOpenChange={setEditing}>
            <DialogContent>
              <DialogTitle>{t("editUser")}</DialogTitle>
              <RoleUserForm
                role={user.role.name as UserFormRole}
                user={user}
                onSaved={() => {
                  setEditing(false);
                  userRequest.reload();
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      )}
    </AppShell>
  );
}

function OverviewTab({ user }: { user: User }) {
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");

  return (
    <TabContentLayout>
      <DetailsTab
        details={[
          { label: tCommon("name"), value: user.full_name },
          { label: tCommon("email"), value: user.email },
          { label: tCommon("phone"), value: user.phone_number ?? "-" },
          { label: tCommon("address"), value: user.address ?? "-" },
          { label: tCommon("role"), value: t(`roles.${user.role.name}`) },
          {
            label: tCommon("status"),
            value: (
              <Badge tone={user.is_active ? "success" : "danger"}>
                {user.is_active ? tCommon("active") : tCommon("inactive")}
              </Badge>
            )
          },
          { label: t("created"), value: formatDateTime(user.created_at) }
        ]}
      />
    </TabContentLayout>
  );
}

function AttendanceTab({ records }: { records: AsyncResult<AttendanceRecord> }) {
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");
  const rows = useMemo(
    () => (records.data ?? []).filter((record) => record.review_status !== "Pending"),
    [records.data]
  );
  const pagination = usePagination(rows, String(rows.length));

  return (
    <TabContentLayout>
      {records.error ? (
        <ErrorState title={t("unableToLoadAttendance")} description={records.error} onRetry={records.reload} />
      ) : records.loading ? (
        <LoadingView className="min-h-64" />
      ) : rows.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tCommon("player")}</Th>
                <Th>{tCommon("match")}</Th>
                <Th>{t("checkpoint")}</Th>
                <Th>{t("decision")}</Th>
                <Th>{t("reviewedAt")}</Th>
                <Th className="w-12"></Th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((record) => (
                <tr key={record.id}>
                  <Td className="font-medium">{record.player.full_name}</Td>
                  <Td>{record.match_opponent}</Td>
                  <Td>{record.checkpoint}</Td>
                  <Td>
                    <Badge tone={record.review_status === "Approved" ? "success" : "danger"}>
                      {t(`decisions.${record.review_status}`)}
                    </Badge>
                  </Td>
                  <Td>{record.reviewed_at ? formatDateTime(record.reviewed_at) : "-"}</Td>
                  <Td className="text-right">
                    <Button asChild type="button" size="icon" variant="ghost" aria-label={t("viewMatch")}>
                      <Link href={routes.matchDetails(record.match_id)}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            totalItems={rows.length}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState title={t("noAttendanceReviews")} icon={CalendarX} />
      )}
    </TabContentLayout>
  );
}

function CreatedUsersTab({
  users,
  emptyTitle
}: {
  users: AsyncResult<User>;
  emptyTitle: string;
}) {
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");
  const rows = users.data ?? [];
  const pagination = usePagination(rows, String(rows.length));

  return (
    <TabContentLayout>
      {users.error ? (
        <ErrorState title={t("unableToLoadActivity")} description={users.error} onRetry={users.reload} />
      ) : users.loading ? (
        <LoadingView className="min-h-64" />
      ) : rows.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tCommon("name")}</Th>
                <Th>{tCommon("email")}</Th>
                <Th>{tCommon("status")}</Th>
                <Th>{t("created")}</Th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((user) => (
                <tr key={user.id}>
                  <Td className="font-medium">{user.full_name}</Td>
                  <Td>{user.email}</Td>
                  <Td>
                    <Badge tone={user.is_active ? "success" : "danger"}>
                      {user.is_active ? tCommon("active") : tCommon("inactive")}
                    </Badge>
                  </Td>
                  <Td>{formatDate(user.created_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            totalItems={rows.length}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState title={emptyTitle} icon={Users} />
      )}
    </TabContentLayout>
  );
}

function CreatedMatchesTab({ matches }: { matches: AsyncResult<Match> }) {
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");
  const tMatches = useTranslations("matches");
  const rows = matches.data ?? [];
  const pagination = usePagination(rows, String(rows.length));

  return (
    <TabContentLayout>
      {matches.error ? (
        <ErrorState title={t("unableToLoadActivity")} description={matches.error} onRetry={matches.reload} />
      ) : matches.loading ? (
        <LoadingView className="min-h-64" />
      ) : rows.length ? (
        <div className="space-y-3">
          <Table>
            <thead>
              <tr>
                <Th>{tMatches("opponent")}</Th>
                <Th>{tCommon("date")}</Th>
                <Th>{tMatches("time")}</Th>
                <Th>{tCommon("manager")}</Th>
                <Th>{tCommon("players")}</Th>
                <Th className="w-12"></Th>
              </tr>
            </thead>
            <tbody>
              {pagination.paginatedItems.map((match) => (
                <tr key={match.id}>
                  <Td className="font-medium">{match.opponent}</Td>
                  <Td>{formatDate(match.date)}</Td>
                  <Td>{formatMatchTimeRange(match.start_time, match.end_time)}</Td>
                  <Td>{match.manager?.full_name ?? tCommon("unassigned")}</Td>
                  <Td>{match.players.length}</Td>
                  <Td className="text-right">
                    <Button asChild type="button" size="icon" variant="ghost" aria-label={t("viewMatch")}>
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
            totalItems={rows.length}
            page={pagination.page}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        </div>
      ) : (
        <EmptyState title={t("noMatchesCreated")} icon={CalendarX} />
      )}
    </TabContentLayout>
  );
}
