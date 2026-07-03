"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  KeyRound,
  LoaderCircle,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  UserX
} from "lucide-react";

import { GeneratedPasswordInput } from "@/components/domains/users/GeneratedPasswordInput";
import { MoroccanPhoneNumberInput } from "@/components/domains/users/MoroccanPhoneNumberInput";
import { UserFilters } from "@/components/domains/users/UserFilters";
import { UserAvatar } from "@/components/domains/users/UserAvatar";
import { useCurrentUser } from "@/hooks/auth/useCurrentUser";
import { usersApi } from "@/api/users/users.api";
import type { UserCreatePayload, UserSortField, UserUpdatePayload } from "@/types/users.types";
import { CsvTablePageHeader } from "@/components/shared/CsvTablePageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { TableSkeleton } from "@/components/shared/TableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, Td, Th } from "@/components/ui/table";
import { useAsyncData } from "@/hooks/useAsyncData";
import { usePagination } from "@/hooks/usePagination";
import { AppShell } from "@/components/layout/AppShell";
import { SortableHeader, type SortState } from "@/components/shared/SortableHeader";
import { routes } from "@/constants/routes";
import { administrativeRoles } from "@/constants/roles";
import { notifyAlert } from "@/lib/alerts";
import { reportMonitoringError } from "@/lib/monitoring";
import { useTranslations } from "@/providers/i18n-provider";
import type { RoleName } from "@/types/auth.types";
import type { User } from "@/types/users.types";
import { toUserExportRow } from "@/utils/exportRows";
import { parseImportFile, saveImportDraft } from "@/utils/importFile";
import { generateRandomPassword } from "@/utils/password";
import { formatPhoneNumber, toApiPhoneNumber, toLocalPhoneNumber } from "@/utils/phone";

export type ManagedRole = Extract<RoleName, "Manager" | "Player">;
export type UserFormRole = Extract<RoleName, "Admin" | "SubAdmin" | "Manager" | "Player">;

const pageCopy: Record<ManagedRole, { path: string }> = {
  Manager: { path: routes.managers },
  Player: { path: routes.players }
};

