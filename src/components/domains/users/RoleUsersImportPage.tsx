"use client";

import { usersApi } from "@/api/users/users.api";
import { ImportDataPage, type ImportField } from "@/components/shared/ImportDataPage";
import { routes } from "@/constants/routes";
import { useTranslations } from "@/providers/i18n-provider";
import type { RoleName } from "@/types/auth.types";
import type { ImportRow } from "@/utils/importFile";

type ManagedRole = Extract<RoleName, "Manager" | "Player">;

const pageCopy: Record<ManagedRole, { path: string; storageKey: string }> = {
  Manager: {
    path: routes.managers,
    storageKey: "manager-import"
  },
  Player: {
    path: routes.players,
    storageKey: "player-import"
  }
};

function activeValue(value: string) {
  if (!value) {
    return true;
  }
  return ["active", "true", "yes", "1", "enabled"].includes(value.trim().toLowerCase());
}

export function RoleUsersImportPage({ role }: { role: ManagedRole }) {
  const tCommon = useTranslations("common");
  const tUsers = useTranslations("users");
  const copy = pageCopy[role];
  const userFields: ImportField[] = [
    { key: "full_name", label: tUsers("fields.fullName"), required: true, aliases: ["name", "full name"] },
    { key: "email", label: tUsers("fields.email"), required: true, aliases: ["mail"] },
    { key: "password", label: tUsers("fields.password"), aliases: ["pass"] },
    { key: "is_active", label: tCommon("active"), aliases: ["status", "is active"] }
  ];

  async function createUser(row: ImportRow, mapping: Record<string, string>) {
    await usersApi.create({
      full_name: row[mapping.full_name],
      email: row[mapping.email],
      password: mapping.password ? row[mapping.password] || "Temp12345!" : "Temp12345!",
      role_name: role,
      phone_number: null,
      address: null,
      is_active: mapping.is_active ? activeValue(row[mapping.is_active]) : true
    });
  }

  return (
    <ImportDataPage
      title={tCommon("import") + " " + tUsers(`${role}.title`)}
      storageKey={copy.storageKey}
      backPath={copy.path}
      fields={userFields}
      onCreate={createUser}
    />
  );
}
