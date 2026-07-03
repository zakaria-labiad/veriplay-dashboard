"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, MoreVertical, Pencil, Plus, Trash2, UserCog } from "lucide-react";

import { usersApi } from "@/api/users/users.api";
import {
  RoleUserForm,
  type UserFormRole
} from "@/components/domains/users/RoleUsersPage";
import { AppShell } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { LoadingView } from "@/components/shared/LoadingView";
import { TablePageHeader } from "@/components/shared/TablePageHeader";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Table, Td, Th } from "@/components/ui/table";
import { routes } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { useTranslations } from "@/providers/i18n-provider";
import type { User } from "@/types/users.types";
import { formatDate } from "@/utils/date";

export function AdministrativeUsersPage() {
  const current = useCurrentUser("Admin");
  const t = useTranslations("settings.users");
  const tCommon = useTranslations("common");
  const users = useAsyncData(useCallback(() => usersApi.list(), []));
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const administrativeUsers = useMemo(
    () =>
      (users.data ?? []).filter((user) => ["Admin", "SubAdmin"].includes(user.role.name)),
    [users.data]
  );
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return administrativeUsers.filter(
      (user) =>
        !term ||
        user.full_name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
    );
  }, [administrativeUsers, search]);
  const pagination = usePagination(filteredUsers, search);

  async function deleteUser(user: User) {
    if (user.role.name === "Admin" || !window.confirm(t("deleteConfirm", { name: user.full_name }))) {
      return;
    }
    setDeletingUserId(user.id);
    setActionError(null);
    try {
      await usersApi.delete(user.id);
      users.reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("unableToDelete"));
    } finally {
      setDeletingUserId(null);
    }
  }

  if (current.loading || !current.user) {
    return <LoadingView />;
  }

  return (
    <AppShell role="Admin" user={current.user}>
      <div className="space-y-3">
        <Dialog open={creating} onOpenChange={setCreating}>
          <TablePageHeader
            title={t("title")}
            searchValue={search}
            searchPlaceholder={t("search")}
            onSearchChange={setSearch}
            refreshDisabled={users.loading}
            onRefresh={users.reload}
            primaryAction={
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4" />
                  {t("addSubAdmin")}
                </Button>
              </DialogTrigger>
            }
          />
          <DialogContent>
            <DialogTitle>{t("createSubAdmin")}</DialogTitle>
            <RoleUserForm
              role="SubAdmin"
              onSaved={() => {
                setCreating(false);
                users.reload();
              }}
            />
          </DialogContent>
        </Dialog>

        {actionError ? <div className="text-sm text-danger-700">{actionError}</div> : null}
        {users.error ? (
          <ErrorState title={t("unableToLoad")} description={users.error} onRetry={users.reload} />
        ) : users.loading ? (
          <TableSkeleton
            columns={[
              { label: tCommon("name") },
              { label: tCommon("email") },
              { label: tCommon("role") },
              { label: tCommon("status") },
              { label: t("created") },
              { label: "" }
            ]}
            rows={4}
          />
        ) : filteredUsers.length ? (
          <div className="space-y-3">
            <Table>
              <thead>
                <tr>
                  <Th>{tCommon("name")}</Th>
                  <Th>{tCommon("email")}</Th>
                  <Th>{tCommon("role")}</Th>
                  <Th>{tCommon("status")}</Th>
                  <Th>{t("created")}</Th>
                  <Th className="w-12"></Th>
                </tr>
              </thead>
              <tbody>
                {pagination.paginatedItems.map((user) => (
                  <tr key={user.id}>
                    <Td className="font-medium">{user.full_name}</Td>
                    <Td>{user.email}</Td>
                    <Td>{t(`roles.${user.role.name}`)}</Td>
                    <Td>
                      <Badge tone={user.is_active ? "success" : "danger"}>
                        {user.is_active ? tCommon("active") : tCommon("inactive")}
                      </Badge>
                    </Td>
                    <Td>{formatDate(user.created_at)}</Td>
                    <Td className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={t("openActions")}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={routes.settingsUserDetails(user.id)}>
                              <Eye className="h-4 w-4" />
                              {tCommon("details")}
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setEditingUser(user)}>
                            <Pencil className="h-4 w-4" />
                            {tCommon("edit")}
                          </DropdownMenuItem>
                          {user.role.name === "SubAdmin" ? (
                            <DropdownMenuItem
                              className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                              disabled={deletingUserId === user.id}
                              onSelect={() => deleteUser(user)}
                            >
                              <Trash2 className="h-4 w-4" />
                              {tCommon("delete")}
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination
              totalItems={filteredUsers.length}
              page={pagination.page}
              pageSize={pagination.pageSize}
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          </div>
        ) : (
          <EmptyState
            title={search ? t("noneFound") : t("noSubAdmins")}
            description={search ? t("tryDifferentSearch") : t("noSubAdminsDescription")}
            icon={UserCog}
          />
        )}

        <Dialog open={editingUser !== null} onOpenChange={(open) => !open && setEditingUser(null)}>
          <DialogContent>
            <DialogTitle>{t("editUser")}</DialogTitle>
            {editingUser ? (
              <RoleUserForm
                role={editingUser.role.name as UserFormRole}
                user={editingUser}
                onSaved={() => {
                  setEditingUser(null);
                  users.reload();
                }}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