export function RoleUsersPage({ role }: { role: ManagedRole }) {
  const current = useCurrentUser(administrativeRoles);
  const router = useRouter();
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const [open, setOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [resetUserId, setResetUserId] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [sort, setSort] = useState<SortState<UserSortField>>(null);
  const users = useAsyncData(
    useCallback(
      () =>
        usersApi.list({
          role_name: role,
          search,
          is_active: isActive,
          sort_by: sort?.field,
          sort_dir: sort?.direction
        }),
      [isActive, role, search, sort]
    )
  );
  const copy = {
    ...pageCopy[role],
    title: tUsers(`${role}.title`),
    singular: tUsers(`${role}.singular`)
  };
  const skeletonColumns = [
    ...(role === "Player"
      ? [{ label: "", cellClassName: "w-14", skeletonClassName: "h-9 w-9 rounded-full" }]
      : []),
    { label: tCommon("name"), skeletonClassName: "max-w-48" },
    { label: tCommon("email"), skeletonClassName: "max-w-64" },
    { label: tCommon("phoneNumber"), skeletonClassName: "max-w-32" },
    { label: tCommon("status"), skeletonClassName: "h-6 max-w-20 rounded-md" },
    { cellClassName: "w-12 px-2", skeletonClassName: "ml-auto h-8 w-8 rounded-md" }
  ];
  const editingUser = users.data?.find((user) => user.id === editingUserId);
  const filteredUsers = users.data ?? [];
  const userPagination = usePagination(
    filteredUsers,
    `${role}:${search}:${isActive ?? "all"}:${sort?.field ?? ""}:${sort?.direction ?? ""}`
  );

  async function importFile(file: File) {
    setImporting(true);
    try {
      const draft = await parseImportFile(file);
      saveImportDraft(`${role.toLowerCase()}-import`, draft);
      router.push(role === "Manager" ? routes.managerImport : routes.playerImport);
    } catch (importError) {
      const message = importError instanceof Error ? importError.message : tCommon("importReadError");
      notifyAlert({ title: tCommon("importReadError"), description: message, variant: "error" });
      reportMonitoringError(importError, { source: `${role.toLowerCase()}_import` });
      setImporting(false);
    }
  }

  function openPasswordReset(user: User) {
    setResetUserId(user.id);
    setResetPassword(generateRandomPassword());
    setResetError(null);
  }

  function closePasswordReset() {
    setResetUserId(null);
    setResetPassword("");
    setResetError(null);
    setResetting(false);
  }

  async function confirmPasswordReset() {
    if (resetUserId === null) {
      return;
    }

    setResetting(true);
    setResetError(null);
    try {
      await usersApi.resetPassword(resetUserId, { password: resetPassword });
      closePasswordReset();
    } catch (passwordError) {
      setResetError(
        passwordError instanceof Error ? passwordError.message : tUsers("unableToResetPassword")
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <AppShell role={current.user?.role.name ?? "Admin"} user={current.user}>
      <Dialog
        open={resetUserId !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            closePasswordReset();
          }
        }}
      >
        <DialogContent>
          <DialogTitle>{tUsers("resetPassword")}</DialogTitle>
          <div className="mt-4 space-y-4">
            <GeneratedPasswordInput
              readOnly
              value={resetPassword}
              onRegenerate={() => setResetPassword(generateRandomPassword())}
            />
            {resetError ? <div className="text-sm text-danger-700">{resetError}</div> : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={resetting}
                onClick={closePasswordReset}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="button" disabled={resetting} onClick={confirmPasswordReset}>
                {resetting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
                {resetting ? tCommon("resetting") : tCommon("reset")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <div className="space-y-3">
        <Dialog
          open={open}
          onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) {
              setEditingUserId(null);
            }
          }}
        >
          <CsvTablePageHeader
            title={copy.title}
            searchValue={search}
            searchPlaceholder={tUsers("search", { title: copy.title.toLowerCase() })}
            onSearchChange={setSearch}
            exportFilename={`${copy.title.toLowerCase()}-export.csv`}
            exportRows={users.data ? filteredUsers.map(toUserExportRow) : undefined}
            importDisabled={importing}
            importLoading={importing}
            refreshDisabled={users.loading}
            onImportFile={importFile}
            onRefresh={users.reload}
            filterDisabled={false}
            filterContent={<UserFilters value={isActive} onChange={setIsActive} />}
            primaryAction={
              <DialogTrigger asChild>
                <Button onClick={() => setEditingUserId(null)}>
                  <Plus className="h-4 w-4" /> {tUsers("add", { singular: copy.singular })}
                </Button>
              </DialogTrigger>
            }
          />
          <DialogContent>
            <DialogTitle>
              {editingUser
                ? tUsers("edit", { singular: copy.singular })
                : tUsers("create", { singular: copy.singular })}
            </DialogTitle>
            <RoleUserForm
              role={role}
              user={editingUser}
              onSaved={() => {
                setOpen(false);
                setEditingUserId(null);
                users.reload();
              }}
            />
          </DialogContent>
        </Dialog>
        <div>
          {users.error ? (
            <ErrorState
              title={tUsers("unableToLoad", { title: copy.title.toLowerCase() })}
              description={users.error}
              onRetry={users.reload}
            />
          ) : users.loading ? (
            <TableSkeleton columns={skeletonColumns} rows={6} />
          ) : users.data ? (
            filteredUsers.length > 0 ? (
              <div className="space-y-3">
                <Table>
                  <thead>
                    <tr>
                      {role === "Player" ? (
                        <Th className="w-14">
                          <span className="sr-only">{tUsers("details.photo.label")}</span>
                        </Th>
                      ) : null}
                      <SortableHeader
                        label={tCommon("name")}
                        field="full_name"
                        sort={sort}
                        onSortChange={setSort}
                      />
                      <SortableHeader
                        label={tCommon("email")}
                        field="email"
                        sort={sort}
                        onSortChange={setSort}
                      />
                      <Th>{tCommon("phoneNumber")}</Th>
                      <Th>{tCommon("status")}</Th>
                      <Th></Th>
                    </tr>
                  </thead>
                  <tbody>
                    {userPagination.paginatedItems.map((user) => (
                      <tr key={user.id}>
                        {role === "Player" ? (
                          <Td className="w-14 py-2">
                            <UserAvatar user={user} className="h-9 w-9" sizes="36px" />
                          </Td>
                        ) : null}
                        <Td className="font-medium">{user.full_name}</Td>
                        <Td>{user.email}</Td>
                        <Td>{formatPhoneNumber(user.phone_number)}</Td>
                        <Td>
                          <Badge tone={user.is_active ? "success" : "danger"}>
                            {user.is_active ? tCommon("active") : tCommon("inactive")}
                          </Badge>
                        </Td>
                        <Td className="w-12 px-2 text-right">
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
                              <DropdownMenuItem asChild>
                                <Link href={`${copy.path}/${user.id}`}>
                                  <Eye className="h-4 w-4" />
                                  {tCommon("details")}
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => openPasswordReset(user)}>
                                <KeyRound className="h-4 w-4" />
                                {tUsers("resetPassword")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onSelect={() => {
                                  setEditingUserId(user.id);
                                  setOpen(true);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                                {tCommon("edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-danger-700 focus:bg-danger-50 focus:text-danger-700"
                                onSelect={() => {
                                  void (async () => {
                                    await usersApi.delete(user.id);
                                    users.reload();
                                  })();
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                                {tCommon("delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                <Pagination
                  totalItems={filteredUsers.length}
                  page={userPagination.page}
                  pageSize={userPagination.pageSize}
                  onPageChange={userPagination.setPage}
                  onPageSizeChange={userPagination.setPageSize}
                />
              </div>
            ) : (
              <EmptyState
                title={tUsers("noneFound", { title: copy.title.toLowerCase() })}
                description={search ? tUsers("tryDifferentSearch") : undefined}
                icon={UserX}
                action={
                  search
                    ? undefined
                    : { label: tUsers("create", { singular: copy.singular }), onClick: () => setOpen(true) }
                }
              />
            )
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}

export function RoleUserForm({
  role,
  user,
  onSaved
}: {
  role: UserFormRole;
  user?: User;
  onSaved: () => void;
}) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const [payload, setPayload] = useState<UserCreatePayload>({
    email: "",
    full_name: user?.full_name ?? "",
    password: "",
    role_name: role,
    phone_number: toLocalPhoneNumber(user?.phone_number) || null,
    address: user?.address ?? null,
    is_active: user?.is_active ?? true
  });
  const [error, setError] = useState<string | null>(null);
  const copy = {
    singular: tUsers(`${role}.singular`)
  };
  const isEditing = Boolean(user);

  useEffect(() => {
    setPayload({
      email: "",
      full_name: user?.full_name ?? "",
      password: user ? "" : generateRandomPassword(),
      role_name: role,
      phone_number: toLocalPhoneNumber(user?.phone_number) || null,
      address: user?.address ?? null,
      is_active: user?.is_active ?? true
    });
    setError(null);
  }, [role, user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      if (user) {
        const updatePayload: UserUpdatePayload = {
          full_name: payload.full_name,
          role_name: role,
          phone_number: toApiPhoneNumber(payload.phone_number),
          address: payload.address,
          is_active: payload.is_active
        };
        await usersApi.update(user.id, updatePayload);
      } else {
        await usersApi.create({
          ...payload,
          phone_number: toApiPhoneNumber(payload.phone_number)
        });
      }
      onSaved();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : tUsers("unableToSave", { singular: copy.singular })
      );
    }
  }

  return (
    <form className="mt-4 space-y-4" onSubmit={submit}>
      <FormField label={tUsers("fields.fullName")}>
        <Input
          required
          value={payload.full_name}
          onChange={(event) => setPayload({ ...payload, full_name: event.target.value })}
        />
      </FormField>
      {isEditing ? null : (
        <FormField label={tUsers("fields.email")}>
          <Input
            required
            type="email"
            value={payload.email}
            onChange={(event) => setPayload({ ...payload, email: event.target.value })}
          />
        </FormField>
      )}
      {isEditing ? null : (
        <FormField label={tUsers("fields.password")}>
          <GeneratedPasswordInput
            required
            value={payload.password}
            onValueChange={(password) => setPayload({ ...payload, password })}
            onRegenerate={() => setPayload({ ...payload, password: generateRandomPassword() })}
          />
        </FormField>
      )}
      <FormField label={tUsers("fields.phoneNumber")}>
        <MoroccanPhoneNumberInput
          value={payload.phone_number ?? ""}
          onValueChange={(phoneNumber) =>
            setPayload({ ...payload, phone_number: phoneNumber || null })
          }
        />
      </FormField>
      <FormField label={tUsers("fields.address")}>
        <Input
          value={payload.address ?? ""}
          onChange={(event) => setPayload({ ...payload, address: event.target.value || null })}
        />
      </FormField>
      {isEditing && role !== "Admin" ? (
        <div className="flex items-center gap-2">
          <Checkbox
            id="user-active"
            checked={payload.is_active}
            onCheckedChange={(checked) => setPayload({ ...payload, is_active: checked === true })}
          />
          <Label htmlFor="user-active">{tCommon("active")}</Label>
        </div>
      ) : null}
      {error ? <div className="text-sm text-danger-700">{error}</div> : null}
      <div className="flex justify-end">
        <Button>
          {isEditing
            ? tUsers("save", { singular: copy.singular })
            : tUsers("create", { singular: copy.singular })}
        </Button>
      </div>
    </form>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
