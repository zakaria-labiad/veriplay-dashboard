import type { RoleName } from "@/types/auth.types";

export const routes = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  today: "/today",
  players: "/players",
  playerImport: "/players/import",
  playerDetails: (userId: number) => `/players/${userId}`,
  managers: "/managers",
  managerImport: "/managers/import",
  managerDetails: (userId: number) => `/managers/${userId}`,
  attendances: "/attendances",
  matches: "/matches",
  matchImport: "/matches/import",
  matchDetails: (matchId: number) => `/matches/${matchId}`,
  settings: "/settings",
  settingsUsers: "/settings/users",
  settingsUserDetails: (userId: number) => `/settings/users/${userId}`
} as const;

export const roleHomeRoutes: Record<RoleName, string> = {
  Admin: routes.dashboard,
  SubAdmin: routes.dashboard,
  Manager: routes.today,
  Player: routes.today
};
