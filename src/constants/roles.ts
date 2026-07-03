import type { RoleName } from "@/types/auth.types";

export const administrativeRoles = ["Admin", "SubAdmin"] as const satisfies readonly RoleName[];

export type AdministrativeRole = (typeof administrativeRoles)[number];
